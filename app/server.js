'use strict';

/**
 * Local web server for the family finance app.
 * - Serves the static single-page app from ./public
 * - Stores all data in ./data/db.json (created from ./data/seed.json on first run)
 * - Fetches live prices from tgju.org (server-side proxy, cached)
 * - Listens on 127.0.0.1 only (personal data stays on this computer)
 */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const PRIVATE_SEED = path.join(DATA_DIR, 'seed.private.json');
const SEED = fs.existsSync(PRIVATE_SEED) ? PRIVATE_SEED : path.join(DATA_DIR, 'seed.json');
const DB = path.join(DATA_DIR, 'db.json');
const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT) || 4173;
const MAX_BODY = 8 * 1024 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const REQUIRED_KEYS = ['income', 'ledger', 'forecast', 'dues', 'loans', 'housingLoan',
  'goals', 'debts', 'decisions', 'holdings', 'balanceSheet'];

/* ---------- tgju live prices ---------- */
const TGJU_TTL_MS = 5 * 60 * 1000;
const TGJU_TIMEOUT_MS = 12000;
const tgjuCache = new Map(); // symbol -> { at, data }
const SYMBOL_RE = /^[a-zA-Z0-9_-]{1,60}$/;

async function fetchTgju(symbol) {
  if (!SYMBOL_RE.test(symbol)) {
    throw Object.assign(new Error('نماد tgju نامعتبر است.'), { status: 400 });
  }
  const hit = tgjuCache.get(symbol);
  if (hit && Date.now() - hit.at < TGJU_TTL_MS) {
    return { ...hit.data, cached: true };
  }
  const url = 'https://www.tgju.org/profile/' + encodeURIComponent(symbol);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TGJU_TIMEOUT_MS);
  let res;
  try {
    res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'fa-IR,fa;q=0.9,en;q=0.8',
        'Referer': 'https://www.tgju.org/',
      },
      signal: ctrl.signal,
    });
  } catch (err) {
    const msg = err && err.name === 'AbortError' ? 'tgju پاسخ نداد (زمان تمام شد).' : 'ارتباط با tgju برقرار نشد.';
    throw Object.assign(new Error(msg), { status: 502 });
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    throw Object.assign(new Error('نماد در tgju پیدا نشد (' + res.status + ').'), { status: res.status === 404 ? 404 : 502 });
  }
  const html = await res.text();
  const m = /data-col="info\.last_trade\.PDrCotVal"[^>]*>([\d,]+)/.exec(html);
  if (!m) {
    throw Object.assign(new Error('قیمت در صفحه tgju پیدا نشد. نام نماد را بررسی کنید.'), { status: 502 });
  }
  const priceRial = Number(m[1].replace(/,/g, ''));
  if (!Number.isFinite(priceRial) || priceRial <= 0) {
    throw Object.assign(new Error('قیمت tgju نامعتبر است.'), { status: 502 });
  }
  const titleM = /<title>([^<]*)<\/title>/.exec(html);
  const title = titleM
    ? titleM[1].replace(/\s*\|\s*شبکه.*$/, '').replace(/^قیمت\s*/, '').replace(/\s+/g, ' ').trim()
    : symbol;
  const data = {
    symbol,
    title: title || symbol,
    priceRial,
    priceToman: Math.round(priceRial / 10),
    source: 'tgju.org',
    url,
    fetchedAt: new Date().toISOString(),
  };
  tgjuCache.set(symbol, { at: Date.now(), data });
  return data;
}

function ensureDb() {
  if (!fs.existsSync(DB)) {
    fs.copyFileSync(SEED, DB);
  }
}

function readDb() {
  ensureDb();
  return fs.readFileSync(DB, 'utf8');
}

function writeDb(text) {
  const tmp = DB + '.tmp';
  fs.writeFileSync(tmp, text, 'utf8');
  fs.renameSync(tmp, DB);
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error('حجم داده بیشتر از حد مجاز است.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function serveStatic(req, res, pathname) {
  let rel;
  try {
    rel = decodeURIComponent(pathname);
  } catch {
    res.writeHead(400);
    res.end('Bad request');
    return;
  }
  if (rel === '/' || rel === '') rel = '/index.html';
  const filePath = path.normalize(path.join(PUBLIC, rel));
  if (filePath !== PUBLIC && !filePath.startsWith(PUBLIC + path.sep)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  fs.readFile(filePath, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  const pathname = url.pathname;

  try {
    if (pathname === '/api/data' && req.method === 'GET') {
      sendJson(res, 200, JSON.parse(readDb()));
      return;
    }

    if (pathname === '/api/data' && req.method === 'PUT') {
      const raw = await readBody(req);
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        sendJson(res, 400, { error: 'داده نامعتبر است (JSON خوانده نشد).' });
        return;
      }
      const missing = REQUIRED_KEYS.filter((k) => !(k in data));
      if (missing.length) {
        sendJson(res, 400, { error: 'بخش‌های لازم در داده نیست: ' + missing.join(', ') });
        return;
      }
      data.meta = Object.assign({}, data.meta, {
        baseUnit: 'toman',
        updatedAt: new Date().toISOString(),
      });
      writeDb(JSON.stringify(data, null, 1));
      sendJson(res, 200, { ok: true, updatedAt: data.meta.updatedAt });
      return;
    }

    if (pathname === '/api/tgju' && req.method === 'GET') {
      const symbol = String(url.searchParams.get('symbol') || '').trim();
      if (!symbol) {
        sendJson(res, 400, { error: 'نام نماد tgju لازم است.' });
        return;
      }
      try {
        const quote = await fetchTgju(symbol);
        sendJson(res, 200, quote);
      } catch (err) {
        sendJson(res, (err && err.status) || 502, { error: (err && err.message) || 'خطا در دریافت قیمت tgju.' });
      }
      return;
    }

    if (pathname.startsWith('/api/')) {
      sendJson(res, 404, { error: 'نشانی پیدا نشد.' });
      return;
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      serveStatic(req, res, pathname);
      return;
    }

    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method not allowed');
  } catch (err) {
    console.error(new Date().toISOString(), err);
    sendJson(res, 500, { error: 'خطای سرور: ' + (err && err.message ? err.message : 'نامشخص') });
  }
});

ensureDb();
server.listen(PORT, HOST, () => {
  console.log(`مدیریت مالی خانواده → http://${HOST}:${PORT}`);
  console.log(`data file: ${DB}`);
});
