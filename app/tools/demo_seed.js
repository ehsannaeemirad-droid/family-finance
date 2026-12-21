'use strict';

/**
 * Demo data for the public static (GitHub Pages) build.
 * It has no real family data. Forecast months are generated from today's Jalali
 * month to the end of next Farvardin, in data version 2 format.
 */

const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];

const pad2 = (n) => String(n).padStart(2, '0');
const keyFromJ = (y, m) => `${y}-${pad2(m)}`;
const addMonth = (key, delta) => {
  let [y, m] = key.split('-').map(Number);
  const k = y * 12 + (m - 1) + delta;
  return keyFromJ(Math.floor(k / 12), (k % 12) + 1);
};

function jToday(now) {
  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', { year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now || new Date());
  const o = {};
  parts.forEach((p) => { if (p.type !== 'literal') o[p.type] = parseInt(p.value, 10); });
  return { jy: o.year, jm: o.month, jd: o.day };
}

function buildDemoSeed(now) {
  const t = jToday(now);
  const startKey = keyFromJ(t.jy, t.jm);
  const endKey = keyFromJ(t.jy + 1, 1);
  const months = [];
  for (let k = startKey; months.length < 36; k = addMonth(k, 1)) {
    months.push(k);
    if (k === endKey) break;
  }
  const n = months.length;
  const rep = (v) => months.map(() => v);
  const at = (arr) => months.map((_, i) => arr[i] || 0);

  /* income history: last 12 months */
  const income = [];
  for (let i = 11; i >= 0; i--) {
    const key = addMonth(startKey, -i);
    const [year, month] = key.split('-').map(Number);
    income.push({
      id: `demo-inc-${key}`, year, month,
      povertyLine: 35000000,
      mona: 45000000 + (11 - i) * 500000,
      ehsan: 35000000,
    });
  }

  /* ledger: last 3 months with expenses */
  const ledger = [];
  for (let i = 0; i < 3; i++) {
    const key = addMonth(startKey, -i);
    ledger.push({
      id: `demo-led-${key}`,
      month: key,
      values: {
        mona_income: 46000000, ehsan_income: 35000000, other_income: 0,
        loan_installment: 4500000, lending: 0, charity: 300000, ehsan_business: 0, debt_repay: 0,
        other: 0, fun: 2000000, mona_personal: 2500000, ehsan_personal: 1500000,
        car: 1200000, home: 18500000,
        investment: 0, asset_sale: 0, borrowing: 0, finance: 0,
      },
    });
  }

  /* forecast items: expense, saving, income */
  const forecastItems = [
    ['قسط وام خودرو', 'expense', rep(4500000)],
    ['هزینه خانه', 'expense', rep(18500000)],
    ['قبض آب، برق، گاز و اینترنت', 'expense', rep(1500000)],
    ['خورد و خوراک', 'expense', rep(9000000)],
    ['ماشین', 'expense', rep(1200000)],
    ['تفریح', 'expense', rep(2000000)],
    ['هزینه شخصی', 'expense', rep(3500000)],
    ['خرید میز نهارخوری', 'expense', at([0, 12000000])],
    ['سپر مالی', 'saving', rep(5000000)],
    ['صندوق کودک', 'saving', rep(2000000)],
    ['درآمد ثابت اول', 'income', rep(48000000)],
    ['درآمد ثابت دوم', 'income', rep(36000000)],
    ['پاداش و درآمد سایر', 'income', at([0, 0, 15000000])],
  ].map(([title, group, values], i) => ({ id: `demo-fc-${i + 1}`, title, group, values: values.slice(0, n) }));

  /* loans */
  const loans = [
    { id: 'demo-loan-1', title: 'وام خودرو', installment: 4500000, totalCount: 24, paidCount: 8, dueDay: '15', method: 'کسر از حقوق', firstDue: '1405/02/15', note: 'نمونه' },
    { id: 'demo-loan-2', title: 'وام لوازم خانگی', installment: 2200000, totalCount: 12, paidCount: 5, dueDay: '25', method: 'لینک پرداخت', firstDue: '1405/05/25', note: '' },
    { id: 'demo-loan-3', title: 'کارت اعتباری', installment: 1500000, totalCount: 6, paidCount: 1, dueDay: '5', method: 'کارت به کارت', firstDue: '', note: '' },
  ];

  /* housing loan demo: next due on the 11th */
  let hjy = t.jy, hjm = t.jm;
  if (t.jd >= 11) { if (hjm === 12) { hjy += 1; hjm = 1; } else hjm += 1; }
  const housingNext = `${hjy}/${pad2(hjm)}/11`;

  /* dues grid (12 named months) */
  const duesItems = [
    ['وام خودرو', 'وام', Array(12).fill(4500000)],
    ['وام لوازم خانگی', 'وام', Array(12).fill(2200000).map((v, i) => (i < 7 ? v : 0))],
    ['کارت اعتباری', 'وام', Array(12).fill(1500000).map((v, i) => (i < 5 ? v : 0))],
    ['بیمه', 'بیمه و عضویت', Array(12).fill(600000)],
    ['شارژ ساختمان', 'خانه', Array(12).fill(1000000)],
  ].map(([title, group, values], i) => ({ id: `demo-due-${i + 1}`, title, group, values }));

  return {
    meta: { app: 'مدیریت مالی خانواده', version: 2, baseUnit: 'toman', source: 'demo', demo: true, updatedAt: null },
    income,
    ledger,
    forecast: { months, items: forecastItems },
    dues: { months: MONTHS.slice(), items: duesItems },
    loans,
    housingLoan: {
      id: 'housing', totalLoan: 120000000, remainingTotal: 108000000, installment: 1200000,
      totalCount: 120, paidCount: 30, settleBalance: 86000000, overdue: 0, penalty: 0,
      shortfall: 0, fee: 0, firstDue: '1403/01/11', nextDue: housingNext,
    },
    goals: [
      { id: 'demo-goal-1', title: 'سپر مالی سه ماه', target: 90000000, saved: 30000000 },
      { id: 'demo-goal-2', title: 'صندوق کودک', target: 30000000, saved: 5000000 },
      { id: 'demo-goal-3', title: 'بازنشستگی', target: 100000000, saved: 0 },
    ],
    debts: [{ id: 'demo-debt-1', person: 'قرض خانوادگی', amount: 10000000 }],
    decisions: [
      { id: 'demo-dec-1', title: 'میز نهارخوری', amount: 12000000, priority: 2, status: 'approved', category: 'خانه', targetMonth: months[1] || months[0], note: 'خرید برنامه‌ریزی‌شده' },
      { id: 'demo-dec-2', title: 'تعمیر لپ‌تاپ', amount: 8000000, priority: 3, status: 'idea', category: 'خرید شخصی', targetMonth: '', note: '' },
      { id: 'demo-dec-3', title: 'سفر کوتاه', amount: 6000000, priority: 2, status: 'idea', category: 'تفریح', targetMonth: '', note: '' },
    ],
    holdings: [
      { id: 'demo-hold-1', type: 'طلا', name: 'طلای آب‌شده', qty: 5, buyDate: '2024-06-01', buyAmount: 40000000, currentValue: 0, sellDate: '', symbol: 'geram18', priceAt: null, priceTitle: '' },
      { id: 'demo-hold-2', type: 'طلا', name: 'سکه گرمی', qty: 1, buyDate: '2025-05-01', buyAmount: 30000000, currentValue: 0, sellDate: '', symbol: 'gerami', priceAt: null, priceTitle: '' },
      { id: 'demo-hold-3', type: 'صندوق', name: 'صندوق درآمد ثابت', qty: 100, buyDate: '2025-01-15', buyAmount: 20000000, currentValue: 22000000, sellDate: '', symbol: '', priceAt: null, priceTitle: '' },
      { id: 'demo-hold-4', type: 'سهام', name: 'سهام نمونه (فروخته‌شده)', qty: 200, buyDate: '2024-02-15', buyAmount: 10000000, currentValue: 12000000, sellDate: '2025-01-15', symbol: '', priceAt: null, priceTitle: '' },
    ],
    balanceSheet: {
      assets: [
        { id: 'demo-asset-1', name: 'خانه', type: 'house', value: 2000000000 },
        { id: 'demo-asset-2', name: 'ماشین', type: 'car', value: 450000000 },
        { id: 'demo-asset-3', name: 'طلا', type: 'gold', value: 120000000 },
        { id: 'demo-asset-4', name: 'سهام عدالت', type: 'shares', value: 25000000 },
      ],
      dues: [
        { id: 'demo-bsdue-1', title: 'قسط وام خودرو', count: 16, installment: 4500000 },
        { id: 'demo-bsdue-2', title: 'شارژ ساختمان', count: 0, installment: 1000000 },
        { id: 'demo-bsdue-3', title: 'بودجه ماهانه زندگی', count: 0, installment: 25000000 },
      ],
      incomes: [
        { id: 'demo-bsinc-1', source: 'حقوق نفر اول', amount: 48000000 },
        { id: 'demo-bsinc-2', source: 'حقوق نفر دوم', amount: 36000000 },
      ],
    },
    behavior: {
      cards: [
        { id: 'demo-card-1', title: 'زندگی و خانه', ledgerKey: 'home', limit: 25000000 },
        { id: 'demo-card-2', title: 'ماشین', ledgerKey: 'car', limit: 2000000 },
        { id: 'demo-card-3', title: 'تفریح', ledgerKey: 'fun', limit: 3000000 },
        { id: 'demo-card-4', title: 'شخصی نفر اول', ledgerKey: 'mona_personal', limit: 5000000 },
        { id: 'demo-card-5', title: 'شخصی نفر دوم', ledgerKey: 'ehsan_personal', limit: 3000000 },
        { id: 'demo-card-6', title: 'کمک و خیریه', ledgerKey: 'charity', limit: 1000000 },
      ],
      rules: [
        { id: 'demo-rule-1', text: 'هر ماه اول پس‌انداز کنار بگذار، بعد خرج کن.', active: true },
        { id: 'demo-rule-2', text: 'خرید غیرضروری بالای ۵ میلیون تومان یک شب صبر کند.', active: true },
        { id: 'demo-rule-3', text: 'خرید بالای ۱۰ میلیون تومان فقط با مازاد پیش‌بینی ماه انجام شود.', active: true },
        { id: 'demo-rule-4', text: 'هر قسط را پیش از روز سررسید پرداخت کن.', active: true },
        { id: 'demo-rule-5', text: 'هزینه هر کارت از سقف همان کارت بیشتر نشود.', active: true },
      ],
    },
  };
}

module.exports = { buildDemoSeed, MONTHS };
