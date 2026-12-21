'use strict';

/**
 * Builds the static GitHub Pages site into ./docs:
 * - copies app/public files
 * - writes docs/seed.json from the public demo data (no real family data)
 * - writes docs/prices.json fallback for common tgju symbols
 * - writes docs/.nojekyll
 *
 * Run: node app/tools/build_pages.js
 */

const fs = require('node:fs');
const path = require('node:path');
const { buildDemoSeed } = require('./demo_seed');

const ROOT = path.join(__dirname, '..', '..');
const PUBLIC_DIR = path.join(ROOT, 'app', 'public');
const DOCS = path.join(ROOT, 'docs');

const COMMON_SYMBOLS = {
  geram18: 'طلای 18 عیار / 750',
  price_dollar_rl: 'دلار آزاد',
  price_eur: 'یورو',
  gerami: 'سکه گرمی',
  sekee: 'سکه امامی',
  mesghal: 'مثقال',
};

async function fetchPrice(symbol, title) {
  const url = 'https://api.tgju.org/v1/market/indicator/summary-table-data/' + encodeURIComponent(symbol) + '?lang=fa';
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'family-finance-build/2.0' }, signal: ctrl.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const out = await res.json();
    const row = Array.isArray(out.data) && out.data[0];
    if (!row) throw new Error('empty data');
    const priceRial = Number(String(row[3] || '').replace(/[^0-9]/g, ''));
    if (!(priceRial > 0)) throw new Error('bad price');
    return {
      symbol, title, priceRial, priceToman: Math.round(priceRial / 10),
      priceDate: row[7] || '', source: 'tgju.org', fetchedAt: new Date().toISOString(),
    };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  fs.rmSync(DOCS, { recursive: true, force: true });
  fs.mkdirSync(DOCS, { recursive: true });

  for (const f of ['index.html', 'styles.css', 'app.js']) {
    fs.copyFileSync(path.join(PUBLIC_DIR, f), path.join(DOCS, f));
  }

  const seed = buildDemoSeed(new Date());
  fs.writeFileSync(path.join(DOCS, 'seed.json'), JSON.stringify(seed, null, 1));
  fs.writeFileSync(path.join(DOCS, '.nojekyll'), '');

  const prices = {};
  await Promise.all(Object.entries(COMMON_SYMBOLS).map(async ([symbol, title]) => {
    try {
      prices[symbol] = await fetchPrice(symbol, title);
    } catch (err) {
      console.warn('price fetch skipped:', symbol, err.message);
    }
  }));
  fs.writeFileSync(path.join(DOCS, 'prices.json'), JSON.stringify(prices, null, 1));

  console.log('docs built:', path.relative(ROOT, DOCS));
  console.log('demo forecast months:', seed.forecast.months.join(', '));
  console.log('fallback prices:', Object.keys(prices).join(', ') || 'none');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
