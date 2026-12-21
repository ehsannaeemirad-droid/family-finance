'use strict';

/**
 * Migration to data version 2:
 * - forecast months become real Jalali month keys from today to end of next Farvardin
 * - holdings get tgju symbol fields (gold -> geram18)
 * - loans get firstDue + note
 * - decisions get category + targetMonth + note
 * - behavior (spending cards + rules) is added with defaults
 *
 * Run: node app/tools/migrate_v2.js
 */

const fs = require('node:fs');
const path = require('node:path');

const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];

const pad2 = (n) => String(n).padStart(2, '0');
const keyOf = (y, m) => `${y}-${pad2(m)}`;

function jToday() {
  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', { year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date());
  const o = {};
  parts.forEach((p) => { if (p.type !== 'literal') o[p.type] = parseInt(p.value, 10); });
  return { jy: o.year, jm: o.month, jd: o.day };
}

function addMonth(key, delta) {
  let [y, m] = key.split('-').map(Number);
  let k = y * 12 + (m - 1) + delta;
  y = Math.floor(k / 12);
  m = (k % 12) + 1;
  return keyOf(y, m);
}

function buildRange(startKey, endKey, max = 36) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(startKey) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(endKey)) return [];
  const out = [];
  let k = startKey;
  while (out.length <= max) {
    out.push(k);
    if (k === endKey) return out;
    k = addMonth(k, 1);
    if (k > endKey) return [];
  }
  return [];
}

function defaultBehavior() {
  return {
    cards: [
      { id: 'card-1', title: 'زندگی و خانه', ledgerKey: 'home', limit: 20000000 },
      { id: 'card-2', title: 'ماشین', ledgerKey: 'car', limit: 2000000 },
      { id: 'card-3', title: 'تفریح', ledgerKey: 'fun', limit: 3000000 },
      { id: 'card-4', title: 'شخصی منا', ledgerKey: 'mona_personal', limit: 10000000 },
      { id: 'card-5', title: 'شخصی احسان', ledgerKey: 'ehsan_personal', limit: 5000000 },
      { id: 'card-6', title: 'کمک و خیریه', ledgerKey: 'charity', limit: 2000000 },
    ],
    rules: [
      { id: 'rule-1', text: 'هر ماه اول پس‌انداز کنار بگذار، بعد خرج کن.', active: true },
      { id: 'rule-2', text: 'خرید غیرضروری بالای ۵ میلیون تومان یک شب صبر کند.', active: true },
      { id: 'rule-3', text: 'خرید بالای ۱۰ میلیون تومان فقط با مازاد پیش‌بینی ماه انجام شود.', active: true },
      { id: 'rule-4', text: 'هر قسط را پیش از روز سررسید پرداخت کن.', active: true },
      { id: 'rule-5', text: 'هزینه هر کارت از سقف همان کارت بیشتر نشود.', active: true },
    ],
  };
}

function migrateFile(file) {
  if (!fs.existsSync(file)) return console.log('skip (not found):', file);
  const d = JSON.parse(fs.readFileSync(file, 'utf8'));

  /* forecast */
  const f = d.forecast || (d.forecast = { months: [], items: [] });
  const isKey = (s) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(s));
  if (!Array.isArray(f.months)) f.months = [];
  if (!f.months.length || !f.months.every(isKey)) {
    const t = jToday();
    const newMonths = buildRange(keyOf(t.jy, t.jm), keyOf(t.jy + 1, 1));
    const oldMonths = f.months.map((s) => String(s));
    f.items = (f.items || []).map((it) => {
      const oldVals = it.values || [];
      const values = newMonths.map((k) => {
        const name = MONTHS[Number(k.split('-')[1]) - 1];
        const oi = oldMonths.indexOf(name);
        return oi >= 0 ? (Number(oldVals[oi]) || 0) : 0;
      });
      return { ...it, values };
    });
    f.months = newMonths;
  }
  f.items = (f.items || []).map((it) => ({
    ...it,
    values: f.months.map((_, i) => Number((it.values || [])[i]) || 0),
  }));

  /* holdings */
  d.holdings = (d.holdings || []).map((h) => {
    const o = { ...h };
    if (!('symbol' in o)) o.symbol = o.type === 'طلا' && !o.sellDate ? 'geram18' : '';
    if (!('priceAt' in o)) o.priceAt = null;
    if (!('priceTitle' in o)) o.priceTitle = '';
    return o;
  });

  /* loans */
  d.loans = (d.loans || []).map((l) => {
    const o = { firstDue: '', note: '', ...l };
    if (/^[0-9]{10,}$/.test(String(o.method || '').trim())) o.method = 'کارت به کارت';
    return o;
  });

  /* decisions */
  d.decisions = (d.decisions || []).map((x) => ({
    category: 'سایر',
    targetMonth: '',
    note: '',
    ...x,
    priority: x.priority == null || x.priority === '' ? null : Number(x.priority),
  }));

  /* behavior */
  if (!d.behavior || !Array.isArray(d.behavior.cards) || !Array.isArray(d.behavior.rules)) {
    d.behavior = defaultBehavior();
  }

  d.meta = { ...(d.meta || {}), version: 2, baseUnit: 'toman' };
  fs.writeFileSync(file, JSON.stringify(d, null, 1));
  console.log('migrated:', file, '| forecast months:', f.months.join(', '));
}

const dataDir = path.join(__dirname, '..', 'data');
migrateFile(path.join(dataDir, 'seed.json'));
migrateFile(path.join(dataDir, 'seed.private.json'));
migrateFile(path.join(dataDir, 'db.json'));
