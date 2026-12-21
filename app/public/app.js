'use strict';

/* =====================================================================
   مدیریت مالی خانواده — نسخه ۲
   همه مبالغ به تومان. همه فیلدها قابل ویرایش. ذخیره با دکمه «ذخیره تغییرات».
   پیش‌بینی از ماه جاری (تاریخ امروز) تا پایان فروردین سال بعد.
   قیمت روز سرمایه‌گذاری‌ها از tgju.org خوانده می‌شود.
   ===================================================================== */

/* ---------- constants ---------- */
const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];

const FA_DIGITS = {
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
};

const LEDGER_GROUPS = [
  {
    label: 'درآمد',
    keys: [['mona_income', 'درآمد منا'], ['ehsan_income', 'درآمد احسان'], ['other_income', 'سایر درآمد']],
  },
  {
    label: 'هزینه',
    keys: [
      ['loan_installment', 'اقساط وام'], ['lending', 'قرض دادن'], ['charity', 'کمک و خیریه'],
      ['ehsan_business', 'کسب‌وکار احسان'], ['debt_repay', 'پس دادن قرض'], ['other', 'سایر'],
      ['fun', 'تفریحات'], ['mona_personal', 'شخصی منا'], ['ehsan_personal', 'شخصی احسان'],
      ['car', 'ماشین'], ['home', 'منزل'],
    ],
  },
  {
    label: 'سرمایه‌گذاری و تأمین مالی',
    keys: [
      ['investment', 'سرمایه‌گذاری'], ['asset_sale', 'برداشت سرمایه'],
      ['borrowing', 'قرض گرفتن'], ['finance', 'تأمین مالی'],
    ],
  },
];
const LEDGER_KEYS = LEDGER_GROUPS.flatMap((g) => g.keys.map((k) => k[0]));
const INCOME_KEYS = ['mona_income', 'ehsan_income', 'other_income'];
const EXPENSE_KEYS = ['loan_installment', 'lending', 'charity', 'ehsan_business', 'debt_repay',
  'other', 'fun', 'mona_personal', 'ehsan_personal', 'car', 'home'];
const EXPENSE_KEY_OPTIONS = LEDGER_GROUPS.find((g) => g.label === 'هزینه').keys;

const LEDGER_SECTIONS = [
  {
    label: 'درآمد', tone: 'income',
    keys: [['mona_income', 'درآمد منا'], ['ehsan_income', 'درآمد احسان'], ['other_income', 'سایر درآمد']],
  },
  {
    label: 'هزینه‌های زندگی', tone: 'expense',
    keys: [['home', 'منزل'], ['car', 'ماشین'], ['fun', 'تفریحات'], ['mona_personal', 'شخصی منا'], ['ehsan_personal', 'شخصی احسان']],
  },
  {
    label: 'اقساط و بدهی‌ها', tone: 'debt',
    keys: [['loan_installment', 'اقساط وام'], ['debt_repay', 'پس دادن قرض'], ['lending', 'قرض دادن'],
      ['charity', 'کمک و خیریه'], ['ehsan_business', 'کسب‌وکار احسان'], ['other', 'سایر']],
  },
  {
    label: 'سرمایه‌گذاری و تأمین مالی', tone: 'finance',
    keys: [['investment', 'سرمایه‌گذاری'], ['asset_sale', 'برداشت سرمایه'], ['borrowing', 'قرض گرفتن'], ['finance', 'تأمین مالی']],
  },
];
const LIVING_KEYS = ['home', 'car', 'fun', 'mona_personal', 'ehsan_personal'];
const DEBT_KEYS = ['loan_installment', 'debt_repay', 'lending', 'charity', 'ehsan_business', 'other'];
const FINANCE_KEYS = ['investment', 'asset_sale', 'borrowing', 'finance'];

const CARD_ICONS = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  car: '<path d="M5 16l1.5-5.5A2 2 0 0 1 8.4 9h7.2a2 2 0 0 1 1.9 1.5L19 16"/><rect x="3" y="16" width="18" height="4" rx="1.5"/><circle cx="7" cy="19.5" r="1"/><circle cx="17" cy="19.5" r="1"/>',
  fun: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14s1.3 2 3.5 2 3.5-2 3.5-2"/><path d="M9 9.5h.01M15 9.5h.01"/>',
  mona_personal: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
  ehsan_personal: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
  charity: '<path d="M12 20s-7-4.4-7-9.5A4 4 0 0 1 12 7.6 4 4 0 0 1 19 10.5c0 5.1-7 9.5-7 9.5z"/>',
  default: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
};
const DONUT_COLORS = ['#0f766e', '#2563eb', '#d97706', '#7c3aed', '#e11d48', '#64748b'];

const TABS = [
  {
    id: 'dashboard', label: 'داشبورد', short: 'خانه', title: 'داشبورد مالی',
    sub: 'نمای کلی درآمد، هزینه، پس‌انداز و تصمیم‌های خانواده',
    icon: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  },
  {
    id: 'ledger', label: 'ثبت مالی', short: 'ثبت', title: 'ثبت مالی',
    sub: 'درآمد و هزینه هر ماه — همه مبالغ به تومان',
    icon: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  },
  {
    id: 'forecast', label: 'پیش‌بینی جریان نقدی', short: 'پیش‌بینی', title: 'پیش‌بینی جریان نقدی',
    sub: 'از ماه جاری تا پایان فروردین سال بعد — قابل ویرایش',
    icon: '<path d="M4 19V5M4 19h16M7 15l4-5 3 3 5-7"/>',
  },
  {
    id: 'dues', label: 'تعهدات و اقساط', short: 'اقساط', title: 'تعهدات و اقساط',
    sub: 'وام‌ها، یادآور قسط‌ها، وام مسکن و جدول تعهدات ماهانه',
    icon: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  },
  {
    id: 'goals', label: 'اهداف و تصمیم‌ها', short: 'اهداف', title: 'اهداف و تصمیم‌ها',
    sub: 'اهداف پس‌انداز، بدهی‌ها و تصمیم‌های خرید خانواده',
    icon: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  },
  {
    id: 'assets', label: 'دارایی‌ها و سرمایه‌گذاری', short: 'دارایی', title: 'دارایی‌ها و سرمایه‌گذاری',
    sub: 'سبد سرمایه‌گذاری با قیمت روز tgju و ترازنامه خانواده',
    icon: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/>',
  },
  {
    id: 'rules', label: 'کارت‌ها و قوانین', short: 'قوانین', title: 'کارت‌ها و قوانین',
    sub: 'ساختار هزینه با کارت‌های ماهانه و قوانین رفتار مالی',
    icon: '<path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4z"/><path d="M9 12l2 2 4-4"/>',
  },
  {
    id: 'income', label: 'درآمد', short: 'درآمد', title: 'تاریخچه درآمد',
    sub: 'درآمد ماهانه منا و احسان در مقابل خط فقر',
    icon: '<path d="M4 19V9M10 19V5M16 19v-7M20 19V3"/>',
  },
];

const HOLDING_TYPES = [['سهام', 'سهام'], ['صندوق', 'صندوق'], ['طلا', 'طلا'], ['سایر', 'سایر']];
const LIQUIDITY_OPTIONS = [['high', 'نقدشونده بالا'], ['mid', 'نقدشونده متوسط'], ['low', 'غیرنقد / پایین']];
const ASSET_TYPES = [['house', 'خانه'], ['car', 'ماشین'], ['gold', 'طلا'], ['shares', 'سهام'], ['cash', 'نقد'], ['other', 'سایر']];
const PRIORITIES = [['', 'بدون اولویت'], ['1', 'اولویت ۱'], ['2', 'اولویت ۲'], ['3', 'اولویت ۳']];
const DECISION_STATUS = [['idea', 'ایده'], ['approved', 'تأییدشده'], ['bought', 'خریداری‌شده'], ['rejected', 'ردشده']];
const DECISION_CATEGORIES = ['سایر', 'خانه', 'خودرو', 'سلامت', 'آموزش', 'تفریح', 'خرید شخصی'].map((x) => [x, x]);
const TGJU_HINTS = 'geram18 (طلای ۱۸ عیار، هر گرم) · price_dollar_rl (دلار) · price_eur (یورو) · gerami (سکه گرمی) · sekee (سکه امامی) · mesghal (مثقال)';
const TGJU_TITLES = {
  geram18: 'طلای 18 عیار / 750', price_dollar_rl: 'دلار آزاد', price_eur: 'یورو',
  gerami: 'سکه گرمی', sekee: 'سکه امامی', mesghal: 'مثقال',
  gold_17: 'طلای ۱۷ عیار', crypto_bitcoin: 'بیت‌کوین',
};
const STORAGE_KEY = 'family-finance-data-v2';
const REQUIRED_KEYS = ['income', 'ledger', 'forecast', 'dues', 'loans', 'housingLoan',
  'goals', 'debts', 'decisions', 'holdings', 'balanceSheet'];
const CARD_HUES = [162, 205, 32, 278, 12, 332];

const state = {
  data: null, tab: 'dashboard', dirty: false, saving: false,
  selectedLoan: null, quotes: {}, quoteErrors: {}, priceBusy: false, priceAt: null,
  static: false, pricesFile: null,
  openLedger: {}, ledgerInit: false, collapsed: {}, forecastView: 'table',
  fcMobileMonth: 0, decisionEdit: null, reportCard: null, flashLedger: null,
};

let view, saveBtn, saveStateEl, toastEl, navEl, mobileNavEl, titleEl, infoEl, toastTimer, importFileEl, topbarRangeEl;

/* ---------- small helpers ---------- */
const sum = (arr) => arr.reduce((s, x) => s + (Number(x) || 0), 0);
const clamp01 = (x) => Math.max(0, Math.min(1, Number(x) || 0));
const faNum = (n, digits = 0) => Number(Number(n) || 0).toLocaleString('fa-IR', {
  maximumFractionDigits: digits, minimumFractionDigits: digits,
});
const faPct = (x, digits = 0) => `${faNum((Number(x) || 0) * 100, digits)}٪`;
const faYear = (y) => String(Math.trunc(Number(y) || 0)).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

function parseNum(s) {
  let t = String(s == null ? '' : s);
  t = t.replace(/[۰-۹٠-٩]/g, (c) => FA_DIGITS[c] || c);
  const neg = t.trim().startsWith('-');
  t = t.replace(/[^0-9]/g, '');
  if (t === '') return 0;
  return (neg ? -1 : 1) * parseInt(t, 10);
}

function getByPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
function setByPath(obj, path, val) {
  const p = path.split('.');
  let o = obj;
  for (let i = 0; i < p.length - 1; i++) {
    o = o[p[i]];
    if (o == null) return;
  }
  o[p[p.length - 1]] = val;
}

/* ---------- Jalali date helpers ---------- */
const pad2 = (n) => String(n).padStart(2, '0');
const div = (a, b) => ~~(a / b);
const mod = (a, b) => a - ~~(a / b) * b;
const isMonthKey = (s) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(s));
const keyFromJ = (jy, jm) => `${jy}-${pad2(jm)}`;

function jToday() {
  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', {
    year: 'numeric', month: 'numeric', day: 'numeric',
  }).formatToParts(new Date());
  const o = {};
  parts.forEach((p) => { if (p.type !== 'literal') o[p.type] = parseInt(p.value, 10); });
  return { jy: o.year, jm: o.month, jd: o.day };
}

function jalCal(jy) {
  const breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  const bl = breaks.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = breaks[0];
  let jm, jump = 0, leap, n, i;
  if (jy < jp || jy >= breaks[bl - 1]) throw new Error('sal-e shamsi na-motabar');
  for (i = 1; i < bl; i++) {
    jm = breaks[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}
function g2d(gy, gm, gd) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}
function d2g(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}
function j2d(jy, jm, jd) {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}
function d2j(jdn) {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let jd, jm, k;
  k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) {
      jm = 1 + div(k, 31);
      jd = mod(k, 31) + 1;
      return { jy, jm, jd };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  jm = 7 + div(k, 30);
  jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}
function todayJdn() {
  const t = jToday();
  return j2d(t.jy, t.jm, t.jd);
}
function jalaliMonthLength(jy, jm) {
  const next = jm === 12 ? { jy: jy + 1, jm: 1 } : { jy, jm: jm + 1 };
  return j2d(next.jy, next.jm, 1) - j2d(jy, jm, 1);
}
function parseJalaliDate(s) {
  const m = /^(\d{4})\s*[\/\-]\s*(\d{1,2})\s*[\/\-]\s*(\d{1,2})$/.exec(String(s == null ? '' : s).trim());
  if (!m) return null;
  const jy = Number(m[1]), jm = Number(m[2]), jd = Number(m[3]);
  if (jy < 1300 || jy > 1500 || jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;
  return { jy, jm, jd };
}
function normJalaliDate(p) {
  return `${p.jy}/${pad2(p.jm)}/${pad2(p.jd)}`;
}
function jalaliDateLabel(s) {
  const p = parseJalaliDate(s);
  if (!p) return String(s == null ? '' : s);
  return `${faNum(p.jd)} ${MONTHS[p.jm - 1]} ${faYear(p.jy)}`;
}
function jalaliFullToday() {
  const t = jToday();
  return `${faNum(t.jd)} ${MONTHS[t.jm - 1]} ${faYear(t.jy)}`;
}
function addMonthKey(key, delta) {
  let [y, m] = String(key).split('-').map(Number);
  const k = y * 12 + (m - 1) + delta;
  y = Math.floor(k / 12);
  m = (k % 12) + 1;
  return keyFromJ(y, m);
}
function buildMonthRange(startKey, endKey) {
  const s = normalizeMonthKey(startKey);
  const e = normalizeMonthKey(endKey);
  if (!isMonthKey(s) || !isMonthKey(e)) return [];
  const out = [];
  let k = s;
  while (out.length <= 36) {
    out.push(k);
    if (k === e) return out;
    k = addMonthKey(k, 1);
    if (k > e) return [];
  }
  return [];
}
function normalizeMonthKey(s) {
  const t = String(s == null ? '' : s).trim()
    .replace(/[۰-۹٠-٩]/g, (c) => FA_DIGITS[c] || c)
    .replace(/[\/\s]+/g, '-');
  const m = /^(\d{4})-(\d{1,2})$/.exec(t);
  if (!m) return '';
  const mm = Number(m[2]);
  return mm >= 1 && mm <= 12 ? keyFromJ(Number(m[1]), mm) : '';
}
function defaultForecastMonths() {
  const t = jToday();
  return buildMonthRange(keyFromJ(t.jy, t.jm), keyFromJ(t.jy + 1, 1));
}
function monthKeyLabel(key) {
  if (!isMonthKey(key)) return String(key == null ? '' : key);
  const [y, m] = String(key).split('-').map(Number);
  return `${MONTHS[m - 1]} ${faYear(y)}`;
}
function monthKeyName(key) {
  if (!isMonthKey(key)) return String(key == null ? '' : key);
  return MONTHS[Number(String(key).split('-')[1]) - 1];
}
function parseMonthKey(s) {
  const m = /^(\d{4})-(\d{1,2})$/.exec(String(s == null ? '' : s).trim());
  if (!m) return 0;
  const mm = Number(m[2]);
  return mm >= 1 && mm <= 12 ? Number(m[1]) * 12 + mm : 0;
}
function keyParts(k) {
  const y = Math.floor((k - 1) / 12);
  return { year: y, month: k - y * 12 };
}
function keyToStr(k) {
  const p = keyParts(k);
  return `${p.year}-${String(p.month).padStart(2, '0')}`;
}
function nextMonthKeyFrom(k) {
  const p = keyParts(k);
  return p.month === 12 ? (p.year + 1) * 12 + 1 : p.year * 12 + p.month + 1;
}
function monthLabelFromKey(s) {
  const k = parseMonthKey(s);
  if (!k) return String(s == null ? '' : s);
  const p = keyParts(k);
  return `${MONTHS[p.month - 1]} ${faYear(p.year)}`;
}
function monthsBetween(a, b) {
  const d1 = new Date(a);
  const d2 = new Date(b);
  if (!a || !b || isNaN(d1) || isNaN(d2)) return null;
  const days = (d2 - d1) / 86400000;
  if (days < 0) return null;
  return Math.max(1, Math.round(days / 30.44));
}
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function niceMax(v) {
  if (!(v > 0)) return 1;
  const mag = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / mag;
  const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  for (const s of steps) if (n <= s + 1e-9) return s * mag;
  return 10 * mag;
}
function uid(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function nextLoanDue(dueDayStr) {
  const m = /^\s*(\d{1,2})/.exec(String(dueDayStr == null ? '' : dueDayStr));
  if (!m) return null;
  const day = Number(m[1]);
  if (!(day >= 1 && day <= 31)) return null;
  const t = jToday();
  let jy = t.jy, jm = t.jm;
  let d = Math.min(day, jalaliMonthLength(jy, jm));
  if (d < t.jd) {
    if (jm === 12) { jy += 1; jm = 1; } else { jm += 1; }
    d = Math.min(day, jalaliMonthLength(jy, jm));
  }
  const days = j2d(jy, jm, d) - j2d(t.jy, t.jm, t.jd);
  return {
    jy, jm, jd: d, days,
    date: normJalaliDate({ jy, jm, jd: d }),
    label: `${faNum(d)} ${MONTHS[jm - 1]} ${faYear(jy)}`,
  };
}

function reminderBadge(days) {
  if (days < 0) return { lvl: 'bad', text: `${faNum(Math.abs(days))} روز گذشته` };
  if (days === 0) return { lvl: 'bad', text: 'امروز' };
  if (days === 1) return { lvl: 'warn', text: 'فردا' };
  if (days <= 7) return { lvl: 'warn', text: `${faNum(days)} روز دیگر` };
  return { lvl: 'soft', text: `${faNum(days)} روز دیگر` };
}

/* ---------- input builders ---------- */
function nIn(path, value, opts = {}) {
  const v = Number.isFinite(Number(value)) ? Math.round(Number(value)) : 0;
  const cls = opts.cls ? ` ${opts.cls}` : '';
  return `<input class="in num${cls}" inputmode="numeric" autocomplete="off" data-path="${path}" data-kind="int" value="${v ? faNum(v) : ''}" placeholder="—">`;
}
function tIn(path, value, opts = {}) {
  const dir = opts.date ? ' dir="ltr"' : '';
  const ph = opts.ph ? ` placeholder="${esc(opts.ph)}"` : '';
  const cls = opts.cls ? ` ${opts.cls}` : '';
  return `<input class="in${cls}" type="text" autocomplete="off" data-path="${path}" data-kind="text" value="${esc(value)}"${dir}${ph}>`;
}
function selIn(path, value, options, kind = 'text') {
  const opts = options.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(value) ? ' selected' : ''}>${esc(l)}</option>`).join('');
  return `<select class="in" data-path="${path}" data-kind="${kind}">${opts}</select>`;
}
function liqIn(path, value) {
  const v = value || 'mid';
  const opts = LIQUIDITY_OPTIONS.map(([val, l]) => `<option value="${val}"${val === v ? ' selected' : ''}>${l}</option>`).join('');
  return `<select class="in liq-sel liq-${esc(v)}" data-path="${path}" data-kind="text">${opts}</select>`;
}

/* ---------- defaults & normalization ---------- */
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

function normalizeForecast(f) {
  if (!f.months) f.months = [];
  if (!f.months.length || !f.months.every(isMonthKey)) {
    const oldMonths = f.months.map(String);
    const nm = defaultForecastMonths();
    (f.items || []).forEach((it) => {
      const ov = it.values || [];
      it.values = nm.map((k) => {
        const name = monthKeyName(k);
        const oi = oldMonths.indexOf(name);
        return oi >= 0 ? (Number(ov[oi]) || 0) : 0;
      });
    });
    f.months = nm;
  }
  f.items = (f.items || []).map((it) => ({
    ...it,
    values: f.months.map((_, i) => Number((it.values || [])[i]) || 0),
  }));
}

function normalizeData(d) {
  d.meta = d.meta || {};
  normalizeForecast(d.forecast || (d.forecast = { months: [], items: [] }));
  if (!d.behavior || !Array.isArray(d.behavior.cards) || !Array.isArray(d.behavior.rules)) {
    d.behavior = defaultBehavior();
  }
  d.behavior.cards = d.behavior.cards.map((c) => ({
    ...c,
    warnPct: c.warnPct === '' || c.warnPct == null || !Number.isFinite(Number(c.warnPct)) ? 70 : Number(c.warnPct),
  }));
  d.holdings = (d.holdings || []).map((h) => {
    const o = { symbol: '', priceAt: null, priceTitle: '', ...h };
    if (o.symbol == null) o.symbol = '';
    if (!o.liquidity) o.liquidity = /طلا|نقد/.test(o.type || '') ? 'high' : /سهام|صندوق/.test(o.type || '') ? 'mid' : 'low';
    return o;
  });
  d.loans = (d.loans || []).map((l) => ({ firstDue: '', note: '', ...l }));
  d.decisions = (d.decisions || []).map((x) => ({
    category: 'سایر', targetMonth: '', note: '', ...x,
    priority: x.priority == null || x.priority === '' ? null : Number(x.priority),
  }));
  return d;
}

/* ---------- calculations ---------- */
function ledgerTotals(row) {
  const v = (row && row.values) || {};
  const income = sum(INCOME_KEYS.map((k) => v[k]));
  const expense = sum(EXPENSE_KEYS.map((k) => v[k]));
  return { income, expense, net: income - expense };
}

function afford(amount, m, targetMonth) {
  const a = Number(amount) || 0;
  if (a <= 0) return { lvl: 'soft', label: 'مبلغ نامشخص', detail: 'مبلغ تصمیم را وارد کنید.' };
  const months = m.fcMonths;
  let budget, detail;
  if (targetMonth && months.includes(targetMonth)) {
    const i = months.indexOf(targetMonth);
    budget = m.fcNet[i];
    detail = `مازاد پیش‌بینی ${monthKeyLabel(targetMonth)}: ${faNum(budget)} تومان`;
  } else if (months.length) {
    budget = sum(m.fcNet) / months.length;
    detail = targetMonth
      ? `ماه هدف در بازه پیش‌بینی نیست؛ میانگین مازاد ماهانه: ${faNum(budget)} تومان`
      : `میانگین مازاد ماهانه پیش‌بینی: ${faNum(budget)} تومان`;
  } else {
    budget = m.bsNet;
    detail = `خالص جریان نقدی ماهانه: ${faNum(budget)} تومان`;
  }
  const base = Math.max(budget, 0);
  if (a <= base) return { lvl: 'ok', label: 'در توان برنامه', detail, base };
  if (a <= base + Math.max(m.bsNet, 0)) return { lvl: 'warn', label: 'نزدیک سقف توان', detail, base };
  return { lvl: 'bad', label: 'فراتر از توان', detail, base };
}

function monthFlags(key) {
  const t = jToday();
  const cur = keyFromJ(t.jy, t.jm);
  if (!isMonthKey(key)) return { cur: false, past: false };
  return { cur: key === cur, past: key < cur };
}

function faShort(n) {
  const v = Number(n) || 0;
  const abs = Math.abs(v);
  if (abs >= 1e9) return `${faNum(v / 1e9, 1)} میلیارد`;
  if (abs >= 1e7) return `${faNum(v / 1e6, 1)} میلیون`;
  return faNum(v);
}

function buildReminders(d, todayJdn) {
  const out = [];
  (d.loans || []).forEach((l) => {
    const nd = nextLoanDue(l.dueDay);
    if (!nd) return;
    out.push({
      title: l.title || 'وام', amount: Number(l.installment) || 0,
      dateKey: nd.date, dateLabel: nd.label, days: nd.days, source: 'loan',
      meta: l.method || 'بدون روش پرداخت',
    });
  });
  const h = d.housingLoan;
  if (h && h.nextDue) {
    const p = parseJalaliDate(h.nextDue);
    if (p) {
      try {
        const days = j2d(p.jy, p.jm, p.jd) - todayJdn;
        out.push({
          title: 'قسط وام مسکن', amount: Number(h.installment) || 0,
          dateKey: normJalaliDate(p),
          dateLabel: `${faNum(p.jd)} ${MONTHS[p.jm - 1]} ${faYear(p.jy)}`,
          days, source: 'housing', meta: 'کارت وام مسکن',
        });
      } catch (e) { /* ignore invalid date */ }
    }
  }
  return out.sort((a, b) => a.days - b.days);
}

function derive() {
  const d = state.data;
  const t = jToday();
  const tJdn = j2d(t.jy, t.jm, t.jd);

  /* income history */
  const income = [...d.income].sort((a, b) => (Number(b.year) * 12 + Number(b.month)) - (Number(a.year) * 12 + Number(a.month)));
  const latest = income[0] || { year: 0, month: 0, mona: 0, ehsan: 0, povertyLine: 0 };
  const latestTotal = (Number(latest.mona) || 0) + (Number(latest.ehsan) || 0);
  const last3 = income.slice(0, 3);
  const avg3Income = last3.length ? sum(last3.map((r) => (Number(r.mona) || 0) + (Number(r.ehsan) || 0))) / last3.length : 0;
  const dep = latestTotal > 0 ? (Number(latest.mona) || 0) / latestTotal : 0;
  const povertyRatio = (Number(latest.povertyLine) || 0) > 0 ? latestTotal / Number(latest.povertyLine) : 0;

  /* ledger */
  const ledgerRows = [...d.ledger].sort((a, b) => parseMonthKey(b.month) - parseMonthKey(a.month));
  const latestLedger = ledgerRows[0] || null;
  const expRows = ledgerRows.filter((r) => ledgerTotals(r).expense > 0);
  const last3Exp = expRows.slice(0, 3);
  const avg3Expense = last3Exp.length ? sum(last3Exp.map((r) => ledgerTotals(r).expense)) / last3Exp.length : 0;
  const spendRow = expRows[0] || latestLedger;
  const spendVals = (spendRow && spendRow.values) || {};
  const spendTotals = spendRow ? ledgerTotals(spendRow) : { income: 0, expense: 0, net: 0 };
  const spendMonthLabel = spendRow ? monthLabelFromKey(spendRow.month) : '—';
  const latestMonthKey = Number(latest.year) * 12 + (Number(latest.month) || 0);
  const ledKey = latestLedger ? parseMonthKey(latestLedger.month) : 0;
  const ledgerGap = ledKey && latestMonthKey ? Math.max(latestMonthKey - ledKey, 0) : 0;

  /* balance sheet */
  const bs = d.balanceSheet;
  const bsIncome = sum(bs.incomes.map((x) => x.amount));
  const bsDues = sum(bs.dues.map((x) => x.installment));
  const bsRatio = bsDues > 0 ? bsIncome / bsDues : 0;
  const bsNet = bsIncome - bsDues;
  const bsAssets = sum(bs.assets.map((x) => x.value));

  /* forecast */
  const f = d.forecast;
  const fcMonths = f.months.slice();
  const n = fcMonths.length;
  const fcCost = [];
  const fcIncome = [];
  const fcNet = [];
  const fcCum = [];
  let run = 0;
  for (let i = 0; i < n; i++) {
    const cost = sum(f.items.filter((it) => it.group !== 'income').map((it) => it.values[i]));
    const inc = sum(f.items.filter((it) => it.group === 'income').map((it) => it.values[i]));
    const net = inc - cost;
    run += net;
    fcCost.push(cost);
    fcIncome.push(inc);
    fcNet.push(net);
    fcCum.push(run);
  }
  let fcPeakIdx = 0;
  fcNet.forEach((v, i) => { if (v > fcNet[fcPeakIdx]) fcPeakIdx = i; });
  const savingItems = f.items.filter((it) => it.group === 'saving');
  const plannedSaving = sum(savingItems.map((it) => sum(it.values)));
  const savingBreak = savingItems.map((it) => ({ title: it.title, total: sum(it.values) }));

  /* goals, debts */
  const goals = d.goals.map((g) => {
    const target = Number(g.target) || 0;
    const saved = Number(g.saved) || 0;
    return { ...g, pct: target > 0 ? saved / target : 0 };
  });
  const goalTarget = sum(d.goals.map((g) => g.target));
  const goalSaved = sum(d.goals.map((g) => g.saved));
  const goalPct = goalTarget > 0 ? goalSaved / goalTarget : 0;
  const emergency = d.goals.find((g) => /سپر/.test(g.title)) || d.goals[0] || { title: '', target: 0, saved: 0 };
  const emPct = (Number(emergency.target) || 0) > 0 ? (Number(emergency.saved) || 0) / Number(emergency.target) : 0;
  const debtTotal = sum(d.debts.map((x) => x.amount));

  /* loans */
  const loans = d.loans.map((l) => {
    const totalCount = Number(l.totalCount) || 0;
    const paidCount = Number(l.paidCount) || 0;
    const rem = Math.max(totalCount - paidCount, 0);
    const inst = Number(l.installment) || 0;
    return {
      ...l,
      remainingCount: rem,
      remainingTotal: rem * inst,
      paidTotal: countPaid(paidCount) * inst,
      progress: totalCount > 0 ? clamp01(paidCount / totalCount) : 0,
      nextDue: nextLoanDue(l.dueDay),
    };
  });
  function countPaid(c) { return Math.max(0, Number(c) || 0); }
  const loansRemaining = sum(loans.map((l) => l.remainingTotal));
  const housing = d.housingLoan;
  const housingRemainingCount = Math.max((Number(housing.totalCount) || 0) - (Number(housing.paidCount) || 0), 0);
  const housingPct = (Number(housing.totalCount) || 0) > 0
    ? clamp01((Number(housing.paidCount) || 0) / Number(housing.totalCount)) : 0;
  const reminders = buildReminders(d, tJdn);

  /* holdings with live quotes */
  const holdings = d.holdings.map((h) => {
    const buy = Number(h.buyAmount) || 0;
    const qty = Number(h.qty) || 0;
    const sym = String(h.symbol || '').trim();
    const quote = sym && !h.sellDate ? state.quotes[sym] : null;
    const cur = quote && qty > 0 ? Math.round(qty * quote.priceToman) : (Number(h.currentValue) || 0);
    const diff = buy > 0 && cur > 0 ? cur - buy : 0;
    const ret = buy > 0 && cur > 0 ? diff / buy : null;
    const months = monthsBetween(h.buyDate, h.sellDate || todayStr());
    const mret = ret !== null && months ? ret / months : null;
    return { ...h, cur, diff, ret, months, mret, quote, sym };
  });
  const realizedNet = sum(holdings.filter((h) => h.sellDate).map((h) => h.diff));
  const openValue = sum(holdings.filter((h) => !h.sellDate).map((h) => h.cur));

  /* behavior cards */
  const behaviorCards = (d.behavior.cards || []).map((c) => {
    const labelEntry = EXPENSE_KEY_OPTIONS.find((k) => k[0] === c.ledgerKey);
    const limit = Number(c.limit) || 0;
    const spent = Number(spendVals[c.ledgerKey]) || 0;
    const warnPct = c.warnPct === '' || c.warnPct == null || !Number.isFinite(Number(c.warnPct)) ? 70 : Number(c.warnPct);
    return {
      ...c, limit, spent, warnPct, warn: warnPct / 100, keyLabel: labelEntry ? labelEntry[1] : (c.ledgerKey || '—'),
      pct: limit > 0 ? spent / limit : 0,
    };
  });

  /* plan progress */
  const savingRate = spendTotals.income > 0
    ? clamp01((spendTotals.income - spendTotals.expense) / spendTotals.income)
    : 0;
  const planPct = (clamp01(goalPct) + clamp01(emPct) + savingRate) / 3;

  return {
    today: t, todayJdn: tJdn,
    income, latest, latestTotal, avg3Income, dep, povertyRatio,
    ledgerRows, latestLedger, spendRow, spendMonthLabel, spendTotals, avg3Expense, expRowsCount: expRows.length, ledgerGap,
    bsIncome, bsDues, bsRatio, bsNet, bsAssets,
    fcMonths, fcCost, fcIncome, fcNet, fcCum, fcPeakIdx, plannedSaving, savingBreak,
    goals, goalTarget, goalSaved, goalPct, emergency, emPct, debtTotal,
    loans, loansRemaining, housingRemainingCount, housingPct, reminders,
    holdings, realizedNet, openValue, behaviorCards,
    savingRate, planPct,
  };
}

/* ---------- alerts ---------- */
function buildAlerts(m) {
  const d = state.data;
  const out = [];

  if (m.emergency && (Number(m.emergency.target) || 0) > 0 && (Number(m.emergency.saved) || 0) <= 0) {
    out.push({ level: 'bad', text: `${esc(m.emergency.title)} هنوز صفر است؛ هدف آن ${faNum(m.emergency.target)} تومان است.` });
  } else if (m.emergency && (Number(m.emergency.target) || 0) > 0 && m.emPct < 1) {
    out.push({ level: 'warn', text: `${esc(m.emergency.title)}: ${faPct(m.emPct)} از هدف کامل شده است.` });
  }

  /* reminders */
  m.reminders.forEach((r) => {
    if (r.days < 0) {
      out.push({ level: 'bad', text: `${esc(r.title)}: تاریخ ${esc(r.dateLabel)} گذشته است (${faNum(Math.abs(r.days))} روز). تاریخ قسط بعدی را به‌روز کنید.` });
    } else if (r.days <= 7) {
      out.push({ level: 'warn', text: `${esc(r.title)}: ${r.days === 0 ? 'امروز' : r.days === 1 ? 'فردا' : `${faNum(r.days)} روز دیگر`} سررسید می‌شود — ${faNum(r.amount)} تومان.` });
    }
  });

  /* spending cards over limit */
  if (m.spendRow) {
    m.behaviorCards.forEach((c) => {
      if (c.limit > 0 && c.spent > c.limit) {
        out.push({ level: 'bad', text: `سقف کارت «${esc(c.title)}» رد شد: ${faNum(c.spent)} از ${faNum(c.limit)} تومان در ${esc(m.spendMonthLabel)}.` });
      } else if (c.limit > 0 && c.pct >= c.warn && c.spent > 0) {
        out.push({ level: 'warn', text: `کارت «${esc(c.title)}» به سقف نزدیک است: ${faPct(c.pct)} از ${faNum(c.limit)} تومان.` });
      }
    });
  }

  /* forecast */
  if (m.fcCum.length && m.fcCum[m.fcCum.length - 1] < 0) {
    out.push({ level: 'bad', text: `پیش‌بینی جریان نقدی در پایان بازه ${faNum(m.fcCum[m.fcCum.length - 1])} تومان منفی است.` });
  }

  /* holdings */
  const holdings = state.data.holdings;
  holdings.forEach((h) => {
    const sym = String(h.symbol || '').trim();
    if (!h.sellDate && sym && state.quoteErrors[sym]) {
      out.push({ level: 'warn', text: `قیمت روز «${esc(h.name || sym)}» از tgju دریافت نشد: ${esc(state.quoteErrors[sym])}` });
    }
    if ((Number(h.buyAmount) || 0) > 0 && !(Number(h.currentValue) > 0) && !h.sellDate) {
      out.push({ level: 'warn', text: `ارزش روز «${esc(h.name)}» ثبت نشده است؛ مقدار (گرم یا تعداد) و نماد tgju را وارد کنید.` });
    }
  });

  if (m.ledgerGap > 0 && m.latestLedger) {
    out.push({
      level: 'warn',
      text: `ثبت مالی تا ${esc(monthLabelFromKey(m.latestLedger.month))} پر است؛ ${faNum(m.ledgerGap)} ماه بعد از آن ثبت نشده است.`,
    });
  }

  if (m.bsDues > 0 && m.bsRatio > 0 && m.bsRatio < 1.5) {
    out.push({ level: 'warn', text: `نسبت جریان نقدی ${faNum(m.bsRatio, 2)} است؛ کمتر از ۱٫۵.` });
  }

  const p1NoAmount = d.decisions.filter((x) => Number(x.priority) === 1 && !(Number(x.amount) > 0)).map((x) => x.title);
  if (p1NoAmount.length) {
    out.push({ level: 'warn', text: `تصمیم اولویت ۱ بدون مبلغ: ${p1NoAmount.map(esc).join('، ')}.` });
  }

  if (m.goalSaved <= 0 && m.goalTarget > 0) {
    out.push({ level: 'bad', text: 'هیچ مبلغی برای اهداف پس‌انداز ثبت نشده است.' });
  }

  if (m.povertyRatio > 0) {
    out.push({
      level: m.povertyRatio >= 1.5 ? 'ok' : 'warn',
      text: `درآمد ${faNum(m.povertyRatio, 1)} برابر خط فقر است.`,
    });
  }

  out.push({ level: 'ok', text: 'شماره کارت، شبا، شماره حساب و رمز عبور در داده‌های برنامه نیستند.' });

  const rank = { bad: 0, warn: 1, ok: 2 };
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}

/* ---------- charts ---------- */
function forecastChart(m) {
  const months = m.fcMonths;
  const n = months.length;
  if (!n) return '<div class="empty">داده‌ای برای نمودار نیست.</div>';
  const W = 640, H = 236, L = 46, R = 12, T = 16, B = 32;
  const hi = niceMax(Math.max(1, ...m.fcCum, ...m.fcNet));
  const lo = Math.min(0, ...m.fcNet, ...m.fcCum);
  const span = (hi - lo) || 1;
  const y = (v) => T + ((hi - v) / span) * (H - T - B);
  const iw = W - L - R;
  const slot = iw / n;
  const cx = (i) => L + slot * (i + 0.5);
  let s = '';
  for (let k = 0; k <= 4; k++) {
    const v = lo + (span * k) / 4;
    const yy = y(v);
    s += `<line x1="${L}" y1="${yy.toFixed(1)}" x2="${W - R}" y2="${yy.toFixed(1)}" stroke="#e2e8e6"/>`;
    s += `<text x="${L - 8}" y="${(yy + 3.5).toFixed(1)}" text-anchor="end" class="ax">${faNum(Math.round(v / 1e6))}م</text>`;
  }
  s += `<line x1="${L}" y1="${y(0).toFixed(1)}" x2="${W - R}" y2="${y(0).toFixed(1)}" stroke="#b9c7c2"/>`;
  const bw = Math.max(8, Math.min(slot * 0.46, 28));
  m.fcNet.forEach((v, i) => {
    const top = Math.min(y(0), y(v));
    const h = Math.max(1, Math.abs(y(v) - y(0)));
    s += `<rect x="${(cx(i) - bw / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${v >= 0 ? '#1a8a76' : '#b23a2f'}" opacity=".42"><title>${esc(monthKeyLabel(months[i]))}: مازاد ${faNum(v)} تومان</title></rect>`;
  });
  const pts = m.fcCum.map((v, i) => `${cx(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  s += `<polyline points="${pts}" fill="none" stroke="#18324a" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
  m.fcCum.forEach((v, i) => {
    s += `<circle cx="${cx(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3.4" fill="#18324a"><title>${esc(monthKeyLabel(months[i]))}: مازاد تجمیعی ${faNum(v)} تومان</title></circle>`;
  });
  months.forEach((key, i) => {
    s += `<text x="${cx(i).toFixed(1)}" y="${H - 10}" text-anchor="middle" class="ax">${esc(monthKeyName(key))}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="نمودار پیش‌بینی جریان نقدی">${s}</svg>`;
}

function incomeChart() {
  const inc = [...state.data.income]
    .sort((a, b) => (Number(a.year) * 12 + Number(a.month)) - (Number(b.year) * 12 + Number(b.month)))
    .slice(-24);
  if (inc.length < 2) return '<div class="empty">داده کافی برای نمودار نیست.</div>';
  const W = 640, H = 226, L = 48, R = 12, T = 16, B = 34;
  const vals = inc.map((r) => (Number(r.mona) || 0) + (Number(r.ehsan) || 0));
  const pov = inc.map((r) => Number(r.povertyLine) || 0);
  const hi = niceMax(Math.max(1, ...vals, ...pov));
  const y = (v) => T + ((hi - v) / hi) * (H - T - B);
  const n = inc.length;
  const iw = W - L - R;
  const slot = iw / n;
  const cx = (i) => L + slot * (i + 0.5);
  let s = '';
  for (let k = 0; k <= 4; k++) {
    const v = (hi * k) / 4;
    const yy = y(v);
    s += `<line x1="${L}" y1="${yy.toFixed(1)}" x2="${W - R}" y2="${yy.toFixed(1)}" stroke="#e2e8e6"/>`;
    s += `<text x="${L - 8}" y="${(yy + 3.5).toFixed(1)}" text-anchor="end" class="ax">${faNum(Math.round(v / 1e6))}م</text>`;
  }
  const line = (arr) => arr.map((v, i) => `${cx(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  s += `<polyline points="${line(pov)}" fill="none" stroke="#c9842a" stroke-width="2" stroke-dasharray="5 4" stroke-linejoin="round"/>`;
  s += `<polyline points="${line(vals)}" fill="none" stroke="#0f6b5c" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
  inc.forEach((r, i) => {
    const lbl = `${MONTHS[(Number(r.month) || 1) - 1]} ${faYear(r.year)}`;
    s += `<circle cx="${cx(i).toFixed(1)}" cy="${y(vals[i]).toFixed(1)}" r="2.6" fill="#0f6b5c"><title>${esc(lbl)}: درآمد ${faNum(vals[i])} تومان</title></circle>`;
  });
  const step = Math.max(1, Math.ceil(n / 6));
  inc.forEach((r, i) => {
    const isLast = i === n - 1;
    if (i % step !== 0 && !isLast) return;
    if (!isLast && n - 1 - i < step * 0.6) return;
    s += `<text x="${cx(i).toFixed(1)}" y="${H - 10}" text-anchor="middle" class="ax">${MONTHS[(Number(r.month) || 1) - 1]}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="نمودار درآمد و خط فقر">${s}</svg>`;
}

/* ---------- reminders partial ---------- */
function remindersHtml(m, limit) {
  const items = limit ? m.reminders.slice(0, limit) : m.reminders;
  if (!items.length) return '<div class="empty">برای اقساط، روز سررسید یا تاریخ قسط بعدی ثبت کنید.</div>';
  return items.map((r) => {
    const b = reminderBadge(r.days);
    const cls = r.days < 0 ? 'over' : r.days <= 7 ? 'soon' : '';
    const parts = String(r.dateLabel).split(' ');
    return `<div class="remind ${cls}">
      <div class="r-date"><span class="r-day">${esc(parts[0] || '')}</span><span class="r-mon">${esc(parts[1] || '')}</span></div>
      <div class="r-body">
        <div class="r-title">${esc(r.title)}</div>
        <div class="r-meta">${esc(r.dateLabel)} · ${esc(r.meta || '')}</div>
      </div>
      <div style="text-align:left">
        <div class="r-amt">${faNum(r.amount)} <span class="unit">تومان</span></div>
        <span class="pill ${b.lvl}">${b.text}</span>
      </div>
    </div>`;
  }).join('');
}

/* ---------- dashboard ---------- */
function renderDashboard() {
  const m = derive();
  const d = state.data;
  const monthTxt = m.latest.year ? `${MONTHS[(Number(m.latest.month) || 1) - 1]} ${faYear(m.latest.year)}` : '—';
  const bar = (p, lvl) => `<div class="bar"><span class="fill ${lvl}" style="width:${Math.max(2, Math.min(100, Math.round((Number(p) || 0) * 100)))}%"></span></div>`;
  const ratioLvl = m.bsRatio >= 1.5 ? 'ok' : m.bsRatio >= 1 ? 'warn' : 'bad';
  const ratioTxt = m.bsRatio >= 1.5 ? 'خوب' : m.bsRatio >= 1 ? 'مرزی' : 'کم';
  const emLvl = m.emPct >= 1 ? 'ok' : m.emPct > 0 ? 'warn' : 'bad';
  const emPill = m.emPct >= 1 ? '<span class="pill ok">هدف کامل شد</span>'
    : m.emPct > 0 ? '<span class="pill warn">در حال پیشرفت</span>'
      : '<span class="pill bad">هنوز شروع نشده</span>';
  const goalLvl = m.goalPct >= 1 ? 'ok' : m.goalPct > 0 ? 'warn' : 'bad';
  const planLvl = m.planPct >= 0.7 ? 'ok' : m.planPct >= 0.4 ? 'warn' : 'bad';
  const planTxt = m.planPct >= 0.7 ? 'روی برنامه' : m.planPct >= 0.4 ? 'نیاز به توجه' : 'عقب از برنامه';
  const n = m.fcMonths.length;
  const fcMonths = n ? `${esc(monthKeyLabel(m.fcMonths[0]))} تا ${esc(monthKeyLabel(m.fcMonths[n - 1]))}` : '—';
  const alerts = buildAlerts(m);
  const alertsHtml = alerts.map((a) => `<div class="alert"><span class="dot ${a.level}"></span><div>${a.text}</div></div>`).join('') || '<div class="empty">هشداری نیست.</div>';

  const loansMini = m.loans.map((l) => `<tr><td>${esc(l.title)}</td><td class="num">${faNum(l.installment)}</td><td class="num">${faNum(l.remainingTotal)}</td></tr>`).join('');
  const goalsMini = m.goals.map((g) => {
    const lvl = g.pct >= 1 ? 'ok' : g.pct > 0 ? 'warn' : 'bad';
    return `<div class="goal-line">
      <div class="goal-head"><b>${esc(g.title)}</b><span>${faNum(g.saved)} از ${faNum(g.target)} تومان</span></div>
      ${bar(g.pct, lvl)}
      <div class="hint">${(Number(g.target) || 0) > 0 ? faPct(g.pct) : 'هدف تعیین نشده'}</div>
    </div>`;
  }).join('') || '<div class="hint">هدفی ثبت نشده است.</div>';
  const debtsMini = d.debts.map((x) => `<li><span class="lbl">${esc(x.person)}</span><span class="val">${faNum(x.amount)}</span></li>`).join('');
  const decisionsMini = [...d.decisions]
    .sort((a, b) => (a.priority == null || a.priority === '' ? 9 : Number(a.priority)) - (b.priority == null || b.priority === '' ? 9 : Number(b.priority)))
    .slice(0, 5).map((x) => {
      const a = afford(x.amount, m, x.targetMonth);
      const pr = x.priority == null || x.priority === '' ? ''
        : `<span class="pill ${Number(x.priority) === 1 ? 'bad' : Number(x.priority) === 2 ? 'warn' : 'soft'}">اولویت ${faNum(x.priority)}</span>`;
      return `<li><span class="lbl">${esc(x.title)} ${pr}</span><span class="val">${faNum(x.amount)} <span class="pill ${a.lvl}">${a.label}</span></span></li>`;
    }).join('') || '<li><span class="lbl">تصمیمی ثبت نشده است.</span></li>';

  const ledgerMini = m.ledgerRows.slice(0, 6).map((row) => {
    const t = ledgerTotals(row);
    return `<tr><td>${esc(monthLabelFromKey(row.month))}</td><td class="num">${faNum(t.income)}</td><td class="num">${faNum(t.expense)}</td><td class="num calc ${t.net < 0 ? 'neg' : t.net > 0 ? 'pos' : ''}">${faNum(t.net)}</td></tr>`;
  }).join('');

  return `
  <section class="grid kpis">
    <div class="card">
      <div class="kpi-top"><h2>درآمد آخرین ماه</h2><span class="badge soft">${monthTxt}</span></div>
      <div class="big">${faNum(m.latestTotal)}<span class="unit">تومان</span></div>
      <div class="hint">منا ${faNum(m.latest.mona || 0)} · احسان ${faNum(m.latest.ehsan || 0)}</div>
      <div class="hint">میانگین ۳ ماه: <b>${faNum(m.avg3Income)}</b> تومان</div>
    </div>
    <div class="card">
      <div class="kpi-top"><h2>خالص جریان نقدی ماهانه</h2><span class="pill ${ratioLvl}">${ratioTxt}</span></div>
      <div class="big">${faNum(m.bsNet)}<span class="unit">تومان</span></div>
      <div class="hint">درآمد ماهانه ${faNum(m.bsIncome)} · قسط‌ها ${faNum(m.bsDues)} تومان</div>
      <div class="hint">نسبت جریان نقدی: <b>${faNum(m.bsRatio, 2)}×</b></div>
    </div>
    <div class="card">
      <div class="kpi-top"><h2>تحقق برنامه مالی</h2><span class="pill ${planLvl}">${planTxt}</span></div>
      <div class="big">${faPct(m.planPct)}</div>
      ${bar(m.planPct, planLvl)}
      <div class="breakdown">
        <div><span>اهداف پس‌انداز</span><b>${faPct(clamp01(m.goalPct))}</b></div>
        <div><span>سپر مالی</span><b>${faPct(clamp01(m.emPct))}</b></div>
        <div><span>کنترل هزینه ${esc(m.spendMonthLabel)}</span><b>${faPct(m.savingRate)}</b></div>
      </div>
    </div>
    <div class="card">
      <div class="kpi-top"><h2>سپر مالی</h2><span class="badge soft">${esc(m.emergency.title || '')}</span></div>
      <div class="big">${faNum(m.emergency.saved || 0)}<span class="unit">از ${faNum(m.emergency.target || 0)} تومان</span></div>
      ${bar(m.emPct, emLvl)}
      <div class="hint">${emPill}</div>
    </div>
  </section>

  <section class="grid three" style="margin-top:14px">
    <div class="card">
      <div class="kpi-top"><h2>میانگین هزینه ۳ ماه</h2><span class="badge soft">ثبت مالی</span></div>
      <div class="big sm">${faNum(m.avg3Expense)}<span class="unit">تومان</span></div>
      <div class="hint">میانگین ۳ ماه آخر از ${faNum(m.expRowsCount)} ماه دارای هزینه</div>
      <div class="hint">آخرین ماه ثبت مالی: <b>${m.latestLedger ? esc(monthLabelFromKey(m.latestLedger.month)) : '—'}</b></div>
    </div>
    <div class="card">
      <div class="kpi-top"><h2>نسبت جریان نقدی</h2><span class="pill ${ratioLvl}">${ratioTxt}</span></div>
      <div class="big sm">${faNum(m.bsRatio, 2)}<span class="unit">×</span></div>
      <div class="hint">درآمد ماهانه تقسیم بر قسط‌ها؛ حد سالم ۱٫۵×</div>
      <div class="hint">خالص جریان نقدی: <b>${faNum(m.bsNet)}</b> تومان</div>
    </div>
    <div class="card">
      <div class="kpi-top"><h2>تحقق اهداف</h2></div>
      <div class="big sm">${faPct(m.goalPct)}</div>
      ${bar(m.goalPct, goalLvl)}
      <div class="hint">${faNum(m.goalSaved)} از ${faNum(m.goalTarget)} تومان · ${faNum(d.goals.length)} هدف</div>
    </div>
  </section>

  <div class="section-title">پیش‌بینی جریان نقدی پیش رو <span class="st-sub">از ${fcMonths} · ${faNum(n)} ماه · امروز ${jalaliFullToday()}</span></div>
  <div class="grid two">
    <div class="card">
      <h3>مازاد ماهانه و مازاد تجمیعی</h3>
      <div class="chart">${forecastChart(m)}</div>
      <div class="legend">
        <span><i style="background:#1a8a76;opacity:.5"></i>مازاد هر ماه</span>
        <span><i style="background:#18324a"></i>مازاد تجمیعی</span>
      </div>
    </div>
    <div class="card">
      <h3>خلاصه برنامه (${fcMonths})</h3>
      <ul class="list">
        <li><span class="lbl">جمع هزینه ماهانه (با پس‌انداز)</span><span class="val">${n ? `${faNum(m.fcCost[0])} ← ${faNum(m.fcCost[n - 1])}` : '—'}</span></li>
        <li><span class="lbl">جمع درآمد ماهانه</span><span class="val">${n ? `${faNum(m.fcIncome[0])} ← ${faNum(m.fcIncome[n - 1])}` : '—'}</span></li>
        <li><span class="lbl">بیشترین مازاد ماه</span><span class="val">${n ? `${esc(monthKeyLabel(m.fcMonths[m.fcPeakIdx]))} — ${faNum(m.fcNet[m.fcPeakIdx])}` : '—'}</span></li>
        <li><span class="lbl">مازاد تجمیعی پایان</span><span class="val">${n ? faNum(m.fcCum[n - 1]) : '—'}</span></li>
        <li><span class="lbl">پس‌انداز برنامه‌ریزی‌شده</span><span class="val">${faNum(m.plannedSaving)}</span></li>
      </ul>
      <div class="hint">
        همه مبالغ به تومان.
        ${m.savingBreak.length ? 'اجزای پس‌انداز: ' + m.savingBreak.map((x) => `${esc(x.title)} ${faNum(x.total)}`).join(' · ') : ''}
      </div>
    </div>
  </div>

  <div class="section-title">هشدارها و یادآور اقساط</div>
  <div class="grid two">
    <div class="card">
      <h3>هشدارها</h3>
      ${alertsHtml}
    </div>
    <div class="card">
      <h3>یادآور اقساط</h3>
      ${remindersHtml(m, 5)}
      ${m.reminders.length > 5 ? `<div class="hint">${faNum(m.reminders.length - 5)} مورد دیگر در تب «تعهدات و اقساط».</div>` : ''}
    </div>
  </div>

  <div class="section-title">تعهدات، اهداف و تصمیم‌ها</div>
  <div class="grid three">
    <div class="card">
      <h3>وام و اقساط جاری</h3>
      <div class="table-wrap" style="border:0;box-shadow:none">
        <table>
          <thead><tr><th>مورد</th><th class="num" style="text-align:left">قسط</th><th class="num" style="text-align:left">باقی‌مانده</th></tr></thead>
          <tbody>${loansMini}</tbody>
          <tfoot><tr class="sum-row"><td>جمع باقی‌مانده</td><td></td><td class="num calc">${faNum(m.loansRemaining)}</td></tr></tfoot>
        </table>
      </div>
      <div class="hint">مبالغ به تومان. قسط بعدی وام مسکن: <b>${esc(d.housingLoan.nextDue || '—')}</b> — ${faNum(d.housingLoan.installment)} تومان</div>
    </div>
    <div class="card">
      <h3>اهداف و بدهی‌ها</h3>
      ${goalsMini}
      <h3 style="margin-top:16px">بدهی به افراد</h3>
      <ul class="list">
        ${debtsMini}
        <li><span class="lbl">جمع بدهی‌ها</span><span class="val">${faNum(m.debtTotal)} تومان</span></li>
      </ul>
    </div>
    <div class="card">
      <h3>تصمیم‌های پیش رو</h3>
      <ul class="list">${decisionsMini}</ul>
      <div class="hint">توان خرید با مازاد پیش‌بینی مقایسه می‌شود. همه تصمیم‌ها در تب «اهداف و تصمیم‌ها» است.</div>
    </div>
  </div>

  <div class="section-title">درآمد، ثبت مالی و سبد سرمایه‌گذاری</div>
  <div class="grid two">
    <div class="card">
      <h3>درآمد و خط فقر (۲۴ ماه آخر)</h3>
      <div class="chart">${incomeChart()}</div>
      <div class="legend">
        <span><i style="background:#0f6b5c"></i>درآمد کل (منا + احسان)</span>
        <span><i style="background:#c9842a"></i>خط فقر</span>
      </div>
    </div>
    <div class="card">
      <h3>ثبت مالی — ماه‌های آخر</h3>
      ${m.ledgerRows.length ? `<div class="table-wrap" style="box-shadow:none">
        <table>
          <thead><tr><th>ماه</th><th class="num" style="text-align:left">درآمد</th><th class="num" style="text-align:left">هزینه</th><th class="num" style="text-align:left">خالص ماه</th></tr></thead>
          <tbody>${ledgerMini}</tbody>
        </table>
      </div>` : '<div class="empty">ماهی در ثبت مالی نیست.</div>'}
      <ul class="list" style="margin-top:10px">
        <li><span class="lbl">ارزش روز سبد سرمایه‌گذاری (باز)</span><span class="val">${faNum(m.openValue)} تومان</span></li>
        <li><span class="lbl">جمع ارزش دارایی‌های ترازنامه</span><span class="val">${faNum(m.bsAssets)} تومان</span></li>
      </ul>
    </div>
  </div>

  <div class="section-title">پشتیبان داده‌ها</div>
  <div class="card backup-card">
    <div>
      <h3>داده‌های من</h3>
      <div class="hint">${state.static
        ? 'این نسخه آنلاین است؛ تغییرات در حافظه همین مرورگر ذخیره می‌شود و به سروری فرستاده نمی‌شود. برای نگه‌داشتن داده‌ها روی چند دستگاه، فایل پشتیبان بگیرید و در دستگاه دیگر «بازیابی از فایل» را بزنید.'
        : 'داده‌ها در فایل app/data/db.json روی همین کامپیوتر ذخیره می‌شوند. برای نگه‌داشتن نسخه پشتیبان، فایل را دانلود کنید.'}</div>
    </div>
    <div class="btn-row">
      <button class="btn small" type="button" data-action="export-data">دانلود فایل پشتیبان</button>
      <button class="btn small" type="button" data-action="import-data">بازیابی از فایل</button>
    </div>
  </div>

  <div class="notice">
    <strong>شاخص سلامت مالی (شاخص غفاری)</strong>
    <span>فعلاً محاسبه نمی‌شود. فرمول و وزن‌های این شاخص هنوز تعیین نشده است.</span>
  </div>`;
}

/* ---------- ledger ---------- */
function renderLedger() {
  const d = state.data;
  const order = d.ledger
    .map((row, idx) => ({ row, idx }))
    .sort((a, b) => parseMonthKey(b.row.month) - parseMonthKey(a.row.month));
  if (!state.ledgerInit && order.length) {
    state.openLedger[order[0].row.id] = true;
    state.ledgerInit = true;
  }

  let totInc = 0, totLiving = 0, totDebt = 0, totNet = 0;
  order.forEach(({ row }) => {
    const v = row.values || {};
    const t = ledgerTotals(row);
    totInc += t.income; totLiving += sum(LIVING_KEYS.map((k) => v[k]));
    totDebt += sum(DEBT_KEYS.map((k) => v[k])); totNet += t.net;
  });

  const kpis = `<section class="grid kpis">
    <div class="card tone-green">
      <div class="kpi-top"><h2>جمع دریافتی دوره</h2><span class="badge soft">${faNum(order.length)} ماه</span></div>
      <div class="big">${faNum(totInc)}<span class="unit">تومان</span></div>
      <div class="hint">درآمد ثبت‌شده در همه ماه‌ها</div>
    </div>
    <div class="card tone-amber">
      <div class="kpi-top"><h2>جمع هزینه زندگی</h2></div>
      <div class="big">${faNum(totLiving)}<span class="unit">تومان</span></div>
      <div class="hint">منزل، ماشین، تفریح و شخصی</div>
    </div>
    <div class="card tone-navy">
      <div class="kpi-top"><h2>جمع اقساط و بدهی‌ها</h2></div>
      <div class="big">${faNum(totDebt)}<span class="unit">تومان</span></div>
      <div class="hint">اقساط وام، قرض، کمک و سایر</div>
    </div>
    <div class="card ${totNet < 0 ? 'tone-red' : 'tone-green'}">
      <div class="kpi-top"><h2>خالص جریان نقدی دوره</h2><span class="pill ${totNet < 0 ? 'bad' : 'ok'}">${totNet < 0 ? 'کسری' : 'مثبت'}</span></div>
      <div class="big ${totNet < 0 ? 'neg' : totNet > 0 ? 'pos' : ''}">${faNum(totNet)}<span class="unit">تومان</span></div>
      <div class="hint">درآمد منهای هزینه‌های ثبت‌شده</div>
    </div>
  </section>`;

  const cards = order.map(({ row, idx }) => {
    const v = row.values || {};
    const t = ledgerTotals(row);
    const flags = monthFlags(row.month);
    const open = !!state.openLedger[row.id];
    const cls = ['month-card', open ? 'open' : '', flags.cur ? 'current' : '', flags.past ? 'past' : ''].filter(Boolean).join(' ');
    const badge = flags.cur ? '<span class="pill ok">ماه جاری</span>'
      : flags.past ? '<span class="pill soft">ماه بسته‌شده</span>'
        : '<span class="pill info">پیش‌رو</span>';
    const sections = LEDGER_SECTIONS.map((sec) => {
      const secTotal = sum(sec.keys.map(([k]) => v[k]));
      const isCost = sec.tone !== 'income';
      return `<div class="ledger-sec">
        <div class="sec-head ${sec.tone}">
          <h4><span class="sec-dot"></span>${sec.label}</h4>
          <span class="sec-total">جمع: <b>${isCost ? '−' : '+'}${faNum(secTotal)}</b> تومان</span>
        </div>
        <div class="field-grid">
          ${sec.keys.map(([k, label]) => `<label class="fld"><span>${label}</span>${nIn(`ledger.${idx}.values.${k}`, v[k] || 0)}</label>`).join('')}
        </div>
      </div>`;
    }).join('');

    const added = state.flashLedger === row.id;
    return `<article class="${cls}${added ? ' just-added' : ''}">
      <div class="month-head">
        <button class="month-toggle" type="button" data-action="toggle-ledger" data-id="${esc(row.id)}" aria-expanded="${open}" title="${open ? 'بستن جزئیات ماه' : 'ویرایش جزئیات ماه'}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
        </button>
        <div class="month-name">${esc(monthLabelFromKey(row.month))} ${badge}</div>
        <input class="in month-in" dir="ltr" autocomplete="off" data-path="ledger.${idx}.month" data-kind="text" value="${esc(row.month)}" title="ماه را به شکل 1403-12 وارد کنید">
        <div class="month-metrics">
          <span class="mm">درآمد<b>${faNum(t.income)}</b></span>
          <span class="mm">هزینه<b>${faNum(t.expense)}</b></span>
          <span class="mm ${t.net < 0 ? 'neg' : t.net > 0 ? 'pos' : ''}">خالص ماه<b>${faNum(t.net)}</b></span>
        </div>
        <details class="menu">
          <summary title="گزینه‌های ماه" aria-label="گزینه‌های ماه">⋮</summary>
          <div class="menu-pop">
            <button type="button" data-action="del-ledger" data-id="${esc(row.id)}">حذف ماه</button>
          </div>
        </details>
      </div>
      ${open ? `<div class="month-body">${sections}</div>` : ''}
    </article>`;
  }).join('');
  state.flashLedger = null;

  return `
  ${kpis}
  <div class="page-head" style="margin-top:18px">
    <div class="hint">مبالغ به <b>تومان</b> است. روی هر ماه بزنید تا جزئیات آن باز شود. مقدار خالی یعنی صفر.</div>
    <button class="btn small" type="button" data-action="add-ledger">+ افزودن ماه</button>
  </div>
  ${order.length ? `<div class="month-list">${cards}</div>` : '<div class="card empty">ماهی ثبت نشده است. با دکمه «افزودن ماه» شروع کنید.</div>'}`;
}

/* ---------- forecast ---------- */
function renderForecast() {
  const f = state.data.forecast;
  const months = f.months;
  const n = months.length;
  const m = derive();
  const cur = keyFromJ(jToday().jy, jToday().jm);
  const groups = [['expense', 'هزینه‌ها'], ['saving', 'پس‌انداز و سرمایه‌گذاری'], ['income', 'درآمد']];

  if (!n) {
    return `<div class="card empty">برای ساخت بازه، دکمه «از امروز تا پایان فروردین سال بعد» را در بالای صفحه بزنید. تاریخ امروز: <b>${jalaliFullToday()}</b>.</div>`;
  }

  const sumIncome = sum(m.fcIncome);
  const sumCost = sum(m.fcCost);
  const sumNet = sum(m.fcNet);
  const minCum = Math.min(...m.fcCum);
  const minIdx = m.fcCum.indexOf(minCum);
  const negMonths = m.fcNet.filter((v) => v < 0).length;
  const minLvl = minCum >= 0 ? 'kpi-top' : '';
  const kpis = `<section class="grid kpis fc">
    <div class="card tone-green">
      <div class="kpi-top"><h2>مجموع دریافتی دوره</h2><span class="badge soft">${faNum(n)} ماه</span></div>
      <div class="big">${faNum(sumIncome)}<span class="unit">تومان</span></div>
      <div class="hint">${esc(monthKeyLabel(months[0]))} تا ${esc(monthKeyLabel(months[n - 1]))}</div>
    </div>
    <div class="card tone-amber">
      <div class="kpi-top"><h2>مجموع پرداختی دوره</h2></div>
      <div class="big">${faNum(sumCost)}<span class="unit">تومان</span></div>
      <div class="hint">هزینه‌ها + پس‌انداز برنامه‌ریزی‌شده</div>
    </div>
    <div class="card ${sumNet < 0 ? 'tone-red' : 'tone-green'}">
      <div class="kpi-top"><h2>خالص جریان نقدی دوره</h2><span class="pill ${sumNet < 0 ? 'bad' : 'ok'}">${sumNet < 0 ? 'کسری' : 'مثبت'}</span></div>
      <div class="big ${sumNet < 0 ? 'neg' : sumNet > 0 ? 'pos' : ''}">${faNum(sumNet)}<span class="unit">تومان</span></div>
      <div class="hint">${negMonths ? `${faNum(negMonths)} ماه با مازاد منفی` : 'هیچ ماهی مازاد منفی ندارد'}</div>
    </div>
    <div class="card ${minCum < 0 ? 'tone-red' : minCum === 0 ? 'tone-amber' : 'tone-green'}">
      <div class="kpi-top"><h2>کمترین کفایت نقد</h2><span class="pill ${minCum < 0 ? 'bad' : minCum === 0 ? 'warn' : 'ok'}">${minCum < 0 ? 'ریسک کسری' : minCum === 0 ? 'مرزی' : 'امن'}</span></div>
      <div class="big ${minCum < 0 ? 'neg' : 'pos'}">${faNum(minCum)}<span class="unit">تومان</span></div>
      <div class="hint">کمترین مازاد تجمیعی در ${esc(monthKeyLabel(months[minIdx]))}</div>
    </div>
  </section>`;

  const viewToggle = `<div class="seg" role="tablist" aria-label="نوع نمایش">
    <button type="button" class="${state.forecastView === 'table' ? 'active' : ''}" data-action="forecast-view" data-view="table">جدول</button>
    <button type="button" class="${state.forecastView === 'chart' ? 'active' : ''}" data-action="forecast-view" data-view="chart">نمودار</button>
  </div>`;

  const toolbar = `<div class="page-head">
    <div class="hint">برنامه <b>${esc(monthKeyLabel(months[0]))}</b> تا <b>${esc(monthKeyLabel(months[n - 1]))}</b> (${faNum(n)} ماه). مبالغ به <b>تومان</b>. هر خانه را می‌توانید ویرایش کنید.</div>
    <div class="btn-row">${viewToggle}</div>
  </div>`;

  if (state.forecastView === 'chart') {
    const monthRows = months.map((k, i) => `<div class="chart-month ${m.fcNet[i] < 0 ? 'neg' : 'pos'}">
      <b>${esc(monthKeyLabel(k))}${k === cur ? ' <span class="pill ok">جاری</span>' : ''}</b>
      <span>درآمد: ${faShort(m.fcIncome[i])}</span>
      <span class="cm-cost">هزینه: ${faShort(m.fcCost[i])}</span>
      <span class="cm-net">مازاد: ${faShort(m.fcNet[i])}</span>
    </div>`).join('');
    return `${kpis}
    ${toolbar}
    <div class="card">
      <h3>مازاد ماهانه و مازاد تجمیعی</h3>
      <div class="chart">${forecastChart(m)}</div>
      <div class="legend">
        <span><i style="background:#1a8a76;opacity:.5"></i>مازاد هر ماه</span>
        <span><i style="background:#1e3a5f"></i>مازاد تجمیعی</span>
      </div>
      <div class="chart-months">${monthRows}</div>
    </div>`;
  }

  const visibleItems = (g) => f.items.map((it, idx) => ({ it, idx })).filter(({ it }) => it.group === g);
  let body = '';
  groups.forEach(([g, glabel]) => {
    const rows = visibleItems(g);
    if (!rows.length) return;
    const collapsed = !!state.collapsed[g];
    const gTotal = sum(rows.map(({ it }) => sum(it.values || [])));
    body += `<tr class="group-row"><td colspan="${n + 2}">
      <button type="button" class="group-toggle${collapsed ? ' closed' : ''}" data-action="toggle-fc-group" data-group="${g}" aria-expanded="${!collapsed}">
        <svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
        <span>${glabel}</span><span class="gcount">${faNum(rows.length)} ردیف</span>
        <span class="gsum">جمع: ${faNum(gTotal)} تومان</span>
      </button>
    </td></tr>`;
    if (collapsed) return;
    rows.forEach(({ it, idx }) => {
      body += `<tr>
        <td class="sticky-col title-cell">
          <div class="title-flex">
            ${tIn(`forecast.items.${idx}.title`, it.title)}
            <button class="btn icon ghost row-btn" type="button" data-action="del-forecast" data-id="${esc(it.id)}" title="حذف ردیف">×</button>
          </div>
        </td>
        ${months.map((key, mi) => {
          const flags = monthFlags(key);
          return `<td class="cell${flags.cur ? ' col-current' : flags.past ? ' col-past' : ''}">${nIn(`forecast.items.${idx}.values.${mi}`, (it.values && it.values[mi]) || 0)}</td>`;
        }).join('')}
        <td class="num calc stick-left">${faNum(sum(it.values || []))}</td>
      </tr>`;
    });
    const gMonth = months.map((_, mi) => sum(rows.map(({ it }) => (it.values && it.values[mi]) || 0)));
    body += `<tr class="group-sum-row">
      <td class="sticky-col">جمع ${glabel}</td>
      ${gMonth.map((v) => `<td class="num calc">${faNum(v)}</td>`).join('')}
      <td class="num calc stick-left">${faNum(gTotal)}</td>
    </tr>`;
    body += `<tr class="add-row"><td colspan="${n + 2}"><button type="button" class="add-inline" data-action="add-forecast" data-group="${g}">+ افزودن ردیف به ${glabel}</button></td></tr>`;
  });

  const headMonths = months.map((key) => {
    const flags = monthFlags(key);
    const i = months.indexOf(key);
    const risky = m.fcNet[i] < 0 || m.fcCum[i] < 0;
    const thCls = flags.cur ? 'col-current' : flags.past ? 'col-past' : '';
    return `<th class="${thCls}" style="text-align:center">
      <div class="m-head">
        <div class="m-name">${esc(monthKeyName(key))}</div>
        <div class="m-year">${faYear(Number(String(key).split('-')[0]))}</div>
        ${flags.cur ? '<span class="m-flag cur">ماه جاری</span>' : ''}
        ${risky ? '<span class="m-flag risk">کسری</span>' : ''}
      </div>
    </th>`;
  }).join('');

  const footCell = (v, warn) => `<td class="num calc${v < 0 ? ' neg' : ''}"${warn && v < 0 ? ' title="کسری نقدینگی در این ماه"' : ''}>${faNum(v)}</td>`;
  const footHtml = `
    <tr class="sum-row"><td class="sticky-col">جمع هزینه (هزینه + پس‌انداز)</td>${m.fcCost.map((v) => footCell(v)).join('')}<td class="num calc stick-left">${faNum(sumCost)}</td></tr>
    <tr class="sum-row"><td class="sticky-col">جمع درآمد</td>${m.fcIncome.map((v) => footCell(v)).join('')}<td class="num calc stick-left">${faNum(sumIncome)}</td></tr>
    <tr class="net-row"><td class="sticky-col">مابه تفاوت ماه</td>${m.fcNet.map((v) => footCell(v, true)).join('')}<td class="num calc stick-left${sumNet < 0 ? ' neg' : ' pos'}">${faNum(sumNet)}</td></tr>
    <tr class="cum-row"><td class="sticky-col">مابه تفاوت تجمیعی</td>${m.fcCum.map((v, i) => `<td class="num calc${v < 0 ? ' neg' : ''}"${v < 0 && m.fcNet[i] < 0 ? ' title="کسری تجمیعی"' : ''}>${faNum(v)}</td>`).join('')}<td class="num calc stick-left${minCum < 0 ? ' neg' : ''}">${faNum(m.fcCum[n - 1])}</td></tr>`;

  const mobIdx = Math.min(Math.max(state.fcMobileMonth || 0, 0), n - 1);
  const mobTabs = months.map((key, i) => {
    const flags = monthFlags(key);
    const risky = m.fcNet[i] < 0 || m.fcCum[i] < 0;
    return `<button type="button" class="fc-mchip${i === mobIdx ? ' active' : ''}${flags.cur ? ' cur' : ''}" data-action="fc-mobile-month" data-index="${i}">${esc(monthKeyName(key))}${risky ? ' ⚠' : ''}</button>`;
  }).join('');
  let mobBody = '';
  groups.forEach(([g, glabel]) => {
    const rows = visibleItems(g);
    if (!rows.length) return;
    const gMonth = sum(rows.map(({ it }) => (it.values && it.values[mobIdx]) || 0));
    mobBody += `<div class="ledger-sec">
      <div class="sec-head"><h4>${glabel}</h4><span class="sec-total">جمع ماه: <b>${faNum(gMonth)}</b> تومان</span></div>
      ${rows.map(({ it, idx }) => `<div class="fc-mrow">
          <div class="fc-mtitle">${tIn(`forecast.items.${idx}.title`, it.title)}</div>
          <div class="fc-mamt">${nIn(`forecast.items.${idx}.values.${mobIdx}`, (it.values && it.values[mobIdx]) || 0)}</div>
          <button class="btn icon ghost row-btn" type="button" data-action="del-forecast" data-id="${esc(it.id)}" title="حذف ردیف">×</button>
        </div>`).join('')}
      <button type="button" class="add-inline" style="margin-top:4px" data-action="add-forecast" data-group="${g}">+ افزودن ردیف به ${glabel}</button>
    </div>`;
  });
  const mobileHtml = `<div class="fc-mobile">
    <div class="fc-mtabs" role="tablist" aria-label="ماه‌های پیش‌بینی">${mobTabs}</div>
    <div class="card">
      <div class="mini-stats" style="margin-top:0;padding-top:0;border-top:none">
        <div><div class="ms-lbl">درآمد ${esc(monthKeyName(months[mobIdx]))}</div><div class="ms-val">${faShort(m.fcIncome[mobIdx])}</div></div>
        <div><div class="ms-lbl">هزینه و پس‌انداز</div><div class="ms-val">${faShort(m.fcCost[mobIdx])}</div></div>
        <div><div class="ms-lbl">مابه‌تفاوت ماه</div><div class="ms-val" style="color:${m.fcNet[mobIdx] < 0 ? 'var(--red)' : 'var(--green)'}">${faShort(m.fcNet[mobIdx])}</div></div>
        <div><div class="ms-lbl">مابه‌تفاوت تجمیعی</div><div class="ms-val" style="color:${m.fcCum[mobIdx] < 0 ? 'var(--red)' : 'var(--green)'}">${faShort(m.fcCum[mobIdx])}</div></div>
      </div>
      ${mobBody || '<div class="empty">ردیفی ثبت نشده است.</div>'}
    </div>
  </div>`;

  return `${kpis}
  ${toolbar}
  ${mobileHtml}
  <div class="table-wrap forecast-desktop" data-scroll-key="forecast">
    <table class="forecast-table">
      <thead><tr>
        <th class="sticky-col">ردیف</th>
        ${headMonths}
        <th class="stick-left num">جمع کل</th>
      </tr></thead>
      <tbody>${body || `<tr><td colspan="${n + 2}" class="empty">ردیفی ثبت نشده است.</td></tr>`}</tbody>
      <tfoot>${footHtml}</tfoot>
    </table>
  </div>`;
}

function setForecastRange(startInput, endInput) {
  const f = state.data.forecast;
  const startKey = normalizeMonthKey(startInput);
  const endKey = normalizeMonthKey(endInput);
  const newMonths = buildMonthRange(startKey, endKey);
  if (!newMonths.length) {
    toast('بازه پیش‌بینی نامعتبر است. نمونه درست: شروع 1405-09 و پایان 1406-01 (پایان باید بعد از شروع باشد).', 'bad');
    renderActive(true);
    return false;
  }
  const oldMonths = f.months.slice();
  const oldIdx = {};
  oldMonths.forEach((k, i) => { oldIdx[k] = i; });
  f.items.forEach((it) => {
    const oldValues = it.values || [];
    it.values = newMonths.map((k) => {
      const oi = oldIdx[k];
      return oi == null ? 0 : (Number(oldValues[oi]) || 0);
    });
  });
  f.months = newMonths;
  setDirty(true);
  renderActive(true);
  return true;
}

/* ---------- dues & loans ---------- */
function renderDues() {
  const d = state.data;
  const m = derive();
  const h = d.housingLoan;

  if (!state.selectedLoan || !d.loans.some((l) => l.id === state.selectedLoan)) {
    state.selectedLoan = d.loans.length ? d.loans[0].id : null;
  }
  const selIdx = d.loans.findIndex((l) => l.id === state.selectedLoan);
  const selLoan = selIdx >= 0 ? m.loans[selIdx] : null;

  const loanCards = d.loans.map((l) => {
    const lm = m.loans.find((x) => x.id === l.id) || { remainingTotal: 0, remainingCount: 0, progress: 0 };
    const active = l.id === state.selectedLoan ? ' active' : '';
    return `<button type="button" class="loan-card${active}" data-action="select-loan" data-id="${esc(l.id)}">
      <div class="lc-title">${esc(l.title || 'وام بدون عنوان')}</div>
      <div class="lc-meta">${faNum(l.paidCount)} از ${faNum(l.totalCount)} قسط${lm.nextDue ? ` · قسط بعدی ${esc(lm.nextDue.label)}` : ''}</div>
      <div class="bar" style="margin-top:7px"><span class="fill" style="width:${Math.max(2, Math.round(lm.progress * 100))}%"></span></div>
      <div class="lc-amt">قسط ${faNum(l.installment)} <span class="unit">تومان</span></div>
    </button>`;
  }).join('');

  const loanDetail = selLoan ? (() => {
    const idx = selIdx;
    const l = selLoan;
    const nd = l.nextDue;
    const nb = nd ? reminderBadge(nd.days) : null;
    return `<div class="card loan-detail">
      <div class="loan-detail-head">
        <h3>جزئیات وام: ${esc(l.title || 'وام بدون عنوان')}</h3>
        <button class="btn icon danger" type="button" data-action="del-loan" data-id="${esc(l.id)}" title="حذف این وام">حذف وام</button>
      </div>
      <div class="form-grid">
        <div class="field"><label>عنوان وام</label>${tIn(`loans.${idx}.title`, l.title)}</div>
        <div class="field"><label>مبلغ هر قسط (تومان)</label>${nIn(`loans.${idx}.installment`, l.installment)}</div>
        <div class="field"><label>تعداد کل اقساط</label>${nIn(`loans.${idx}.totalCount`, l.totalCount)}</div>
        <div class="field"><label>اقساط پرداخت‌شده</label>${nIn(`loans.${idx}.paidCount`, l.paidCount)}</div>
        <div class="field"><label>روز سررسید (روز ماه)</label>${tIn(`loans.${idx}.dueDay`, l.dueDay, { ph: 'مثلاً 11' })}</div>
        <div class="field"><label>روش پرداخت</label>${tIn(`loans.${idx}.method`, l.method, { ph: 'لینک پرداخت، کسر از حقوق…' })}</div>
        <div class="field"><label>سررسید اولین قسط</label>${tIn(`loans.${idx}.firstDue`, l.firstDue, { date: true, ph: '1405/07/11' })}</div>
        <div class="field"><label>یادداشت</label>${tIn(`loans.${idx}.note`, l.note, { ph: 'توضیح کوتاه' })}</div>
      </div>
      <div class="loan-stats">
        <div><div class="ls-lbl">باقی‌مانده اقساط</div><div class="ls-val">${faNum(l.remainingCount)} قسط</div></div>
        <div><div class="ls-lbl">جمع باقی‌مانده</div><div class="ls-val">${faNum(l.remainingTotal)} <span class="unit">تومان</span></div></div>
        <div><div class="ls-lbl">پرداخت‌شده تا حالا</div><div class="ls-val">${faNum(l.paidTotal)} <span class="unit">تومان</span></div></div>
        <div><div class="ls-lbl">قسط بعدی</div><div class="ls-val">${nd ? `${esc(nd.label)} <span class="pill ${nb.lvl}">${nb.text}</span>` : 'روز سررسید ثبت نشده'}</div></div>
      </div>
      <div class="bar" style="margin-top:12px"><span class="fill ok" style="width:${Math.max(2, Math.round(l.progress * 100))}%"></span></div>
      <div class="hint">${faNum(l.paidCount)} از ${faNum(l.totalCount)} قسط پرداخت شده (${l.progress > 0 || l.totalCount > 0 ? faPct(l.progress) : '—'}). با انتخاب هر وام در بالای صفحه، اطلاعات آن را ببینید و تغییر دهید.</div>
    </div>`;
  })() : '<div class="card empty">وامی ثبت نشده است. با دکمه «افزودن وام» شروع کنید.</div>';

  const hFields = [
    ['totalLoan', 'مبلغ کل تسهیلات'], ['remainingTotal', 'مبلغ باقیمانده'], ['installment', 'مبلغ قسط'], ['totalCount', 'تعداد کل اقساط'],
    ['paidCount', 'اقساط پرداخت‌شده'], ['settleBalance', 'مانده تسویه'], ['overdue', 'مانده معوقه'], ['penalty', 'مانده جریمه'],
    ['shortfall', 'کسری از قسط'], ['fee', 'مانده کارمزد'], ['firstDue', 'سررسید اولین قسط', 'text'], ['nextDue', 'سررسید قسط بعدی', 'text'],
  ];
  const hForm = hFields.map(([key, label, kind]) => `<div class="field">
      <label>${label}</label>
      ${kind === 'text' ? tIn(`housingLoan.${key}`, h[key], { date: true, ph: '1405/05/11' }) : nIn(`housingLoan.${key}`, h[key])}
    </div>`).join('');

  const dm = d.dues.months;
  const dmn = dm.length;
  const dueGroups = [];
  d.dues.items.forEach((it) => { if (!dueGroups.includes(it.group)) dueGroups.push(it.group); });
  let dueBody = '';
  dueGroups.forEach((g) => {
    dueBody += `<tr class="group-row"><td class="sticky-col" colspan="${dmn + 2}">${esc(g)}</td></tr>`;
    d.dues.items.forEach((it, idx) => {
      if (it.group !== g) return;
      dueBody += `<tr>
        <td class="sticky-col title-cell">
          <div class="title-flex">
            ${tIn(`dues.items.${idx}.title`, it.title)}
            <button class="btn icon danger" type="button" data-action="del-due" data-id="${esc(it.id)}" title="حذف ردیف">×</button>
          </div>
        </td>
        ${dm.map((_, mi) => `<td>${nIn(`dues.items.${idx}.values.${mi}`, (it.values && it.values[mi]) || 0)}</td>`).join('')}
        <td class="num calc">${faNum(sum(it.values || []))}</td>
      </tr>`;
    });
  });
  const dueColTotals = dm.map((_, mi) => sum(d.dues.items.map((it) => (it.values && it.values[mi]) || 0)));

  return `
  <div class="section-title" style="margin-top:0">وام‌ها</div>
  <div class="page-head">
    <div class="hint">هر وام را انتخاب کنید تا اطلاعات آن را ببینید و تغییر دهید. قسط‌ها به <b>تومان</b>.</div>
    <button class="btn small" type="button" data-action="add-loan">+ افزودن وام</button>
  </div>
  ${d.loans.length ? `<div class="loan-list">${loanCards}</div>` : ''}
  ${loanDetail}

  <div class="section-title">یادآور اقساط <span class="st-sub">بر اساس تاریخ امروز (${jalaliFullToday()})</span></div>
  <div class="card">${remindersHtml(m)}</div>

  <div class="section-title">کارت وام مسکن (آخرین وضعیت بانک)</div>
  <div class="card">
    <div class="form-grid">${hForm}</div>
    <div class="bar" style="margin-top:14px"><span class="fill ok" style="width:${Math.max(2, Math.round(m.housingPct * 100))}%"></span></div>
    <div class="hint">
      ${faNum(h.paidCount)} از ${faNum(h.totalCount)} قسط پرداخت شده (${faPct(m.housingPct)}) ·
      ${faNum(m.housingRemainingCount)} قسط باقی‌مانده ·
      قسط بعدی: <b>${esc(h.nextDue || '—')}</b> (${esc(jalaliDateLabel(h.nextDue))})
    </div>
  </div>

  <div class="section-title">قسط‌ها و تعهدات ماهانه سال</div>
  <div class="page-head">
    <div class="hint">مبالغ به <b>تومان</b>. هر خانه را می‌توانید ویرایش کنید.</div>
    <button class="btn small" type="button" data-action="add-due">+ افزودن ردیف</button>
  </div>
  <div class="table-wrap" data-scroll-key="dues">
    <table>
      <thead><tr>
        <th class="sticky-col">ردیف</th>
        ${dm.map((x) => `<th style="text-align:center">${esc(x)}</th>`).join('')}
        <th style="text-align:left">جمع</th>
      </tr></thead>
      <tbody>${dueBody}</tbody>
      <tfoot><tr class="sum-row">
        <td class="sticky-col">جمع هر ماه</td>
        ${dueColTotals.map((v) => `<td class="num calc">${faNum(v)}</td>`).join('')}
        <td class="num calc">${faNum(sum(dueColTotals))}</td>
      </tr></tfoot>
    </table>
  </div>`;
}

/* ---------- goals, debts, decisions ---------- */
function renderGoals() {
  const d = state.data;
  const m = derive();
  const avgNet = m.fcMonths.length ? sum(m.fcNet) / m.fcMonths.length : m.bsNet;

  const goalCards = d.goals.map((g, idx) => {
    const target = Number(g.target) || 0;
    const saved = Number(g.saved) || 0;
    const p = target > 0 ? saved / target : 0;
    const lvl = p >= 1 ? 'ok' : p > 0 ? 'warn' : 'bad';
    const remain = Math.max(target - saved, 0);
    const est = target > saved && avgNet > 0 ? Math.ceil((target - saved) / avgNet) : null;
    const estKey = est ? addMonthKey(keyFromJ(m.today.jy, m.today.jm), est) : '';
    const badge = target > 0 && p >= 1 ? '<span class="pill ok">کامل شد</span>'
      : target > 0 && p > 0 ? `<span class="pill warn">${faPct(p)}</span>`
        : '<span class="pill soft">شروع نشده</span>';
    return `<div class="goal-card">
      <div class="gc-head">
        <div class="gc-title">${tIn(`goals.${idx}.title`, g.title)}</div>
        <button class="btn icon ghost hover-btn" type="button" data-action="del-goal" data-id="${esc(g.id)}" title="حذف هدف">×</button>
      </div>
      <div class="gc-amounts">
        <label class="fld"><span>مبلغ هدف (تومان)</span>${nIn(`goals.${idx}.target`, g.target)}</label>
        <label class="fld"><span>پس‌اندازشده (تومان)</span>${nIn(`goals.${idx}.saved`, g.saved)}</label>
      </div>
      <div class="gc-pct"><span>${badge}</span><b>${target > 0 ? faPct(p) : '—'}</b></div>
      <div class="bar thick"><span class="fill ${lvl}" style="width:${target > 0 ? Math.max(2, Math.min(100, Math.round(p * 100))) : 2}%"></span></div>
      <div class="gc-foot">
        <span>باقی‌مانده: <b>${faNum(remain)}</b> تومان</span>
        <span>${target > 0 && saved >= target ? 'هدف کامل شد' : est ? `تخمین تکمیل: <b>${monthKeyLabel(estKey)}</b> (${faNum(est)} ماه)` : 'تخمین تکمیل: —'}</span>
      </div>
    </div>`;
  }).join('');
  const addGoalTile = '<button class="add-tile" type="button" data-action="add-goal" style="min-height:150px">+ هدف جدید</button>';

  const debtRows = d.debts.map((x, idx) => `<div class="debt-row">
      <div class="debt-name">${tIn(`debts.${idx}.person`, x.person, { ph: 'نام فرد' })}</div>
      <div class="debt-amt">${nIn(`debts.${idx}.amount`, x.amount)}</div>
      <button class="btn icon ghost row-btn" type="button" data-action="del-debt" data-id="${esc(x.id)}" title="حذف بدهی">×</button>
    </div>`).join('');

  const decisionCards = d.decisions.map((x, idx) => ({ x, idx }))
    .sort((a, b) => (a.x.priority == null || a.x.priority === '' ? 9 : Number(a.x.priority)) - (b.x.priority == null || b.x.priority === '' ? 9 : Number(b.x.priority)))
    .map(({ x, idx }) => {
      const a = afford(x.amount, m, x.targetMonth);
      const amount = Number(x.amount) || 0;
      const base = a.base || 0;
      const scale = Math.max(base, amount, 1);
      const budgetW = Math.max(2, Math.round((base / scale) * 100));
      const needW = Math.max(2, Math.round((amount / scale) * 100));
      const pval = x.priority == null ? '' : String(x.priority);
      const pri = PRIORITIES.find(([v]) => String(v) === pval);
      const st = DECISION_STATUS.find(([v]) => v === (x.status || 'idea'));
      const guide = a.lvl === 'bad'
        ? 'خرید از توان برنامه بیشتر است. تاریخ خرید را عقب بیندازید یا روش خرید قسطی را بررسی کنید.'
        : a.lvl === 'warn'
          ? 'خرید به سقف توان ماه نزدیک است. کمی پس‌انداز بیشتر یا تاریخ دیرتر بهتر است.'
          : 'خرید با مازاد پیش‌بینی هم‌خوان است.';
      return `<article class="decision-card ${a.lvl === 'ok' ? '' : a.lvl}">
        <div class="dec-main">
          <div class="dec-head"><h4>${esc(x.title || 'بدون عنوان')}</h4></div>
          <div class="dec-tags">
            <span class="pill soft">${esc(x.category || 'سایر')}</span>
            ${pri && pri[0] ? `<span class="pill info">${pri[1]}</span>` : '<span class="pill soft">بدون اولویت</span>'}
            <span class="pill info">${st ? st[1] : 'ایده'}</span>
          </div>
          <div class="dec-sum">
            <div><span>مبلغ کل</span><b>${faNum(amount)} <small>تومان</small></b></div>
            <div><span>ماه هدف</span><b>${x.targetMonth ? esc(monthKeyLabel(x.targetMonth)) : '—'}</b></div>
          </div>
          ${x.note ? `<div class="sim-note">${esc(x.note)}</div>` : ''}
        </div>
        <div class="dec-sim">
          <div class="sim-head"><span class="sim-lbl">اثر بر نقدینگی</span><span class="pill ${a.lvl}">${a.label}</span></div>
          <div class="sim-bars">
            <div class="sim-bar"><span class="sb-lbl">مازاد ماه</span><span class="sb-track"><span class="sb-fill" style="width:${budgetW}%"></span></span></div>
            <div class="sim-bar need ${a.lvl}"><span class="sb-lbl">مبلغ خرید</span><span class="sb-track"><span class="sb-fill" style="width:${needW}%"></span></span></div>
          </div>
          <div class="sim-note">${esc(a.detail)}</div>
          <div class="sim-note">${guide}</div>
          <div class="dec-actions">
            <button class="btn small" type="button" data-action="edit-decision" data-id="${esc(x.id)}">ویرایش</button>
            <button class="btn small" type="button" data-action="decision-to-forecast" data-id="${esc(x.id)}" title="افزودن این خرید به‌عنوان هزینه در پیش‌بینی">افزودن به پیش‌بینی</button>
            <button class="btn icon ghost hover-btn" type="button" data-action="del-decision" data-id="${esc(x.id)}" title="حذف تصمیم">×</button>
          </div>
        </div>
      </article>`;
    }).join('');

  const editDec = state.decisionEdit ? d.decisions.find((x) => x.id === state.decisionEdit) : null;
  const editIdx = editDec ? d.decisions.indexOf(editDec) : -1;
  const decModal = editIdx >= 0 ? `<div class="modal-backdrop" data-backdrop="close-modal">
    <div class="modal" role="dialog" aria-modal="true" aria-label="ویرایش تصمیم خرید">
      <div class="modal-head"><h3>ویرایش تصمیم خرید</h3><button class="btn icon ghost" type="button" data-action="close-modal" title="بستن">×</button></div>
      <div class="modal-body">
        <label class="fld"><span>عنوان تصمیم / خرید</span>${tIn(`decisions.${editIdx}.title`, editDec.title)}</label>
        <div class="form-grid two-col">
          <label class="fld"><span>مبلغ کل (تومان)</span>${nIn(`decisions.${editIdx}.amount`, editDec.amount)}</label>
          <label class="fld"><span>ماه هدف</span>${tIn(`decisions.${editIdx}.targetMonth`, editDec.targetMonth, { date: true, ph: '1405-11' })}</label>
          <label class="fld"><span>دسته</span>${selIn(`decisions.${editIdx}.category`, editDec.category || 'سایر', DECISION_CATEGORIES, 'text')}</label>
          <label class="fld"><span>اولویت</span>${selIn(`decisions.${editIdx}.priority`, editDec.priority == null ? '' : String(editDec.priority), PRIORITIES, 'priority')}</label>
          <label class="fld"><span>وضعیت</span>${selIn(`decisions.${editIdx}.status`, editDec.status || 'idea', DECISION_STATUS, 'text')}</label>
          <label class="fld"><span>یادداشت</span>${tIn(`decisions.${editIdx}.note`, editDec.note, { ph: 'توضیح کوتاه' })}</label>
        </div>
      </div>
      <div class="modal-foot"><button class="btn primary" type="button" data-action="close-modal">تمام</button></div>
    </div>
  </div>` : '';

  return `
  <div class="section-title" style="margin-top:0">اهداف پس‌انداز <span class="st-sub">درصد تحقق خودکار است</span></div>
  <div class="goal-grid">${goalCards}${addGoalTile}</div>

  <div class="section-title">بدهی به افراد <span class="st-sub">مبالغ به تومان</span></div>
  <div class="debt-list">${debtRows || '<div class="card empty">بدهی ثبت نشده است.</div>'}</div>
  <div class="page-head" style="margin-top:10px;max-width:720px">
    <div class="hint">جمع بدهی‌ها: <b>${faNum(m.debtTotal)}</b> تومان</div>
    <button class="btn small" type="button" data-action="add-debt">+ افزودن بدهی</button>
  </div>

  <div class="section-title">تصمیم‌ها و خریدهای پیش رو</div>
  <div class="page-head">
    <div class="hint">هر تصمیم با مازاد پیش‌بینی ماه هدف سنجیده می‌شود. با «افزودن به پیش‌بینی»، خرید به‌عنوان هزینه همان ماه ثبت می‌شود.</div>
    <button class="btn small" type="button" data-action="add-decision">+ تصمیم جدید</button>
  </div>
  <div class="decision-grid">${decisionCards || '<div class="card empty" style="grid-column:1/-1">تصمیمی ثبت نشده است.</div>'}</div>
  ${decModal}`;
}

/* ---------- assets, holdings, balance sheet ---------- */
function donutChart(parts, total, centerLabel) {
  const R = 42, C = 2 * Math.PI * R;
  let off = 0;
  const circles = parts.map((p, i) => {
    const frac = total > 0 ? p[1] / total : 0;
    const len = Math.max(frac * C - 2, 0.5);
    const el = `<circle cx="60" cy="60" r="${R}" fill="none" stroke="${DONUT_COLORS[i % DONUT_COLORS.length]}" stroke-width="16" stroke-dasharray="${len.toFixed(1)} ${(C - len).toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 60 60)"/>`;
    off += frac * C;
    return el;
  }).join('');
  return `<svg class="donut" viewBox="0 0 120 120" role="img" aria-label="ترکیب سبد دارایی">
    <circle cx="60" cy="60" r="${R}" fill="none" stroke="#e9eef3" stroke-width="16"/>
    ${circles}
    <text x="60" y="58" text-anchor="middle" style="font-size:10.5px;font-weight:700;fill:#0f172a">${esc(centerLabel || '')}</text>
    <text x="60" y="72" text-anchor="middle" style="font-size:9px;fill:#64748b">تومان</text>
  </svg>`;
}

function renderAssets() {
  const d = state.data;
  const m = derive();
  const bs = d.balanceSheet;

  /* live quotes card */
  const syms = [];
  d.holdings.forEach((h) => {
    const s = String(h.symbol || '').trim();
    if (s && !h.sellDate && !syms.includes(s)) syms.push(s);
  });
  const quoteChips = syms.map((s) => {
    const q = state.quotes[s];
    if (q) {
      return `<div class="quote-chip">
        <div class="qc-title">${esc(q.title)} <span dir="ltr">(${esc(s)})</span></div>
        <div class="qc-price">${faNum(q.priceToman)} <span class="unit">تومان</span></div>
        <div class="qc-time">${q.priceDate ? `تاریخ tgju: ${esc(q.priceDate)} · ` : ''}${q.cached ? 'از حافظه موقت · ' : ''}${esc(timeFa(q.fetchedAt))}</div>
      </div>`;
    }
    if (state.quoteErrors[s]) {
      return `<div class="quote-chip err"><b dir="ltr">${esc(s)}</b>: ${esc(state.quoteErrors[s])}</div>`;
    }
    return `<div class="quote-chip"><div class="qc-title" dir="ltr">${esc(s)}</div><div class="qc-time">${state.priceBusy ? 'در حال دریافت از tgju…' : 'در انتظار دریافت'}</div></div>`;
  }).join('');

  const liveCard = `<div class="card live-card">
    <div class="live-head">
      <div>
        <h3>قیمت‌های روز از tgju.org</h3>
        <div class="hint">قیمت‌ها به صورت خودکار از tgju.org خوانده و از ریال به تومان تبدیل می‌شوند. ارزش روز هر دارایی = مقدار × قیمت واحد روز. برای هر دارایی نماد tgju را وارد کنید؛ اگر نماد خالی باشد، ارزش دستی حساب می‌شود.</div>
      </div>
      <button class="btn small" type="button" data-action="refresh-prices"${state.priceBusy ? ' disabled' : ''}>${state.priceBusy ? 'در حال دریافت…' : 'به‌روزرسانی قیمت‌ها'}</button>
    </div>
    ${quoteChips ? `<div class="quote-chips">${quoteChips}</div>` : '<div class="hint">هنوز نماد tgju برای دارایی‌های باز ثبت نشده است.</div>'}
    <div class="hint">نمادهای پرکاربرد: <span dir="ltr">${TGJU_HINTS}</span>${state.priceAt ? ` · آخرین بررسی: ${esc(timeFa(state.priceAt))}` : ''}</div>
    <div class="hint">دارایی‌های فروخته‌شده (با تاریخ فروش) قیمت روز نمی‌گیرند.</div>
  </div>`;

  const openHoldings = m.holdings.filter((h) => !h.sellDate && (Number(h.cur) || 0) > 0);
  const openBuy = sum(openHoldings.map((h) => Number(h.buyAmount) || 0));
  const unrealized = sum(openHoldings.map((h) => h.diff || 0));
  const allocation = {};
  openHoldings.forEach((h) => {
    const k = h.type || 'سایر';
    allocation[k] = (allocation[k] || 0) + (Number(h.cur) || 0);
  });
  const allocParts = Object.entries(allocation).sort((a, b) => b[1] - a[1]);
  const allocTotal = sum(allocParts.map((p) => p[1]));
  const allocLegend = allocParts.map(([k, v], i) => `<span><i style="background:${DONUT_COLORS[i % DONUT_COLORS.length]}"></i>${esc(k)}<b>${faPct(allocTotal > 0 ? v / allocTotal : 0)}</b></span>`).join('')
    || '<span>دارایی باز با ارزش روز ثبت نشده است.</span>';
  const overview = `<section class="grid kpis overview-row">
    <div class="card tone-green">
      <div class="kpi-top"><h2>ارزش روز سبد باز</h2><span class="badge soft">${faNum(openHoldings.length)} دارایی</span></div>
      <div class="big sm">${faNum(m.openValue)}<span class="unit">تومان</span></div>
      <div class="hint">ارزش روز سرمایه‌گذاری‌های باز</div>
    </div>
    <div class="card ${unrealized < 0 ? 'tone-red' : 'tone-green'}">
      <div class="kpi-top"><h2>سود / زیان تحقق‌نیافته</h2><span class="pill ${unrealized < 0 ? 'bad' : unrealized > 0 ? 'ok' : 'soft'}">${openBuy > 0 ? faPct(unrealized / openBuy, 1) : '—'}</span></div>
      <div class="big sm ${unrealized < 0 ? 'neg' : unrealized > 0 ? 'pos' : ''}">${faNum(unrealized)}<span class="unit">تومان</span></div>
      <div class="hint">مبلغ خرید سبد باز: <b>${faNum(openBuy)}</b> تومان</div>
    </div>
    <div class="card ${m.realizedNet < 0 ? 'tone-red' : 'tone-navy'}">
      <div class="kpi-top"><h2>سود تحقق‌یافته</h2><span class="badge soft">فروخته‌شده</span></div>
      <div class="big sm ${m.realizedNet < 0 ? 'neg' : m.realizedNet > 0 ? 'pos' : ''}">${faNum(m.realizedNet)}<span class="unit">تومان</span></div>
      <div class="hint">خالص سود / زیان معاملات بسته‌شده</div>
    </div>
    <div class="card donut-card">
      ${donutChart(allocParts, allocTotal, faShort(allocTotal))}
      <div class="donut-legend">
        <div class="kpi-top" style="margin-bottom:0"><h2>ترکیب سبد</h2></div>
        ${allocLegend}
      </div>
    </div>
  </section>`;

  const holdingRows = d.holdings.map((h, idx) => {
    const hm = m.holdings[idx] || {};
    const buy = Number(h.buyAmount) || 0;
    const cur = Number(hm.cur) || 0;
    const diff = hm.diff || 0;
    const ret = hm.ret;
    const months = hm.months;
    const mret = hm.mret;
    const sym = String(h.symbol || '').trim();
    const quote = state.quotes[sym];
    const qErr = sym ? state.quoteErrors[sym] : '';
    const livePriceCell = h.sellDate ? '—' : quote
      ? `<span title="${esc(quote.title)}">${faNum(quote.priceToman)}</span>`
      : qErr ? `<span class="pill bad" title="${esc(qErr)}">خطا</span>` : '—';
    return `<tr>
      <td>${selIn(`holdings.${idx}.type`, h.type || 'سهام', HOLDING_TYPES, 'text')}</td>
      <td>${tIn(`holdings.${idx}.name`, h.name)}</td>
      <td>${tIn(`holdings.${idx}.symbol`, h.symbol, { date: true, ph: 'geram18', cls: 'symbol-in' })}</td>
      <td>${nIn(`holdings.${idx}.qty`, h.qty)}</td>
      <td>${tIn(`holdings.${idx}.buyDate`, h.buyDate, { date: true, ph: '2024-02-15' })}</td>
      <td>${nIn(`holdings.${idx}.buyAmount`, h.buyAmount)}</td>
      <td class="num calc">${livePriceCell}</td>
      <td>${nIn(`holdings.${idx}.currentValue`, h.currentValue)}</td>
      <td>${tIn(`holdings.${idx}.sellDate`, h.sellDate, { date: true, ph: 'YYYY-MM-DD' })}</td>
      <td class="num calc ${diff < 0 ? 'neg' : diff > 0 ? 'pos' : ''}">${cur > 0 ? faNum(diff) : '—'}</td>
      <td class="num calc ${ret !== null && ret < 0 ? 'neg' : ret !== null && ret > 0 ? 'pos' : ''}">${ret !== null ? faPct(ret, 1) : '—'}</td>
      <td class="num calc">${mret !== null ? faPct(mret, 1) : '—'}</td>
      <td>${liqIn(`holdings.${idx}.liquidity`, h.liquidity)}</td>
      <td class="cell-actions"><button class="btn icon ghost row-btn" type="button" data-action="del-holding" data-id="${esc(h.id)}" title="حذف">×</button></td>
    </tr>`;
  }).join('');

  const assetRows = bs.assets.map((a, idx) => `<tr>
      <td>${tIn(`balanceSheet.assets.${idx}.name`, a.name)}</td>
      <td>${selIn(`balanceSheet.assets.${idx}.type`, a.type || 'other', ASSET_TYPES, 'text')}</td>
      <td>${nIn(`balanceSheet.assets.${idx}.value`, a.value)}</td>
      <td class="cell-actions"><button class="btn icon ghost row-btn" type="button" data-action="del-asset" data-id="${esc(a.id)}" title="حذف دارایی">×</button></td>
    </tr>`).join('');

  const bsdRows = bs.dues.map((x, idx) => {
    const cnt = Number(x.count) || 0;
    const inst = Number(x.installment) || 0;
    return `<tr>
      <td>${tIn(`balanceSheet.dues.${idx}.title`, x.title)}</td>
      <td>${nIn(`balanceSheet.dues.${idx}.count`, x.count)}</td>
      <td>${nIn(`balanceSheet.dues.${idx}.installment`, x.installment)}</td>
      <td class="num calc">${cnt > 0 ? faNum(cnt * inst) : '—'}</td>
      <td class="cell-actions"><button class="btn icon ghost row-btn" type="button" data-action="del-bsdue" data-id="${esc(x.id)}" title="حذف">×</button></td>
    </tr>`;
  }).join('');

  const bsiRows = bs.incomes.map((x, idx) => `<tr>
      <td>${tIn(`balanceSheet.incomes.${idx}.source`, x.source)}</td>
      <td>${nIn(`balanceSheet.incomes.${idx}.amount`, x.amount)}</td>
      <td class="cell-actions"><button class="btn icon ghost row-btn" type="button" data-action="del-bsincome" data-id="${esc(x.id)}" title="حذف">×</button></td>
    </tr>`).join('');

  return `
  ${overview}
  <div class="section-title" style="margin-top:20px">سبد سرمایه‌گذاری</div>
  ${liveCard}
  <div class="page-head">
    <div class="hint">مبالغ به <b>تومان</b>. با ثبت نماد tgju و مقدار، ارزش روز خودکار از قیمت روز حساب می‌شود.</div>
    <button class="btn small" type="button" data-action="add-holding">+ افزودن سرمایه‌گذاری</button>
  </div>
  <div class="table-wrap" data-scroll-key="holdings">
    <table>
      <thead>
        <tr>
          <th colspan="6" class="grp">دارایی</th>
          <th colspan="5" class="grp">بازدهی</th>
          <th class="grp">نقدشوندگی</th>
          <th class="grp">فروش</th>
          <th rowspan="2" style="background:transparent;border-bottom:none"></th>
        </tr>
        <tr>
          <th>نوع</th><th>نام</th><th>نماد tgju</th><th>مقدار</th><th>تاریخ خرید</th><th>مبلغ خرید (تومان)</th>
          <th class="num">قیمت روز واحد</th><th>ارزش روز / فروش (تومان)</th>
          <th class="num">سود / زیان</th><th class="num">بازده</th><th class="num">بازده ماهانه</th>
          <th>نقدشوندگی</th>
          <th>تاریخ فروش</th>
        </tr>
      </thead>
      <tbody>${holdingRows || '<tr><td colspan="14" class="empty">سرمایه‌گذاری ثبت نشده است.</td></tr>'}</tbody>
    </table>
  </div>
  <div class="hint">خالص سود/زیان معاملات بسته‌شده: <b>${faNum(m.realizedNet)}</b> تومان · ارزش روز سرمایه‌گذاری‌های باز (با قیمت روز): <b>${faNum(m.openValue)}</b> تومان</div>

  <div class="section-title">ترازنامه خانواده — دارایی‌ها</div>
  <div class="page-head">
    <div class="hint">مبالغ به <b>تومان</b>.</div>
    <button class="btn small" type="button" data-action="add-asset">+ افزودن دارایی</button>
  </div>
  <div class="table-wrap" data-scroll-key="assets">
    <table>
      <thead><tr><th>دارایی</th><th>نوع</th><th>ارزش (تومان)</th><th></th></tr></thead>
      <tbody>${assetRows || '<tr><td colspan="4" class="empty">دارایی ثبت نشده است.</td></tr>'}</tbody>
      <tfoot><tr class="sum-row"><td colspan="2">جمع ارزش دارایی‌ها</td><td class="num calc">${faNum(m.bsAssets)}</td><td></td></tr></tfoot>
    </table>
  </div>

  <div class="section-title">ترازنامه خانواده — جریان نقد ماهانه</div>
  <div class="balance-cards">
    <div class="card">
      <div class="card-head">
        <h3>هزینه‌های جاری ماهانه</h3>
        <button class="btn small" type="button" data-action="add-bsdue">+ افزودن قسط</button>
      </div>
      <div class="hint" style="margin:0 0 10px">مبنای «نسبت جریان نقدی».</div>
      <div class="table-wrap" data-scroll-key="bsdues">
        <table>
          <thead><tr><th>عنوان</th><th>تعداد</th><th>مبلغ قسط (تومان)</th><th class="num">جمع</th><th></th></tr></thead>
          <tbody>${bsdRows || '<tr><td colspan="5" class="empty">قسطی ثبت نشده است.</td></tr>'}</tbody>
          <tfoot><tr class="sum-row"><td colspan="2">جمع قسط ماهانه</td><td class="num calc">${faNum(m.bsDues)}</td><td></td><td></td></tr></tfoot>
        </table>
      </div>
      <div class="mini-stats" style="margin-top:auto;padding-top:12px">
        <div>
          <div class="ms-lbl">نسبت جریان نقدی</div>
          <div class="ms-val">${faNum(m.bsRatio, 2)}×</div>
        </div>
        <div>
          <div class="ms-lbl">خالص جریان نقدی ماهانه</div>
          <div class="ms-val">${faNum(m.bsNet)} <span class="unit">تومان</span></div>
        </div>
      </div>
    </div>
    <div class="card">
      <div class="card-head">
        <h3>درآمدهای ماهانه (ترازنامه)</h3>
        <button class="btn small" type="button" data-action="add-bsincome">+ افزودن درآمد</button>
      </div>
      <div class="hint" style="margin:0 0 10px">منبع درآمد ماهانه.</div>
      <div class="table-wrap" data-scroll-key="bsinc">
        <table>
          <thead><tr><th>منبع</th><th>مبلغ (تومان)</th><th></th></tr></thead>
          <tbody>${bsiRows || '<tr><td colspan="3" class="empty">درآمدی ثبت نشده است.</td></tr>'}</tbody>
          <tfoot><tr class="sum-row"><td colspan="2">جمع درآمد ماهانه</td><td class="num calc">${faNum(m.bsIncome)}</td></tr></tfoot>
        </table>
      </div>
      <div class="mini-stats" style="margin-top:auto;padding-top:12px">
        <div>
          <div class="ms-lbl">خالص جریان نقدی ماهانه</div>
          <div class="ms-val">${faNum(m.bsNet)} <span class="unit">تومان</span></div>
        </div>
        <div>
          <div class="ms-lbl">نسبت درآمد به اقساط</div>
          <div class="ms-val">${faNum(m.bsRatio, 2)}×</div>
        </div>
      </div>
    </div>
  </div>`;
}

/* ---------- rules & spending cards ---------- */
function renderRules() {
  const d = state.data;
  const m = derive();
  const cards = d.behavior.cards;
  const rules = d.behavior.rules;

  const cardHtml = cards.map((c, idx) => {
    const cm = m.behaviorCards[idx] || { spent: 0, limit: Number(c.limit) || 0, pct: 0, keyLabel: '' };
    const over = cm.limit > 0 && cm.spent > cm.limit;
    const wPct = cm.warn || 0.7;
    const lvl = over || (cm.limit > 0 && cm.pct >= 0.9) ? 'bad' : cm.limit > 0 && cm.pct >= wPct ? 'warn' : 'ok';
    const remain = cm.limit - cm.spent;
    const pctW = cm.limit > 0 ? Math.max(2, Math.min(100, Math.round(cm.pct * 100))) : 2;
    const icon = CARD_ICONS[c.ledgerKey] || CARD_ICONS.default;
    const status = cm.limit <= 0 ? '<span class="pill soft">سقف تعیین نشده</span>'
      : over ? '<span class="pill bad">سقف رد شد</span>'
        : cm.pct >= 0.9 ? '<span class="pill bad">سقف نزدیک است</span>'
          : cm.pct >= wPct ? `<span class="pill warn">هشدار ${faNum(cm.warnPct)}٪</span>`
            : '<span class="pill ok">در سقف</span>';
    return `<article class="spend-card lvl-${lvl}">
      <div class="sc-head">
        <span class="sc-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icon}</svg></span>
        <div class="sc-title">${tIn(`behavior.cards.${idx}.title`, c.title)}</div>
        <button class="btn icon ghost hover-btn" type="button" data-action="del-card" data-id="${esc(c.id)}" title="حذف کارت">×</button>
      </div>
      <div class="sc-meta"><span>${status}</span><span>مصرف ${esc(m.spendMonthLabel)}</span></div>
      <div class="sc-figures"><b>${faNum(cm.spent)}</b><span>از ${faNum(cm.limit)} تومان</span></div>
      <div class="sc-bar-row">
        <div class="bar thick"><span class="fill ${lvl}" style="width:${pctW}%"></span></div>
        <span class="sc-pct">${cm.limit > 0 ? faPct(cm.pct) : '—'}</span>
      </div>
      <div class="sc-meta">
        <span>${cm.limit > 0 ? (remain >= 0 ? `مانده سقف: <b>${faNum(remain)}</b>` : `بیش از سقف: <b>${faNum(-remain)}</b>`) : 'سقف تعیین نشده'}</span>
        <span>${esc(cm.keyLabel)} · <button class="link-btn" type="button" data-action="card-report" data-id="${esc(c.id)}">گزارش ماهانه</button></span>
      </div>
      <div class="sc-fields">
        <label class="wide"><span>بخش هزینه (ثبت مالی)</span>${selIn(`behavior.cards.${idx}.ledgerKey`, c.ledgerKey, EXPENSE_KEY_OPTIONS, 'text')}</label>
        <label><span>سقف ماهانه (تومان)</span>${nIn(`behavior.cards.${idx}.limit`, c.limit)}</label>
        <label><span>درصد هشدار (٪)</span>${nIn(`behavior.cards.${idx}.warnPct`, cm.warnPct)}</label>
      </div>
    </article>`;
  }).join('') + '<button class="add-tile" type="button" data-action="add-card">+ کارت جدید</button>';

  const ruleHtml = rules.map((r, idx) => `<div class="rule-row${r.active ? '' : ' off'}">
      <span class="rule-num">${faNum(idx + 1)}</span>
      <div class="rule-text">${tIn(`behavior.rules.${idx}.text`, r.text)}</div>
      <button class="btn icon ghost row-btn" type="button" data-action="del-rule" data-id="${esc(r.id)}" title="حذف قانون">×</button>
      <label class="switch" title="${r.active ? 'فعال' : 'غیرفعال'}">
        <input type="checkbox" data-path="behavior.rules.${idx}.active" data-kind="bool"${r.active ? ' checked' : ''}>
        <span></span>
      </label>
    </div>`).join('');

  const totalLimit = sum(cards.map((c) => Number(c.limit) || 0));
  const totalSpent = sum(m.behaviorCards.map((c) => c.spent));
  const overCount = m.behaviorCards.filter((c) => c.limit > 0 && c.spent > c.limit).length;
  const nearCount = m.behaviorCards.filter((c) => c.limit > 0 && c.spent <= c.limit && c.pct >= c.warn).length;
  const warnCount = overCount + nearCount;
  const activeCount = rules.filter((r) => r.active).length;
  const spentPct = totalLimit > 0 ? totalSpent / totalLimit : 0;

  const repCard = state.reportCard ? cards.find((c) => c.id === state.reportCard) : null;
  let reportModal = '';
  if (repCard) {
    const rcLimit = Number(repCard.limit) || 0;
    const rcLabel = (EXPENSE_KEY_OPTIONS.find((k) => k[0] === repCard.ledgerKey) || [null, repCard.ledgerKey || '—'])[1];
    const rcWarn = Number(repCard.warnPct) > 0 ? Number(repCard.warnPct) / 100 : 0.7;
    const rcRows = d.ledger.slice()
      .sort((a, b) => parseMonthKey(b.month) - parseMonthKey(a.month))
      .map((row) => {
        const spent = Number((row.values || {})[repCard.ledgerKey]) || 0;
        const pct = rcLimit > 0 ? spent / rcLimit : 0;
        const lvl = rcLimit > 0 && spent > rcLimit ? 'bad' : pct >= 0.9 ? 'bad' : pct >= rcWarn ? 'warn' : 'ok';
        return `<tr><td>${esc(monthKeyLabel(row.month))}</td><td class="num calc">${faNum(spent)}</td><td class="num calc">${rcLimit > 0 ? faNum(rcLimit) : '—'}</td><td class="num calc">${rcLimit > 0 ? faPct(pct) : '—'}</td><td><span class="pill ${lvl}">${rcLimit <= 0 ? 'بدون سقف' : spent > rcLimit ? 'رد شد' : pct >= 0.9 ? 'نزدیک سقف' : pct >= rcWarn ? 'هشدار' : 'امن'}</span></td></tr>`;
      }).join('');
    reportModal = `<div class="modal-backdrop" data-backdrop="close-modal">
      <div class="modal" role="dialog" aria-modal="true" aria-label="گزارش ماهانه کارت هزینه">
        <div class="modal-head"><h3>گزارش ماهانه «${esc(repCard.title)}»</h3><button class="btn icon ghost" type="button" data-action="close-modal" title="بستن">×</button></div>
        <div class="modal-body">
          <div class="hint" style="margin:0">بخش هزینه: <b>${esc(rcLabel)}</b> · سقف ماهانه: <b>${faNum(rcLimit)}</b> تومان · آستانه هشدار: <b>${faNum(Math.round(rcWarn * 100))}٪</b></div>
          <div class="table-wrap"><table>
            <thead><tr><th>ماه</th><th class="num">مصرف</th><th class="num">سقف</th><th class="num">درصد</th><th>وضعیت</th></tr></thead>
            <tbody>${rcRows || '<tr><td colspan="5" class="empty">ماهی در ثبت مالی نیست.</td></tr>'}</tbody>
          </table></div>
        </div>
        <div class="modal-foot"><button class="btn primary" type="button" data-action="close-modal">بستن</button></div>
      </div>
    </div>`;
  }

  return `
  <div class="grid three" style="margin-bottom:4px">
    <div class="card tone-navy">
      <div class="kpi-top"><h2>مجموع سقف هزینه‌ها</h2><span class="badge soft">${faNum(cards.length)} کارت</span></div>
      <div class="big sm">${faNum(totalLimit)}<span class="unit">تومان</span></div>
      <div class="hint">سقف ماهانه همه کارت‌ها</div>
    </div>
    <div class="card ${spentPct >= 1 ? 'tone-red' : spentPct >= 0.7 ? 'tone-amber' : 'tone-green'}">
      <div class="kpi-top"><h2>مصرف ماه ${esc(m.spendMonthLabel)}</h2><span class="pill ${spentPct >= 1 ? 'bad' : spentPct >= 0.7 ? 'warn' : 'ok'}">${faPct(spentPct)} از سقف کل</span></div>
      <div class="big sm">${faNum(totalSpent)}<span class="unit">تومان</span></div>
      <div class="bar"><span class="fill ${spentPct >= 1 ? 'bad' : spentPct >= 0.7 ? 'warn' : 'ok'}" style="width:${Math.max(2, Math.min(100, Math.round(spentPct * 100)))}%"></span></div>
    </div>
    <div class="card ${overCount ? 'tone-red' : warnCount ? 'tone-amber' : 'tone-green'}">
      <div class="kpi-top"><h2>کارت‌های در هشدار</h2><span class="pill ${overCount ? 'bad' : warnCount ? 'warn' : 'ok'}">${overCount ? 'بیش از سقف' : warnCount ? 'نزدیک سقف' : 'همه امن'}</span></div>
      <div class="big sm">${faNum(warnCount)}<span class="unit">از ${faNum(cards.length)} کارت</span></div>
      <div class="hint">${faNum(overCount)} بیش از سقف · ${faNum(nearCount)} نزدیک سقف · ${faNum(activeCount)} از ${faNum(rules.length)} قانون فعال</div>
    </div>
  </div>

  <div class="section-title">کارت‌های هزینه <span class="st-sub">مصرف از آخرین ماه دارای هزینه: ${esc(m.spendMonthLabel)}</span></div>
  <div class="spend-grid">${cardHtml}</div>

  <div class="section-title">قوانین رفتار مالی <span class="st-sub">کلید هر قانون آن را فعال یا غیرفعال می‌کند</span></div>
  <div class="rule-list">${ruleHtml || '<div class="card empty">قانونی ثبت نشده است.</div>'}</div>
  <div class="page-head" style="margin-top:10px;max-width:820px">
    <div class="hint">قانون‌ها یادآوری‌اند؛ برنامه خودکار جلوی خرج را نمی‌گیرد. حذف قانون با تایید انجام می‌شود.</div>
    <button class="btn small" type="button" data-action="add-rule">+ افزودن قانون</button>
  </div>
  ${reportModal}`;
}

/* ---------- income history ---------- */
function renderIncome() {
  const d = state.data;
  const m = derive();
  const monthOptions = MONTHS.map((name, i) => [i + 1, name]);
  const keyOf = (r) => Number(r.year) * 12 + (Number(r.month) || 0);
  const order = d.income.map((r, idx) => ({ r, idx }))
    .sort((a, b) => keyOf(b.r) - keyOf(a.r));
  const asc = state.data.income.map((r) => ({ r, idx: 0 })).sort((a, b) => keyOf(a.r) - keyOf(b.r));
  const prev = asc.length > 1 ? asc[asc.length - 2].r : null;
  const prevTotal = prev ? (Number(prev.mona) || 0) + (Number(prev.ehsan) || 0) : 0;
  const delta = prevTotal > 0 ? (m.latestTotal - prevTotal) / prevTotal : null;
  const deltaTxt = delta === null ? '—' : `${delta >= 0 ? '+' : '−'}${faPct(Math.abs(delta), 1)}`;
  const t = jToday();

  const rows = order.map(({ r, idx }) => {
    const total = (Number(r.mona) || 0) + (Number(r.ehsan) || 0);
    const pov = Number(r.povertyLine) || 0;
    const isCur = Number(r.year) === t.jy && Number(r.month) === t.jm;
    return `<tr class="${isCur ? 'row-current' : ''}">
      <td>${selIn(`income.${idx}.month`, r.month, monthOptions, 'int')}</td>
      <td>${nIn(`income.${idx}.year`, r.year)}</td>
      <td>${nIn(`income.${idx}.povertyLine`, r.povertyLine)}</td>
      <td>${nIn(`income.${idx}.mona`, r.mona)}</td>
      <td>${nIn(`income.${idx}.ehsan`, r.ehsan)}</td>
      <td class="num calc">${faNum(total)}</td>
      <td class="num calc">${pov > 0 ? `${faNum(total / pov, 1)}×` : '—'}</td>
      <td class="cell-actions"><button class="btn icon ghost row-btn" type="button" data-action="del-income" data-id="${esc(r.id)}" title="حذف ماه">×</button></td>
    </tr>`;
  }).join('');

  const latestLbl = m.latest.year ? `${MONTHS[(Number(m.latest.month) || 1) - 1]} ${faYear(m.latest.year)}` : '—';
  const firstLbl = order.length ? `${MONTHS[(Number(order[order.length - 1].r.month) || 1) - 1]} ${faYear(order[order.length - 1].r.year)}` : '—';
  const monaShare = m.latestTotal > 0 ? (Number(m.latest.mona) || 0) / m.latestTotal : 0;
  const ehsanShare = m.latestTotal > 0 ? (Number(m.latest.ehsan) || 0) / m.latestTotal : 0;
  const povLvl = m.povertyRatio >= 1.5 ? 'ok' : m.povertyRatio >= 1 ? 'warn' : 'bad';

  return `
  <section class="grid kpis">
    <div class="card tone-green">
      <div class="kpi-top"><h2>درآمد آخرین ماه</h2><span class="badge soft">${latestLbl}</span></div>
      <div class="big">${faNum(m.latestTotal)}<span class="unit">تومان</span></div>
      <div class="hint">تغییر نسبت به ماه قبل: <b>${deltaTxt}</b> · میانگین ۳ ماه: <b>${faNum(m.avg3Income)}</b></div>
    </div>
    <div class="card tone-navy">
      <div class="kpi-top"><h2>سهم هر نفر از درآمد</h2><span class="pill info">${faPct(m.dep, 1)} منا</span></div>
      <div class="big">${faNum(m.latest.mona || 0)}<span class="unit">منا</span></div>
      <div class="bar" style="margin-top:6px"><span class="fill ok" style="width:${Math.max(2, Math.round(monaShare * 100))}%"></span></div>
      <div class="hint">احسان ${faNum(m.latest.ehsan || 0)} تومان (${faPct(ehsanShare, 1)})</div>
    </div>
    <div class="card ${povLvl === 'ok' ? 'tone-green' : povLvl === 'warn' ? 'tone-amber' : 'tone-red'}">
      <div class="kpi-top"><h2>درآمد به خط فقر</h2><span class="pill ${povLvl}">${m.povertyRatio >= 1 ? 'بالای خط فقر' : 'زیر خط فقر'}</span></div>
      <div class="big">${faNum(m.povertyRatio, 1)}<span class="unit">×</span></div>
      <div class="hint">خط فقر ${latestLbl}: <b>${faNum(m.latest.povertyLine || 0)}</b> تومان</div>
    </div>
    <div class="card tone-navy">
      <div class="kpi-top"><h2>تعداد ماه‌های ثبت‌شده</h2></div>
      <div class="big">${faNum(d.income.length)}<span class="unit">ماه</span></div>
      <div class="hint">از ${esc(firstLbl)} تا ${esc(latestLbl)}</div>
    </div>
  </section>

  <div class="section-title">درآمد و خط فقر (۲۴ ماه آخر)</div>
  <div class="card">
    <div class="chart">${incomeChart()}</div>
    <div class="legend">
      <span><i style="background:#0f766e"></i>درآمد کل (منا + احسان)</span>
      <span><i style="background:#c9842a"></i>خط فقر</span>
    </div>
  </div>

  <div class="section-title">تاریخچه ماهانه درآمد <span class="st-sub">مبالغ به تومان</span></div>
  <div class="page-head">
    <div class="hint">ماه، سال، خط فقر و درآمد هر نفر قابل ویرایش است. مقدار خالی یعنی صفر.</div>
    <button class="btn small" type="button" data-action="add-income">+ افزودن ماه</button>
  </div>
  <div class="table-wrap scroll-y" data-scroll-key="income">
    <table>
      <thead><tr>
        <th>ماه</th><th>سال</th><th>خط فقر (تومان)</th><th>درآمد منا (تومان)</th><th>درآمد احسان (تومان)</th>
        <th class="num">جمع</th><th class="num">درآمد ÷ خط فقر</th><th></th>
      </tr></thead>
      <tbody>${rows || '<tr><td colspan="8" class="empty">رکوردی ثبت نشده است.</td></tr>'}</tbody>
    </table>
  </div>`;
}

/* ---------- navigation / rendering shell ---------- */
const RENDERERS = {
  dashboard: renderDashboard,
  ledger: renderLedger,
  forecast: renderForecast,
  dues: renderDues,
  goals: renderGoals,
  assets: renderAssets,
  rules: renderRules,
  income: renderIncome,
};

function renderNav() {
  navEl.innerHTML = TABS.map((t) => `<button type="button" class="nav-btn${t.id === state.tab ? ' active' : ''}" data-tab="${t.id}">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${t.icon}</svg>
    <span>${t.label}</span>
  </button>`).join('');
  mobileNavEl.innerHTML = TABS.map((t) => `<button type="button" class="mnav-btn${t.id === state.tab ? ' active' : ''}" data-tab="${t.id}">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${t.icon}</svg>
    <span>${t.short}</span>
  </button>`).join('');
}

function renderTopbarRange() {
  if (!topbarRangeEl) return;
  if (state.tab !== 'forecast' || !state.data) { topbarRangeEl.innerHTML = ''; return; }
  const months = (state.data.forecast && state.data.forecast.months) || [];
  topbarRangeEl.innerHTML = `
    <label class="tr-field"><span>شروع از ماه</span>
      <input class="in" data-range="start" dir="ltr" autocomplete="off" placeholder="1405-09" value="${esc(months[0] || '')}"></label>
    <label class="tr-field"><span>پایان تا ماه</span>
      <input class="in" data-range="end" dir="ltr" autocomplete="off" placeholder="1406-01" value="${esc(months[months.length - 1] || '')}"></label>
    <button class="btn small" type="button" data-action="forecast-range-auto">از امروز تا پایان فروردین سال بعد</button>`;
}

function renderActive(preserveScroll = false) {
  if (!state.data) return;
  const scrolls = {};
  if (preserveScroll) {
    view.querySelectorAll('[data-scroll-key]').forEach((el) => {
      scrolls[el.dataset.scrollKey] = [el.scrollLeft, el.scrollTop];
    });
  }
  const tab = TABS.find((t) => t.id === state.tab) || TABS[0];
  titleEl.textContent = tab.title;
  if (infoEl) {
    infoEl.title = tab.sub;
    infoEl.setAttribute('aria-label', tab.sub);
  }
  view.innerHTML = (RENDERERS[state.tab] || renderDashboard)();
  if (preserveScroll) {
    view.querySelectorAll('[data-scroll-key]').forEach((el) => {
      const s = scrolls[el.dataset.scrollKey];
      if (s) { el.scrollLeft = s[0]; el.scrollTop = s[1]; }
    });
  }
  renderTopbarRange();
}

/* ---------- editing state ---------- */
function setDirty(v) {
  state.dirty = !!v;
  updateSaveUI();
}

function updateSaveUI() {
  if (state.saving) {
    saveBtn.disabled = true;
    saveBtn.textContent = 'در حال ذخیره…';
    saveStateEl.className = 'save-state saving';
    saveStateEl.textContent = 'در حال ذخیره…';
    return;
  }
  saveBtn.disabled = !state.dirty;
  saveBtn.textContent = 'ذخیره تغییرات';
  const updatedAt = state.data && state.data.meta && state.data.meta.updatedAt;
  if (state.dirty) {
    saveStateEl.className = 'save-state dirty';
    saveStateEl.textContent = 'تغییرات ذخیره نشده';
  } else if (state.static) {
    saveStateEl.className = 'save-state clean';
    saveStateEl.textContent = updatedAt ? `ذخیره در این مرورگر: ${timeFa(updatedAt)}` : 'آماده — ذخیره در این مرورگر';
  } else if (updatedAt) {
    saveStateEl.className = 'save-state clean';
    saveStateEl.textContent = `آخرین ذخیره: ${timeFa(updatedAt)}`;
  } else {
    saveStateEl.className = 'save-state clean';
    saveStateEl.textContent = 'همه تغییرات ذخیره شده';
  }
}

function timeFa(iso) {
  const dt = new Date(iso);
  if (isNaN(dt)) return '';
  try {
    return dt.toLocaleString('fa-IR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return dt.toLocaleTimeString();
  }
}

function applyInput(el) {
  const path = el.dataset.path;
  if (!path) return;
  const kind = el.dataset.kind || 'text';
  let v;
  if (kind === 'int') v = parseNum(el.value);
  else if (kind === 'priority') v = el.value === '' ? null : parseInt(el.value, 10);
  else if (kind === 'bool') v = !!el.checked;
  else v = el.value;
  setByPath(state.data, path, v);
}

function sortLedger() {
  state.data.ledger.sort((a, b) => parseMonthKey(b.month) - parseMonthKey(a.month));
}
function sortIncome() {
  state.data.income.sort((a, b) => (Number(b.year) * 12 + Number(b.month)) - (Number(a.year) * 12 + Number(a.month)));
}

function toast(msg, level) {
  toastEl.textContent = msg;
  toastEl.className = `toast show ${level || ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.className = 'toast'; }, 3200);
}

/* ---------- tgju live prices ---------- */
function applyQuotesToData() {
  if (!state.quotes) return;
  (state.data.holdings || []).forEach((h) => {
    const sym = String(h.symbol || '').trim();
    if (!sym || h.sellDate) return;
    const q = state.quotes[sym];
    const qty = Number(h.qty) || 0;
    if (!q || qty <= 0) return;
    h.currentValue = Math.round(qty * q.priceToman);
    h.priceAt = q.fetchedAt;
    h.priceTitle = q.title;
  });
}

function writeLocal() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
    return true;
  } catch (e) {
    toast('ذخیره در مرورگر ناموفق بود: ' + (e && e.message ? e.message : 'حافظه مرورگر پر است'), 'bad');
    return false;
  }
}

async function persistQuiet() {
  if (state.static) {
    state.data.meta = Object.assign({}, state.data.meta, { updatedAt: new Date().toISOString() });
    writeLocal();
    return;
  }
  try {
    const res = await fetch('/api/data', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state.data),
    });
    const out = await res.json().catch(() => ({}));
    if (res.ok) {
      state.data.meta = Object.assign({}, state.data.meta, { updatedAt: out.updatedAt || state.data.meta.updatedAt });
    }
  } catch (e) { /* silent: prices stay in memory */ }
}

async function getQuote(symbol) {
  if (!state.static) {
    const res = await fetch('/api/tgju?symbol=' + encodeURIComponent(symbol), { cache: 'no-store' });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error || ('خطای ' + res.status));
    return out;
  }
  try {
    const url = 'https://api.tgju.org/v1/market/indicator/summary-table-data/' + encodeURIComponent(symbol) + '?lang=fa';
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('نماد در tgju پیدا نشد (' + res.status + ').');
    const out = await res.json();
    const row = Array.isArray(out.data) && out.data[0];
    if (!row) throw new Error('نماد در tgju پیدا نشد.');
    const priceRial = Number(String(row[3] == null ? '' : row[3]).replace(/[^0-9]/g, ''));
    if (!(priceRial > 0)) throw new Error('قیمت tgju نامعتبر است.');
    return {
      symbol, title: TGJU_TITLES[symbol] || symbol,
      priceRial, priceToman: Math.round(priceRial / 10),
      priceDate: row[7] || '', source: 'tgju.org', fetchedAt: new Date().toISOString(),
    };
  } catch (err) {
    const fb = state.pricesFile && state.pricesFile[symbol];
    if (fb) return Object.assign({}, fb, { cached: true });
    throw err;
  }
}

async function refreshPrices(manual) {
  const symbols = [];
  (state.data.holdings || []).forEach((h) => {
    const s = String(h.symbol || '').trim();
    if (s && !h.sellDate && !symbols.includes(s)) symbols.push(s);
  });
  state.quoteErrors = {};
  if (!symbols.length) {
    state.quotes = {};
    state.priceBusy = false;
    if (manual) toast('برای دارایی‌های باز، نماد tgju ثبت نشده است.', 'bad');
    if (state.tab === 'assets' || state.tab === 'dashboard') renderActive(true);
    return;
  }
  state.priceBusy = true;
  if (manual || state.tab === 'assets') renderActive(true);
  await Promise.all(symbols.map(async (s) => {
    try {
      state.quotes[s] = await getQuote(s);
    } catch (err) {
      state.quoteErrors[s] = err && err.message ? err.message : 'خطای دریافت';
    }
  }));
  state.priceBusy = false;
  state.priceAt = new Date().toISOString();
  applyQuotesToData();
  if (!state.dirty && !state.saving) {
    await persistQuiet();
    updateSaveUI();
  }
  if (manual) {
    const failed = Object.keys(state.quoteErrors).length;
    toast(failed ? 'برخی قیمت‌ها دریافت نشد.' : 'قیمت‌های روز از tgju به‌روز شد.', failed ? 'bad' : 'ok');
  }
  renderActive(true);
}

/* ---------- actions ---------- */
function removeById(list, id) {
  const i = list.findIndex((x) => x.id === id);
  if (i >= 0) list.splice(i, 1);
}

function handleAction(action, data) {
  const d = state.data;
  switch (action) {
    case 'toggle-ledger':
      state.openLedger[data.id] = !state.openLedger[data.id];
      renderActive(true);
      return;
    case 'fc-mobile-month':
      state.fcMobileMonth = Number(data.index) || 0;
      renderActive(true);
      return;
    case 'edit-decision':
      state.decisionEdit = data.id;
      renderActive(true);
      return;
    case 'close-modal':
      state.decisionEdit = null;
      state.reportCard = null;
      renderActive(true);
      return;
    case 'card-report':
      state.reportCard = data.id;
      renderActive(true);
      return;
    case 'toggle-fc-group':
      state.collapsed[data.group] = !state.collapsed[data.group];
      renderActive(true);
      return;
    case 'forecast-view':
      state.forecastView = data.view === 'chart' ? 'chart' : 'table';
      renderActive(true);
      return;
    case 'add-ledger': {
      const keys = LEDGER_KEYS;
      const maxKey = d.ledger.reduce((mx, r) => Math.max(mx, parseMonthKey(r.month)), 0);
      const key = maxKey ? nextMonthKeyFrom(maxKey) : 1403 * 12 + 1;
      const values = {};
      keys.forEach((k) => { values[k] = 0; });
      const newId = uid('led');
      d.ledger.unshift({ id: newId, month: keyToStr(key), values });
      state.openLedger[newId] = true;
      state.flashLedger = newId;
      sortLedger();
      break;
    }
    case 'del-ledger': {
      const row = d.ledger.find((r) => r.id === data.id);
      const lbl = row ? monthLabelFromKey(row.month) : 'این ماه';
      if (!confirm(`ماه «${lbl}» و همه مقادیر آن حذف شود؟`)) return;
      removeById(d.ledger, data.id);
      delete state.openLedger[data.id];
      break;
    }
    case 'add-forecast': {
      const group = data.group || 'expense';
      state.collapsed[group] = false;
      d.forecast.items.push({
        id: uid('fc'), title: 'ردیف جدید', group,
        values: d.forecast.months.map(() => 0),
      });
      break;
    }
    case 'del-forecast':
      if (!confirm('این ردیف و همه مقادیر آن حذف شود؟')) return;
      removeById(d.forecast.items, data.id);
      break;
    case 'forecast-range-auto': {
      const nm = defaultForecastMonths();
      if (!nm.length) break;
      setForecastRange(nm[0], nm[nm.length - 1]);
      return;
    }
    case 'add-due':
      d.dues.items.push({
        id: uid('due'), title: 'ردیف جدید', group: 'هزینه‌های جاری',
        values: d.dues.months.map(() => 0),
      });
      break;
    case 'del-due':
      if (!confirm('این ردیف و همه مقادیر آن حذف شود؟')) return;
      removeById(d.dues.items, data.id);
      break;
    case 'add-loan': {
      const id = uid('loan');
      d.loans.push({ id, title: 'وام جدید', installment: 0, totalCount: 0, paidCount: 0, dueDay: '', method: '', firstDue: '', note: '' });
      state.selectedLoan = id;
      break;
    }
    case 'select-loan':
      state.selectedLoan = data.id;
      renderActive(true);
      return;
    case 'del-loan':
      if (!confirm('این وام حذف شود؟')) return;
      removeById(d.loans, data.id);
      if (state.selectedLoan === data.id) state.selectedLoan = d.loans.length ? d.loans[0].id : null;
      break;
    case 'add-goal':
      d.goals.push({ id: uid('goal'), title: 'هدف جدید', target: 0, saved: 0 });
      break;
    case 'del-goal':
      if (!confirm('این هدف حذف شود؟')) return;
      removeById(d.goals, data.id);
      break;
    case 'add-debt':
      d.debts.push({ id: uid('debt'), person: '', amount: 0 });
      break;
    case 'del-debt':
      if (!confirm('این بدهی حذف شود؟')) return;
      removeById(d.debts, data.id);
      break;
    case 'add-decision': {
      const id = uid('dec');
      d.decisions.push({ id, title: 'تصمیم جدید', amount: 0, priority: null, status: 'idea', category: 'سایر', targetMonth: '', note: '' });
      state.decisionEdit = id;
      break;
    }
    case 'del-decision':
      if (!confirm('این تصمیم حذف شود؟')) return;
      removeById(d.decisions, data.id);
      if (state.decisionEdit === data.id) state.decisionEdit = null;
      break;
    case 'decision-to-forecast': {
      const dec = d.decisions.find((x) => x.id === data.id);
      if (!dec) return;
      const amount = Number(dec.amount) || 0;
      if (amount <= 0) { toast('اول مبلغ تصمیم را وارد کنید.', 'bad'); return; }
      const months = d.forecast.months;
      if (!months.length) { toast('اول بازه پیش‌بینی را تنظیم کنید.', 'bad'); return; }
      let key = normalizeMonthKey(dec.targetMonth);
      let mi = months.indexOf(key);
      if (mi < 0) mi = 0;
      d.forecast.items.push({
        id: uid('fc'), title: 'خرید: ' + (dec.title || 'تصمیم'), group: 'expense',
        values: months.map((_, i) => (i === mi ? amount : 0)),
      });
      toast(`«${dec.title}» به هزینه‌های ${monthKeyLabel(months[mi])} در پیش‌بینی اضافه شد.`, 'ok');
      break;
    }
    case 'add-asset':
      d.balanceSheet.assets.push({ id: uid('asset'), name: 'دارایی جدید', type: 'other', value: 0 });
      break;
    case 'del-asset':
      if (!confirm('این دارایی حذف شود؟')) return;
      removeById(d.balanceSheet.assets, data.id);
      break;
    case 'add-bsdue':
      d.balanceSheet.dues.push({ id: uid('bsdue'), title: 'قسط جدید', count: 0, installment: 0 });
      break;
    case 'del-bsdue':
      if (!confirm('این ردیف حذف شود؟')) return;
      removeById(d.balanceSheet.dues, data.id);
      break;
    case 'add-bsincome':
      d.balanceSheet.incomes.push({ id: uid('bsinc'), source: '', amount: 0 });
      break;
    case 'del-bsincome':
      if (!confirm('این ردیف حذف شود؟')) return;
      removeById(d.balanceSheet.incomes, data.id);
      break;
    case 'add-holding':
      d.holdings.push({ id: uid('hold'), type: 'سهام', name: '', qty: 0, buyDate: '', buyAmount: 0, currentValue: 0, sellDate: '', symbol: '', priceAt: null, priceTitle: '', liquidity: 'mid' });
      break;
    case 'del-holding':
      if (!confirm('این ردیف سرمایه‌گذاری حذف شود؟')) return;
      removeById(d.holdings, data.id);
      break;
    case 'refresh-prices':
      refreshPrices(true);
      return;
    case 'export-data':
      exportData();
      return;
    case 'import-data':
      if (importFileEl) { importFileEl.value = ''; importFileEl.click(); }
      return;
    case 'add-card':
      d.behavior.cards.push({ id: uid('card'), title: 'کارت جدید', ledgerKey: 'other', limit: 0, warnPct: 70 });
      break;
    case 'del-card':
      if (!confirm('این کارت حذف شود؟')) return;
      removeById(d.behavior.cards, data.id);
      break;
    case 'add-rule':
      d.behavior.rules.push({ id: uid('rule'), text: 'قانون جدید', active: true });
      break;
    case 'del-rule':
      if (!confirm('این قانون حذف شود؟')) return;
      removeById(d.behavior.rules, data.id);
      break;
    case 'add-income': {
      const maxKey = d.income.reduce((mx, r) => Math.max(mx, Number(r.year) * 12 + (Number(r.month) || 0)), 0);
      const key = maxKey ? nextMonthKeyFrom(maxKey) : 1405 * 12 + 1;
      const p = keyParts(key);
      const latest = [...d.income].sort((a, b) => (Number(b.year) * 12 + Number(b.month)) - (Number(a.year) * 12 + Number(a.month)))[0];
      d.income.unshift({
        id: uid('inc'), year: p.year, month: p.month,
        povertyLine: latest ? Number(latest.povertyLine) || 0 : 0, mona: 0, ehsan: 0,
      });
      sortIncome();
      break;
    }
    case 'del-income':
      if (!confirm('این ماه از تاریخچه درآمد حذف شود؟')) return;
      removeById(d.income, data.id);
      break;
    default:
      return;
  }
  setDirty(true);
  renderActive(true);
}

/* ---------- backup / restore ---------- */
function exportData() {
  try {
    const blob = new Blob([JSON.stringify(state.data, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `family-finance-backup-${todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('فایل پشتیبان دانلود شد.', 'ok');
  } catch (err) {
    toast('دانلود پشتیبان ناموفق بود.', 'bad');
  }
}

async function importDataFile(file) {
  try {
    const text = await file.text();
    let obj;
    try {
      obj = JSON.parse(text);
    } catch (e) {
      throw new Error('فایل JSON خوانده نشد.');
    }
    if (!obj || typeof obj !== 'object') throw new Error('فایل نامعتبر است.');
    const missing = REQUIRED_KEYS.filter((k) => !(k in obj));
    if (missing.length) throw new Error('بخش‌های لازم در فایل نیست: ' + missing.join(', '));
    if (!confirm('داده‌های فعلی با داده‌های این فایل جایگزین شود؟')) return;
    state.data = normalizeData(obj);
    state.data.meta = Object.assign({}, state.data.meta, { version: 2, baseUnit: 'toman' });
    state.dirty = true;
    await save();
    state.dirty = false;
    updateSaveUI();
    renderActive();
    refreshPrices(false);
    toast('داده‌ها از فایل بازیابی شد.', 'ok');
  } catch (err) {
    toast('بازیابی نشد: ' + (err && err.message ? err.message : 'فایل نامعتبر'), 'bad');
  }
}

/* ---------- save ---------- */
async function save() {
  if (state.saving || !state.dirty) return;
  state.saving = true;
  applyQuotesToData();
  updateSaveUI();
  if (state.static) {
    state.data.meta = Object.assign({}, state.data.meta, { updatedAt: new Date().toISOString() });
    const ok = writeLocal();
    state.saving = false;
    if (ok) {
      state.dirty = false;
      updateSaveUI();
      toast('تغییرات در این مرورگر ذخیره شد.', 'ok');
    } else {
      updateSaveUI();
    }
    return;
  }
  try {
    const res = await fetch('/api/data', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state.data),
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error || 'خطای سرور');
    state.data.meta = Object.assign({}, state.data.meta, { updatedAt: out.updatedAt || new Date().toISOString() });
    state.saving = false;
    state.dirty = false;
    updateSaveUI();
    toast('تغییرات ذخیره شد.', 'ok');
  } catch (err) {
    state.saving = false;
    updateSaveUI();
    toast('ذخیره نشد: ' + (err && err.message ? err.message : 'خطای نامشخص'), 'bad');
  }
}

/* ---------- events & init ---------- */
function bindEvents() {
  const onNavClick = (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    if (state.tab === b.dataset.tab) return;
    state.tab = b.dataset.tab;
    state.decisionEdit = null;
    state.reportCard = null;
    renderNav();
    renderActive();
    window.scrollTo({ top: 0 });
  };
  navEl.addEventListener('click', onNavClick);
  mobileNavEl.addEventListener('click', onNavClick);

  view.addEventListener('input', (e) => {
    const el = e.target.closest('[data-path]');
    if (!el) return;
    applyInput(el);
    setDirty(true);
  });

  const onRange = (rangeEl) => {
    if (!rangeEl) return;
    const f = state.data.forecast;
    const start = rangeEl.dataset.range === 'start' ? rangeEl.value : (f.months[0] || '');
    const end = rangeEl.dataset.range === 'end' ? rangeEl.value : (f.months[f.months.length - 1] || '');
    setForecastRange(start, end);
  };
  if (topbarRangeEl) {
    topbarRangeEl.addEventListener('change', (e) => onRange(e.target.closest('[data-range]')));
    topbarRangeEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-action]');
      if (b) handleAction(b.dataset.action, b.dataset);
    });
  }

  view.addEventListener('change', async (e) => {
    const rangeEl = e.target.closest('[data-range]');
    if (rangeEl) {
      onRange(rangeEl);
      return;
    }
    const el = e.target.closest('[data-path]');
    if (!el) return;
    applyInput(el);
    const p = el.dataset.path;
    if (/^ledger\.\d+\.month$/.test(p)) sortLedger();
    if (/^income\.\d+\.(year|month)$/.test(p)) sortIncome();
    setDirty(true);
    if (/^holdings\.\d+\.symbol$/.test(p)) {
      const sym = String(el.value || '').trim();
      if (sym) { await refreshPrices(false); return; }
      renderActive(true);
      return;
    }
    renderActive(true);
  });

  view.addEventListener('click', (e) => {
    const bd = e.target.closest('[data-backdrop]');
    if (bd && e.target === bd) {
      handleAction(bd.dataset.backdrop, bd.dataset);
      return;
    }
    const b = e.target.closest('[data-action]');
    if (!b) return;
    handleAction(b.dataset.action, b.dataset);
  });

  importFileEl = document.getElementById('import-file');
  if (importFileEl) {
    importFileEl.addEventListener('change', async () => {
      const file = importFileEl.files && importFileEl.files[0];
      if (file) await importDataFile(file);
      importFileEl.value = '';
    });
  }

  saveBtn.addEventListener('click', save);

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 's') {
      e.preventDefault();
      if (state.dirty && !state.saving) save();
    }
    if (e.key === 'Escape' && (state.decisionEdit || state.reportCard)) {
      state.decisionEdit = null;
      state.reportCard = null;
      renderActive(true);
    }
  });

  window.addEventListener('beforeunload', (e) => {
    if (state.dirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
}

async function loadInitialData() {
  try {
    const res = await fetch('/api/data', { cache: 'no-store' });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('json')) {
      return { staticMode: false, data: await res.json() };
    }
  } catch (e) { /* no local server: use static browser mode */ }
  state.static = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { staticMode: true, data: JSON.parse(raw) };
  } catch (e) { /* ignore broken local storage */ }
  const seedRes = await fetch('seed.json', { cache: 'no-store' });
  if (!seedRes.ok) throw new Error('فایل seed.json پیدا نشد.');
  return { staticMode: true, data: await seedRes.json() };
}

async function loadPriceFallback() {
  if (!state.static) return;
  try {
    const res = await fetch('prices.json', { cache: 'no-store' });
    if (res.ok) state.pricesFile = await res.json();
  } catch (e) { /* optional fallback */ }
}

async function init() {
  view = document.getElementById('view');
  saveBtn = document.getElementById('save-btn');
  saveStateEl = document.getElementById('save-state');
  toastEl = document.getElementById('toast');
  navEl = document.getElementById('nav');
  mobileNavEl = document.getElementById('mobile-nav');
  titleEl = document.getElementById('page-title');
  infoEl = document.getElementById('page-info');
  topbarRangeEl = document.getElementById('topbar-range');
  const todayChip = document.getElementById('today-chip');
  const sideDate = document.getElementById('side-date');
  const todayTxt = `امروز: ${jalaliFullToday()}`;
  if (todayChip) todayChip.textContent = todayTxt;
  if (sideDate) sideDate.textContent = todayTxt;

  bindEvents();
  renderNav();

  try {
    const loaded = await loadInitialData();
    state.static = loaded.staticMode;
    state.data = normalizeData(loaded.data);
    if (!state.data.meta) state.data.meta = {};
    renderActive();
    updateSaveUI();
    await loadPriceFallback();
    refreshPrices(false);
  } catch (err) {
    view.innerHTML = `<div class="card"><h3>بارگذاری داده‌ها ناموفق بود</h3>
      <div class="hint">فایل seed.json در دسترس نیست. صفحه را دوباره باز کنید یا از نسخه محلی استفاده کنید: <span dir="ltr">node server.js</span> در پوشه <span dir="ltr">app</span>.</div>
      <div class="hint">${esc(err && err.message ? err.message : '')}</div></div>`;
    saveBtn.disabled = true;
  }
}

init();
