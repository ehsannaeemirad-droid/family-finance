# Personal / Family Money Management — Design

Based on `Family Financial Management.xlsx` (13 sheets, Persian, RTL).
This document has two parts: what the file contains, and the design of a small system that replaces it.

> **Confirmed decisions (v1):** platform = **web app** (local, Persian, RTL) · base unit = **toman** (all money stored as whole toman) · "million" in the workbook = **1,000,000 toman** · the **Ghaffari index is skipped for now** (the dashboard shows a placeholder until the formula is defined).

---

## 1. Study of the workbook

### 1.1 Sheet map

| Sheet (fa) | Meaning | Role | State |
|---|---|---|---|
| پیش فرض ها | Assumptions / open questions | Notes and list of dashboard questions | visible |
| پیشبینی جریان نقدی | Cash-flow forecast | 10-month plan (Khordad→Esfand): costs, income, monthly and cumulative surplus | visible |
| ثبت مالی | Finance ledger | Monthly actuals, 17 rows (1402-08 → 1403-12) × 18 categories, running balances | visible, Excel Table5 |
| داشبورد مالی | Finance dashboard | Only 9 question labels, no values or layout yet | visible |
| ثبت پرداخت ها | Commitments / payments | Year grid (Farvardin→Esfand) of fixed dues + upcoming costs + debts + goals + priority list | visible, Excel Table4 |
| وام و اقساط | Loans & installments | 7 active obligations: installment, count, paid, remaining, due day, links | visible |
| وام مسکن | Housing loan | Loan status snapshots from the bank portal (before/after payments) | visible |
| سرمایه گذاری ها | Investments | Buy/sell history with return % and monthly return; current holdings | visible |
| ثبت بدهی و پرداخت ها | Debt & payment log | History 1398–1401, "paid" marks | hidden |
| بازار ها | Markets | Notes on asset classes (bank, real estate, FX, gold, crypto, bourse) | hidden |
| ازدواج | Wedding | One-time wedding budget and gifts | hidden |
| ترازنامه خانواده | Family balance sheet | Assets, monthly dues, monthly income, cash-flow ratio | visible |
| شرایط بازار | Market conditions | 5 labels only (dollar/gold/bourse watch, portfolio review) | visible |
| درامد من | My income | 108 months (1397-01 → 1405-12): poverty line, income of Mona, Ehsan, joint | visible, chart |

### 1.2 What the family is tracking

- **Two earners:** منا (Mona) and احسان (Ehsan). Mona's income is the larger and more stable one.
- **Income vs poverty line:** monthly household income from 6.9 to 130 (million) against a poverty line that grew from 3 to 50. Latest: income 110, line 50.
- **Cash-flow plan:** forecast for 10 months. Base: cost 25.1 → 62.9, income 31.8 → 132, cumulative surplus 6.7 → 293.2.
- **Ledger actuals:** income and spending per month across 25 categories: اقساط وام, منزل, ماشین, شخصی منا, شخصی احسان, تفریحات, سایر, کمک و امور خیریه, درامد منا, درامد احسان, سایر درامد, قرض گرفتن/پرداخت قرض, برداشت/تامین سرمایه.
- **Balance sheet:** assets ≈ 3,287,300,000 toman (house, gold 79 g, car, equity shares). Monthly dues 17,648,292 toman. Monthly income 25,000,000 toman. Cash-flow ratio 1.42. Net cash flow +7,351,708 toman.
- **Loans:** 7 active (housing, company loan, Mehr, car body insurance, third-party insurance, building charge, Ehsan insurance). Remaining total = 128,250,000 toman. Housing-loan card (latest bank snapshot): 50,000,000 toman total, 35,888,210 toman left, 80/120 paid, next due 1405/05/11.
- **Goals:** emergency fund = 90 (3 months), child-birth savings = 30, insurance. Achieved: 0.
- **Debts to family:** Masoud 10, Esmat 30.
- **Upcoming purchases with priority:** dental implant and doctor (P1), lamp 1,000, alarm 2,000, hood lock 2,000, rear camera 4,000 (P3).
- **Investments:** 4 records; 2 closed: +20% in 3 months and −7.1% in 3 months (net −1.7M). Gold bracelet and chain are held but not valued.
- **The 9 dashboard questions already written in the file:** dependency on Mona; savings & investment status; family financial health (Ghaffari index); 3-month average income; 3-month average expense; plan realization; next cash-flow forecast; decision management (e.g. dining table); behavior rules (cards, rules).

### 1.3 Problems in the file (must be fixed by the design)

**Data quality**
1. The ledger stops at 1403-12; the forecast and income history run to 1405. There is no ledger data for 1404–1405, and some totals are empty (K15 = 0 while spending exists). Empty means "not recorded", not "zero".
2. One broken formula: `G32 = #VALUE!`, bad links `L32 = 0`.
3. Stale named ranges: `average` and `maintable` point to `#REF!`.
4. **Four units are mixed:** ledger, forecast and income history use **million toman**; the dues sheet and the loan list use **thousand toman**; the housing-loan card (وام مسکن) uses **rial** (÷10 to toman); the balance sheet and investments are in **toman** (check: 49 g gold × 3,700,000 = 181,300,000 toman). Loan rows mix "1000"-style and "1,500,000"-style values.
5. Dates are text in two calendars (Persian month names, Gregorian datetimes), with typos (`اذر ۱۱۴۰۲`, `اردیبهشت ۱۴۰4`).
6. Forecast rows overlap: "هزینه" and "خانه" items partly duplicate the ledger categories.
7. Goals have no progress field linked to money; "achieved" is typed by hand.

**Security (important)**
8. Card numbers, IBAN, loan account numbers and a **plain-text password** are stored in `وام و اقساط` and `وام مسکن`. These must be removed from the working file and never kept in a finance ledger.

**Behavior**
9. The file is a spreadsheet with manual copying between 5 sheets. That is why it is not kept up to date. Automation must remove copy-paste: **one entry table, many views**.

### 1.4 Unit map (how the app converts every sheet to toman)

| Sheet | Unit in file | Factor to toman |
|---|---|---|
| ثبت مالی | million toman | × 1,000,000 |
| پیشبینی جریان نقدی | million toman | × 1,000,000 |
| درامد من | million toman | × 1,000,000 |
| اهداف و بدهی‌ها (ثبت پرداخت ها) | million toman | × 1,000,000 |
| ثبت پرداخت ها (قسط‌های ماهانه سال) | thousand toman | × 1,000 |
| تصمیم‌ها / خریدهای پیش رو (ثبت پرداخت ها) | thousand toman | × 1,000 |
| وام و اقساط (فهرست وام‌ها) | thousand toman | × 1,000 |
| وام مسکن (کارت بانک) | rial | ÷ 10 |
| ترازنامه خانواده | toman | × 1 |
| سرمایه گذاری ها | toman | × 1 |

Sensitive data (card numbers, IBAN, loan account number and the password in `وام و اقساط`) is **not** copied into the app.

---

## 2. Design of the system

### 2.1 Principles

1. **One source of truth:** one table of money movements. All other screens are views and calculations.
2. **Less typing:** recurring items (dues, salary, fund contributions) repeat each month automatically; the user confirms or edits.
3. **Persian-first, RTL, Jalali calendar**, amounts entered and stored in **toman** as whole numbers.
4. **Actual vs plan always side by side.** Every "actual" number is compared with the forecast or budget.
5. **No sensitive credentials** in the app data. Payments stay outside the app; only links/notes for reminders.
6. **Phone-friendly**: monthly entry takes under 2 minutes.

### 2.2 Screens (modules)

| # | Screen | Answers the workbook question | Main content |
|---|---|---|---|
| 1 | **داشبورد** Dashboard | All dashboard questions except the health index | 6 KPI cards + cash-flow and income charts + alerts; the Ghaffari health index is a placeholder for now |
| 2 | **ثبت سریع** Quick entry | "how to control spending?" | Add income/expense/transfer in ≤ 4 fields; category, owner (منا / احسان / مشترک), account, amount, date, note |
| 3 | **جریان نقدی** Cash flow | forecast, 3-month averages | Plan vs actual per month; cumulative surplus; 3-month moving averages |
| 4 | **تعهدات و اقساط** Dues & installments | loans, fixed commitments | Auto list of monthly dues, paid/unpaid marks, due days, remaining count and total |
| 5 | **وام‌ها** Loans | housing loan | Per loan: installment, total, paid, left, next due date, balance snapshot |
| 6 | **دارایی‌ها و سرمایه‌گذاری** Assets & investments | savings & investment status | Holdings with buy price, current value, profit %, monthly return; asset total |
| 7 | **اهداف** Goals | plan realization | Goal amount, saved amount, % done, required monthly saving, linked to forecast lines |
| 8 | **تصمیم‌ها** Decisions | decision management | Decision list with amount, priority, "can we afford now?" check against free cash |
| 9 | **ترازنامه** Balance sheet | health | Assets − liabilities; cash-flow ratio; net cash flow |
| 10 | **درآمد** Income history | dependency on Mona, poverty line | Income by person per month; Mona share; income / poverty line |
| 11 | **قوانین** Rules | behavior management | Simple rules: per-card spend limits, a "check before buy" rule, weekly review reminder |

### 2.3 Data model (tables)

```
account        id, name, owner(منا|احسان|مشترک), type(cash|bank|card|fund|gold|other), opening_balance, active
category       id, name, kind(income|expense|saving|debt), group(fixed|home|car|personal|fun|charity|other), plan_key
txn            id, date_jalali, kind, amount_toman, category_id, account_id, owner,
               counterparty, note, plan_id (nullable), is_recurring, source(manual|auto)
recurring      id, title, kind, amount, category_id, owner, day_of_month, start_month, end_month, active
loan           id, title, installment, total_count, paid_count, due_day, next_due_date,
               remaining_principal, status(active|closed)
plan_line      id, year, month(1..12), category_key, kind(cost|income|saving), planned_amount
goal           id, title, target_amount, saved_amount, priority, target_date, plan_line_id
holding        id, asset_type(stock|fund|gold|other), name, qty, buy_date, buy_amount,
               current_value, sell_date, sell_amount
asset          id, name, type(house|car|gold|shares|cash), value, valued_on
decision       id, title, amount, priority(1..3), status(idea|approved|bought|rejected), created_at
alert          id, type, message, severity, month, resolved
```

Rules:
- `txn.amount_toman` is always positive; `kind` gives the sign.
- Plan lines are the forecast. Actuals never write to the plan. The comparison is a view.
- A recurring rule creates a **pending** entry each month. A pending entry counts only after confirm.
- Assets and holdings are valued on a date (`valued_on`), so net worth has a history.

The v1 app stores a simpler, sheet-shaped copy of these tables in `app/data/db.json` (see section 3). The single `txn` table is the target model; v1 keeps the monthly ledger grid so the family can recognise its own numbers.

### 2.4 Calculations (spec)

Let `M` = current month, `txn` = confirmed transactions.

| Metric | Formula | Workbook today |
|---|---|---|
| Monthly income | Σ income txns in M | 110,000,000 toman (1405-12) |
| Monthly expense | Σ expense + saving txns in M | — |
| Net cash flow | income − expense | 7,351,708 toman (balance sheet) |
| Cash-flow ratio | income / fixed dues | 1.42 |
| Dependency on Mona | Mona income / total income | 60/110 = 54.5% |
| 3-month avg income / expense | mean of last 3 closed months (no empty months) | — |
| Essential expense | expense categories marked `essential` (home, bills, loans) | — |
| Emergency fund months | liquid savings / 3-month avg essential expense | 0 / 90 |
| Goal realization | Σ saved / Σ target (per goal and total) | 0% |
| Plan realization | confirmed saving + surplus / planned saving for months up to M | — |
| Forecast balance | opening cash + Σ(planned income − planned cost) per month; cumulative | 6.7M → 293.2M toman |
| Holding return | (sell or current − buy) / buy | +20%, −7.1% |
| Holding monthly return | return / months held | +6.7%/mo, −2.4%/mo |
| Debt remaining | remaining_count × installment | 128,250,000 toman total |
| Debt service ratio | monthly dues / monthly income | 17,648,292 / 25,000,000 = 70.6% (high) |
| Income vs poverty line | household income / poverty line | 110 / 50 = 2.2× |
| **Ghaffari health index** | **Deferred.** No formula or weights are defined yet. The dashboard shows a placeholder and no score. | not calculated |

**Decision check ("can we buy X now?"):**
`free_cash = current liquid cash + expected surplus this month − reserved for P1 goals and dues`.
If `X ≤ free_cash` → green. If `X ≤ free_cash + next month surplus` → yellow. Else → red. Show the effect on the emergency fund and goal dates.

### 2.5 Dashboard layout (screen 1)

Row 1 — KPI cards (from the 9 workbook questions):
1. درآمد ماه (income this month) + 3-month average
2. هزینه ماه (expense this month) + 3-month average
3. نسبت جریان نقدی (cash-flow ratio) + net cash flow
4. وابستگی به منا (dependency on Mona) %
5. سپر مالی (emergency fund): saved / 3 months target
6. تحقق برنامه (plan & goals realization) %

Row 2 — two panels:
- **پیش‌بینی جریان نقدی** (forecast): bars = monthly net, line = cumulative; mark today.
- **شاخص سلامت مالی** (Ghaffari index): placeholder only; not calculated in v1.

Row 3 — three panels:
- **تعهدات این ماه** (this month's dues, paid/total, next due dates)
- **اهداف و بدهی‌ها** (goals progress, family debts)
- **هشدارها** (alerts): missing month data, plan overrun, due date near, emergency fund low, spending over category limit

Row 4 — **تصمیم‌های پیش رو** (upcoming decisions, sorted by priority) and **اقدام‌های پیشنهادی** (suggested actions).

### 2.6 Alerts and automation

| Trigger | Alert |
|---|---|
| A month closes with no transaction | "ماه بدون ثبت — داده ناقص است" |
| Category actual > plan by 15% | "هزینه X از برنامه بیشتر شد" |
| Due date in ≤ 3 days and not paid | "قسط X تا ۳ روز آینده" |
| Emergency fund < 50% of target | "سپر مالی کم است" |
| Expense > 30% of income in one category | "تمرکز هزینه بالا" |
| Planned saving not confirmed | "پس‌انداز این ماه ثبت نشده" |
| Imported file checksum changed | Re-run data checks |

Automation levels:
- **Now (no bank link):** recurring templates + pending entries + quick entry from phone + CSV/SMS paste import. This removes almost all copy-paste.
- **Later (optional):** parse bank SMS from one phone into draft transactions; user confirms. No passwords stored.

### 2.7 Security and privacy

- Remove IBAN, card numbers, account numbers and passwords from the Excel file before any sharing or keeping a backup.
- Encrypt at rest if a database is used; on a personal phone/desktop, use device PIN/biometric lock.
- Backups: weekly export to an encrypted file. Never to a public folder.
- Only the app's own database holds money facts; payment links and reminders stay as plain notes with no secrets.

### 2.8 Migration from Excel

1. Clean the workbook: delete secrets; fix `#VALUE!` and `#REF!`; convert everything to one unit (toman).
2. Import: `ثبت مالی` rows → `txn`; `پیشبینی جریان نقدی` → `plan_line`; `وام و اقساط` → `loan` + `recurring`; `اهداف` → `goal`; `سرمایه گذاری ها` → `holding`; `ترازنامه` → `asset`; `درامد من` → monthly income plan/actual.
3. Keep the old workbook as a read-only archive.
4. Quick wins first: dashboard (read-only) → quick entry → dues/loans → forecast vs actual → goals → investments. Market notes and the wedding sheet stay as archive.

### 2.9 Open questions — status

Resolved (confirmed by the family):

1. **Ghaffari index (شاخص غفاری):** skipped for now. No formula. The dashboard shows a placeholder.
2. **Platform:** professional web app.
3. **Base unit:** toman. All money is stored as whole toman.
4. **"Million" in the workbook:** yes, 1 million = 1,000,000 toman.

Still open:

1. Will the bank SMS import be acceptable, or is manual entry preferred?
2. Ghaffari index formula and weights (later).

---

## 3. Version 1 — built

`app/` contains the first working version of the web app.

### 3.1 Stack and files

| File | Role |
|---|---|
| `app/server.js` | Local Node server (no packages). Serves the UI and saves data. Listens on `127.0.0.1:4173` only. |
| `app/public/index.html` | Persian RTL page shell (sidebar, header, Save button). |
| `app/public/styles.css` | Styles for the whole UI. |
| `app/public/app.js` | All screens, calculations, charts, edit logic and save logic. |
| `app/data/seed.json` | Clean data converted from the workbook (all toman, no secrets). |
| `app/data/db.json` | Working copy. Created from the seed on first start. Saves go here. |
| `app/tools/extract_seed.py` | Rebuilds `seed.json` from the workbook. |

Run:

```
cd app
node server.js
```

Open `http://127.0.0.1:4173` in a browser. `Ctrl+S` also saves.

### 3.2 How editing and saving work

- Every table cell is an input, select, or number field. Text, dates, amounts, counts, status and priority are editable.
- Rows can be added and removed: ledger months, forecast lines, dues lines, loans, goals, debts, decisions, assets, balance-sheet items, holdings, income months.
- Calculated fields are never typed by hand: monthly totals, forecast net and cumulative, remaining loan count and amount, goal progress, holding profit and return, ratios, alerts, chart and KPI cards. They update after each edit.
- The **ذخیره تغییرات** (Save) button is enabled only when there are unsaved changes. It writes the full data file through `PUT /api/data` and shows the last save time.
- The page warns before closing if changes are not saved.
- `PUT /api/data` writes `app/data/db.json` atomically (temp file + rename). Bad data is rejected with an error.

### 3.3 Screens in v1

| Tab | Workbook source | Editable content | Calculated content |
|---|---|---|---|
| داشبورد | all | none (links to other tabs) | 6 KPI cards, forecast chart, plan summary, income vs poverty chart, alerts, mini loans/goals/decisions, last ledger months |
| ثبت مالی | ثبت مالی (17 months, 1402-08 → 1403-12) | month + 18 category cells per row | row totals (income, expense, net) and grand totals |
| پیشبینی جریان نقدی | پیشبینی جریان نقدی (10 months) | 18 line items × 10 months, titles, add/remove | cost, income, monthly net, cumulative net |
| تعهدات و اقساط | ثبت پرداخت ها + وام و اقساط + وام مسکن | 7 loans, housing-loan card (12 fields), 17 dues rows × 12 months | remaining count and amount, totals per month, housing progress |
| اهداف و تصمیم‌ها | ثبت پرداخت ها | 3 goals, 2 debts, 8 decisions (amount, priority, status) | goal %, totals, buy-now check |
| دارایی‌ها و سرمایه‌گذاری | ترازنامه خانواده + سرمایه گذاری ها | 5 assets, 9 current dues, 2 income sources, 4 holdings | asset total, monthly dues, cash-flow ratio, net cash flow, holding profit / return / monthly return |
| درآمد | درامد من (108 months) | month, year, poverty line, Mona and Ehsan income | total, dependency on Mona, income ÷ poverty line, 24-month chart |

### 3.4 Buy-now check (v1 rule)

- `free cash this month = balance-sheet net cash flow (income − monthly dues)`.
- `next month surplus = first month net in the forecast`.
- amount ≤ free cash → green «در توان این ماه»
- amount ≤ free cash + next month surplus → yellow «با مازاد ماه بعد»
- more → red «فراتر از توان»
- amount empty or zero → gray «مبلغ نامشخص»

The check is simpler than the full rule in 2.4. It does not reserve P1 goals yet.

### 3.5 Data cleaning applied in v1

- Secrets removed: no card numbers, IBAN, loan account number, or password in `seed.json`.
- Broken row `ثبت مالی!32` (bad formula, `#VALUE!`) and stale named ranges (`average`, `maintable`) are not used.
- All amounts converted to toman (see 1.4), stored as integers.
- Income dates: Persian labels fixed (`اذر ۱۱۴۰۲` → آذر ۱۴۰۲, `اردیبهشت ۱۴۰4` → اردیبهشت ۱۴۰۴); Gregorian dates converted to Jalali. Row 89 has year column 1398 but its date (2020-03-20) is Farvardin 1399; the app uses 1399-01.
- Ledger rows are 17 months (1402-08 → 1403-12), not 29. Data after 1403-12 is missing, and the dashboard alerts this.
- Unnamed dues row (`350`) is kept as «ردیف بدون عنوان» so the family can name it.

### 3.6 Known limits and next steps

- Single user, no login. Data stays on this computer in `app/data/db.json`. Back up that file.
- Quick entry (screen 2) and rules (screen 11) are not built yet in v1 (the rules tab is added in v2).
- The balance sheet has no liabilities field yet, so net worth is assets only.
- Next: quick entry from phone, recurring templates with confirm, then the Ghaffari index when its formula is known.

---

## 4. Version 2 — built

Data version is 2 (`meta.version = 2`). `app/tools/migrate_v2.js` updates old data files; the client also normalizes old data on load.

### 4.1 Forecast anchored to today

- Forecast months are real Jalali month keys (`YYYY-MM`), not bare month names.
- Default range: from the current Jalali month (today) to the end of next Farvardin (`1406-01` for 1405). Example on 1405/09/30: `1405-09` … `1406-01` (5 months).
- The user can change start and end month. Values of shared months are kept; new months start at zero. One button resets the default range.
- The dashboard shows the today date and the forecast range. Jalali ↔ Gregorian conversion is local in `app/public/app.js`.

### 4.2 Live prices from tgju.org

- New endpoint: `GET /api/tgju?symbol=<slug>` (for example `geram18`, `price_dollar_rl`).
- The server reads the tgju profile page, takes `info.last_trade.PDrCotVal`, converts rial to toman (÷10), and caches the quote for 5 minutes.
- Each holding has `symbol`, `priceAt`, `priceTitle`. Open holdings with a symbol and quantity > 0 get `currentValue = qty × priceToman` automatically on load and on refresh.
- Sold holdings keep their sale value and take no live price. Bad symbols show an error chip and an alert.
- The auto price is saved quietly when there are no unsaved edits; the Save button still owns user edits.

### 4.3 Loans, reminders and decisions

- Loans use a master-detail view: click a loan card to open its form (title, installment, total, paid, due day, method, first due, note), remaining count and amount, paid amount, progress and next due.
- Reminders are built from today: each loan due day gives the next date and days left; the housing-loan next due date is included. Overdue items and items due within 7 days raise alerts.
- Decisions have category, priority, status, target month and note. Buy-now check compares the amount with the forecast surplus of the target month (or the average forecast surplus if no target month).
- «افزودن به پیش‌بینی» adds a purchase as one expense line in the target month (for example a dining table).

### 4.4 Behavior cards and rules (new tab)

- `behavior.cards`: each card links one ledger expense key, has a monthly limit, and shows spend in the latest month that has expenses, remaining amount and a bar. Over-limit cards raise alerts.
- `behavior.rules`: editable text rules with an on/off switch.
- Six cards and five rules are seeded. Cards and rules can be added and removed.

### 4.5 Plan progress and UI

- «تحقق برنامه مالی» = average of three items: goal progress, emergency-fund progress, and cost control in the latest month with expenses (`(income − expense) ÷ income`). Breakdown is shown on the card.
- Dashboard shows 7 KPIs, forecast chart, plan summary, alerts, installment reminders, loans, goals, decisions, income chart, ledger mini table and investment totals.
- UI is rebuilt for desktop and mobile: dark sidebar on desktop, sticky top bar and bottom tab bar on mobile, 2-column KPI grid, card layout for decisions and spending cards, horizontal scroll for wide tables.
- Privacy fix: a 16-digit card number found in loan method was replaced with «کارت به کارت» in seed and db.

### 4.6 Files added in v2

- `app/tools/migrate_v2.js` — data v2 migration.
- `README.md`, `.gitignore` — run guide and private-file rules.
- GitHub repository is private because seed data is family financial data.
