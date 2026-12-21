"""Build app/data/seed.private.json from Family Financial Management.xlsx.
The private seed is ignored by git; the public seed.json is demo data.

Rules (confirmed by family):
- base unit is toman; every amount is stored as whole toman
- workbook "million" = 1,000,000 toman
- secrets (card numbers, IBAN, loan account, password) are NOT copied
Run from project root:  python app/tools/extract_seed.py
"""
import datetime
import json
import os
import re

from openpyxl import load_workbook

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, "Family Financial Management.xlsx")
OUT = os.path.join(ROOT, "app", "data", "seed.private.json")

wb = load_workbook(SRC, data_only=True)

MFA = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
       "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"]
FA_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")


def val(sheet, ref):
    return wb[sheet][ref].value


def num(v, factor=1):
    if v is None or isinstance(v, bool):
        return 0
    if isinstance(v, (int, float)):
        return int(round(v * factor))
    return 0


def txt(v):
    return "" if v is None else str(v).strip()


def date_str(v):
    if isinstance(v, (datetime.datetime, datetime.date)):
        return v.strftime("%Y-%m-%d")
    return "" if v is None else str(v).strip()


# ---------- Jalali conversion (Gregorian -> Jalali) ----------
def g2j(gy, gm, gd):
    g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]
    gy2 = gy + 1 if gm > 2 else gy
    days = (355666 + 365 * gy + (gy2 + 3) // 4 - (gy2 + 99) // 100
            + (gy2 + 399) // 400 + gd + g_d_m[gm - 1])
    jy = -1595 + 33 * (days // 12053)
    days %= 12053
    jy += 4 * (days // 1461)
    days %= 1461
    if days > 365:
        jy += (days - 1) // 365
        days = (days - 1) % 365
    if days < 186:
        jm = 1 + days // 31
    else:
        jm = 7 + (days - 186) // 30
    return jy, jm


def parse_fa_label(text):
    """Return (year, month) from labels like 'اسفند ۱۴۰۵'. Fix known typos."""
    if not text:
        return None
    s = str(text).translate(FA_DIGITS)
    s = re.sub(r"[\s\u200c\u200f\u200e]", "", s)
    s = s.replace("اذر", "آذر")
    month = None
    for i, name in enumerate(MFA, start=1):
        if s.startswith(name):
            month = i
            break
    if month is None:
        return None
    digits = re.findall(r"\d+", s)
    if not digits:
        return None
    year = int(digits[0][-4:])
    if not (1390 <= year <= 1420):
        return None
    return year, month


# ---------- Ledger: ثبت مالی (million toman) ----------
LEDGER_COLS = {
    "loan_installment": "N", "lending": "O", "charity": "P",
    "ehsan_business": "Q", "debt_repay": "R", "other": "S", "fun": "T",
    "mona_personal": "U", "ehsan_personal": "V", "car": "W", "home": "X",
    "investment": "E", "asset_sale": "Y", "borrowing": "Z", "finance": "AA",
    "other_income": "AB", "ehsan_income": "AC", "mona_income": "AD",
}
ledger = []
for r in range(15, 32):
    month = txt(val("ثبت مالی", f"AG{r}"))
    if not month:
        continue
    row = {"id": f"led-{month}", "month": month, "values": {}}
    for key, col in LEDGER_COLS.items():
        row["values"][key] = num(val("ثبت مالی", f"{col}{r}"), 1_000_000)
    ledger.append(row)
ledger.sort(key=lambda x: x["month"], reverse=True)

# ---------- Forecast: پیشبینی جریان نقدی (million toman) ----------
fc_months = [txt(val("پیشبینی جریان نقدی", f"{c}2")) for c in "DEFGHIJKLM"]
forecast_items = []
def fc_item(r, group):
    title = txt(val("پیشبینی جریان نقدی", f"C{r}"))
    values = [num(val("پیشبینی جریان نقدی", f"{c}{r}"), 1_000_000) for c in "DEFGHIJKLM"]
    if not title and not any(values):
        return
    forecast_items.append({"id": f"fc-{r}", "title": title or "ردیف بدون عنوان",
                           "group": group, "values": values})

for r in range(3, 14):
    fc_item(r, "expense")
fc_item(16, "expense")
for r in range(17, 20):
    fc_item(r, "saving")
for r in range(22, 26):
    fc_item(r, "income")

# ---------- Dues grid: ثبت پرداخت ها (thousand toman) ----------
due_months = [txt(val("ثبت پرداخت ها", f"{c}1")) for c in "DEFGHIJKLMNO"]
DUE_GROUPS = [(range(2, 7), "وام"), (range(8, 15), "هزینه‌های جاری"),
              (range(15, 17), "شخصی"), (range(18, 21), "آینده")]
due_items = []
for rows, group in DUE_GROUPS:
    for r in rows:
        title = txt(val("ثبت پرداخت ها", f"B{r}"))
        values = [num(val("ثبت پرداخت ها", f"{c}{r}"), 1_000) for c in "DEFGHIJKLMNO"]
        if not title and not any(values):
            continue
        due_items.append({"id": f"due-{r}", "title": title or "ردیف بدون عنوان",
                          "group": group, "values": values})

# ---------- Loans: وام و اقساط (thousand toman, no secrets) ----------
ORDINAL = {"11th": "11", "18th": "18", "20th": "20", "13th": "13",
           "1st to 10th": "1 تا 10"}
loans = []
for i, r in enumerate([4, 5, 6, 8, 9, 10, 11], start=1):
    title = txt(val("وام و اقساط", f"B{r}"))
    due = txt(val("وام و اقساط", f"I{r}"))
    loans.append({
        "id": f"loan-{i}",
        "title": title,
        "installment": num(val("وام و اقساط", f"C{r}"), 1_000),
        "totalCount": num(val("وام و اقساط", f"D{r}")),
        "paidCount": num(val("وام و اقساط", f"E{r}")),
        "dueDay": ORDINAL.get(due, due),
        "method": txt(val("وام و اقساط", f"H{r}")),
    })

# ---------- Housing loan card: وام مسکن latest snapshot (rial -> toman) ----------
housing = {
    "id": "housing",
    "totalLoan": num(val("وام مسکن", "F14"), 0.1),
    "remainingTotal": num(val("وام مسکن", "F16"), 0.1),
    "installment": num(val("وام مسکن", "F18"), 0.1),
    "totalCount": num(val("وام مسکن", "F20")),
    "paidCount": num(val("وام مسکن", "F22")),
    "settleBalance": num(val("وام مسکن", "F24"), 0.1),
    "overdue": num(val("وام مسکن", "F26"), 0.1),
    "penalty": num(val("وام مسکن", "F28"), 0.1),
    "shortfall": num(val("وام مسکن", "F30"), 0.1),
    "fee": num(val("وام مسکن", "F32"), 0.1),
    "firstDue": txt(val("وام مسکن", "F34")),
    "nextDue": txt(val("وام مسکن", "F36")),
}

# ---------- Goals, debts, decisions, upcoming purchases: ثبت پرداخت ها ----------
goals = []
for i, r in enumerate([24, 26, 29], start=1):
    goals.append({"id": f"goal-{i}", "title": txt(val("ثبت پرداخت ها", f"K{r}")),
                  "target": num(val("ثبت پرداخت ها", f"L{r}"), 1_000_000),
                  "saved": num(val("ثبت پرداخت ها", f"M{r}"), 1_000_000)})

debts = []
for i, r in enumerate([24, 25], start=1):
    debts.append({"id": f"debt-{i}", "person": txt(val("ثبت پرداخت ها", f"G{r}")),
                  "amount": num(val("ثبت پرداخت ها", f"H{r}"), 1_000_000)})

decisions = []
for i, r in enumerate(range(24, 33), start=1):
    title = txt(val("ثبت پرداخت ها", f"B{r}"))
    if not title:
        continue
    pr = val("ثبت پرداخت ها", f"D{r}")
    decisions.append({
        "id": f"dec-{i}", "title": title,
        "amount": num(val("ثبت پرداخت ها", f"C{r}"), 1_000),
        "priority": int(pr) if isinstance(pr, (int, float)) else None,
        "status": "idea",
    })

# ---------- Investments: سرمایه گذاری ها (toman) ----------
holdings = []
for i, r in enumerate([5, 6, 7, 8], start=1):
    holdings.append({
        "id": f"hold-{i}",
        "type": txt(val("سرمایه گذاری ها", f"C{r}")),
        "name": txt(val("سرمایه گذاری ها", f"D{r}")),
        "qty": num(val("سرمایه گذاری ها", f"E{r}")),
        "buyDate": date_str(val("سرمایه گذاری ها", f"B{r}")),
        "buyAmount": num(val("سرمایه گذاری ها", f"F{r}")),
        "currentValue": num(val("سرمایه گذاری ها", f"G{r}")),
        "sellDate": date_str(val("سرمایه گذاری ها", f"H{r}")),
    })

# ---------- Balance sheet: ترازنامه خانواده (toman) ----------
ASSET_TYPES = {"خانه شهرک نفت": "house", "49 گرم طلا مامان سیما": "gold",
               "30 گرم طلای مامان عصمت": "gold", "سهام عدالت": "shares",
               "ماشین 206": "car"}
bs_assets = []
for i, r in enumerate([3, 4, 5, 9, 10], start=1):
    name = txt(val("ترازنامه خانواده", f"B{r}"))
    bs_assets.append({"id": f"asset-{i}", "name": name,
                      "type": ASSET_TYPES.get(name, "other"),
                      "value": num(val("ترازنامه خانواده", f"C{r}"))})

bs_dues = []
for i, r in enumerate(range(3, 12), start=1):
    title = txt(val("ترازنامه خانواده", f"E{r}"))
    if not title:
        continue
    bs_dues.append({"id": f"bsdue-{i}", "title": title,
                    "count": num(val("ترازنامه خانواده", f"F{r}")),
                    "installment": num(val("ترازنامه خانواده", f"G{r}"))})

bs_incomes = []
for i, r in enumerate([3, 4], start=1):
    bs_incomes.append({"id": f"bsinc-{i}", "source": txt(val("ترازنامه خانواده", f"J{r}")),
                       "amount": num(val("ترازنامه خانواده", f"K{r}"))})

# ---------- Income history: درامد من (million toman) ----------
income = []
issues = []
for r in range(6, 114):
    dval = val("درامد من", f"D{r}")
    cval = val("درامد من", f"C{r}")
    ym = None
    if isinstance(dval, (datetime.datetime, datetime.date)):
        ym = g2j(dval.year, dval.month, dval.day)
    else:
        ym = parse_fa_label(dval)
    if ym is None:
        issues.append((r, "date", dval))
        continue
    year, month = ym
    rec = {"id": f"inc-{r}", "year": int(year), "month": int(month),
           "povertyLine": num(val("درامد من", f"E{r}"), 1_000_000),
           "mona": num(val("درامد من", f"F{r}"), 1_000_000),
           "ehsan": num(val("درامد من", f"G{r}"), 1_000_000)}
    income.append(rec)
    # sanity check against column H (joint)
    h = val("درامد من", f"H{r}")
    if isinstance(h, (int, float)):
        expected = (rec["mona"] + rec["ehsan"]) / 1_000_000
        if abs(expected - h) > 0.01:
            issues.append((r, "joint mismatch", h, expected))
    if isinstance(cval, (int, float)) and int(cval) != year:
        issues.append((r, "year mismatch", cval, year, dval))

income.sort(key=lambda x: (x["year"], x["month"]), reverse=True)

seed = {
    "meta": {
        "app": "مدیریت مالی خانواده",
        "version": 1,
        "baseUnit": "toman",
        "source": "Family Financial Management.xlsx",
        "updatedAt": None,
    },
    "income": income,
    "ledger": ledger,
    "forecast": {"months": fc_months, "items": forecast_items},
    "dues": {"months": due_months, "items": due_items},
    "loans": loans,
    "housingLoan": housing,
    "goals": goals,
    "debts": debts,
    "decisions": decisions,
    "holdings": holdings,
    "balanceSheet": {"assets": bs_assets, "dues": bs_dues, "incomes": bs_incomes},
}

os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(seed, f, ensure_ascii=False, indent=1)

print("ledger months:", len(ledger), ledger[0]["month"], "->", ledger[-1]["month"])
print("forecast items:", len(forecast_items), [i["title"] for i in forecast_items])
print("forecast months:", fc_months)
print("due items:", len(due_items), "months:", due_months)
print("loans:", len(loans), "goals:", len(goals), "debts:", len(debts),
      "decisions:", len(decisions), "holdings:", len(holdings))
print("assets sum:", sum(a["value"] for a in bs_assets))
print("bs dues installment sum:", sum(d["installment"] for d in bs_dues))
print("bs incomes sum:", sum(i["amount"] for i in bs_incomes))
print("income rows:", len(income), "latest:", income[0], "oldest:", income[-1])
print("issues:", issues[:10], "count", len(issues))
