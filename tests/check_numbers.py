"""Check the SQL against a second, independent calculation.

This script never touches the database. It reads the CSV files and works the key numbers out
again in plain Python, then compares them with what the SQL queries produced. If a join in a
query double-counted rows or a date window was off by a day, the two would disagree.

Run from the repo root (after build.py):  python tests/check_numbers.py
"""

import csv
import json
import sys
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AS_OF = date(2026, 11, 30)
CURRENT_START = date(2025, 11, 30)   # current period is after this date
PRIOR_START = date(2024, 11, 30)


def read(name):
    with open(ROOT / "data" / f"{name}.csv", newline="") as f:
        return list(csv.DictReader(f))


def close(a, b, tolerance=0.06):
    return abs(a - b) <= tolerance


def main():
    text = (ROOT / "data.js").read_text()
    sql = json.loads(text.split("window.DASHBOARD = ", 1)[1].rstrip().rstrip(";"))["queries"]

    quotes = {q["quote_id"]: q for q in read("quotes")}
    products = {p["product_id"]: p for p in read("products")}
    customers = {c["customer_id"]: c for c in read("customers")}
    amount = defaultdict(float)
    category_amount = defaultdict(lambda: defaultdict(float))
    for line in read("quote_lines"):
        value = int(line["quantity"]) * float(line["unit_price"])
        amount[line["quote_id"]] += value
        category_amount[line["quote_id"]][products[line["product_id"]]["category"]] += value

    invoices = [
        {"date": date.fromisoformat(i["invoice_date"]), "quote": quotes[i["quote_id"]],
         "revenue": round(amount[i["quote_id"]], 2), "quote_id": i["quote_id"]}
        for i in read("invoices")
    ]
    current = [i for i in invoices if CURRENT_START < i["date"] <= AS_OF]
    prior = [i for i in invoices if PRIOR_START < i["date"] <= CURRENT_START]

    checks = []

    def check(label, expected, actual, tolerance=0.06):
        ok = close(expected, actual, tolerance)
        checks.append(ok)
        print(f"{'ok  ' if ok else 'FAIL'} {label}: python {expected:,.2f} | sql {actual:,.2f}")

    # 1. Headline numbers
    head = {r["period"]: r for r in sql["headline_numbers"]["rows"]}
    for name, group, start, end in [("current", current, CURRENT_START, AS_OF), ("prior", prior, PRIOR_START, CURRENT_START)]:
        check(f"{name} revenue", sum(i["revenue"] for i in group), head[name]["revenue"])
        check(f"{name} orders", len(group), head[name]["orders"])
        decided = [q for q in quotes.values() if q["status"] in ("Won", "Lost")
                   and start < date.fromisoformat(q["quote_date"]) <= end]
        won = sum(1 for q in decided if q["status"] == "Won")
        check(f"{name} win rate", round(100 * won / len(decided), 1), head[name]["win_rate_pct"])

    # 2. Monthly revenue, and the year-ago column
    by_month = defaultdict(float)
    for i in invoices:
        by_month[i["date"].strftime("%Y-%m")] += i["revenue"]
    for row in sql["monthly_revenue"]["rows"]:
        year, month = row["month"].split("-")
        check(f"revenue {row['month']}", by_month[row["month"]], row["revenue"])
        check(f"year before {row['month']}", by_month[f"{int(year) - 1}-{month}"], row["revenue_year_ago"])
    check("months add up to the headline", sum(r["revenue"] for r in sql["monthly_revenue"]["rows"]),
          head["current"]["revenue"])

    # 3. Salespeople and 4. categories each add back up to total revenue
    by_rep = defaultdict(float)
    for i in current:
        by_rep[i["quote"]["salesperson_id"]] += i["revenue"]
    reps = {r["salesperson_id"]: r["salesperson_name"] for r in read("salespeople")}
    for row in sql["salespeople"]["rows"]:
        rep_id = next(k for k, v in reps.items() if v == row["salesperson_name"])
        check(f"revenue {row['salesperson_name']}", by_rep[rep_id], row["revenue"])
    by_category = defaultdict(float)
    for i in current:
        for category, value in category_amount[i["quote_id"]].items():
            by_category[category] += value
    for row in sql["product_categories"]["rows"]:
        check(f"revenue {row['category']}", by_category[row["category"]], row["revenue"])
    check("categories add up to the headline", sum(r["revenue"] for r in sql["product_categories"]["rows"]),
          head["current"]["revenue"], tolerance=0.5)

    # 5. Top customer
    by_customer = defaultdict(float)
    for i in current:
        by_customer[i["quote"]["customer_id"]] += i["revenue"]
    top_id = max(by_customer, key=by_customer.get)
    top = sql["top_customers"]["rows"][0]
    check(f"top customer is {customers[top_id]['customer_name']}", by_customer[top_id], top["revenue"])
    ok = customers[top_id]["customer_name"] == top["customer_name"]
    checks.append(ok)
    print(f"{'ok  ' if ok else 'FAIL'} top customer name matches: {top['customer_name']}")

    # 6. Samples: win rate with and without a sample, per category
    samples = defaultdict(list)   # (customer, category) -> request dates
    for s in read("sample_requests"):
        samples[(s["customer_id"], products[s["product_id"]]["category"])].append(date.fromisoformat(s["request_date"]))
    tally = defaultdict(lambda: [0, 0, 0, 0])   # with: quotes, won | without: quotes, won
    for quote_id, q in quotes.items():
        day = date.fromisoformat(q["quote_date"])
        if q["status"] not in ("Won", "Lost") or not (CURRENT_START < day <= AS_OF):
            continue
        for category in category_amount[quote_id]:
            if category == "Setting Materials":
                continue
            had = any(day - timedelta(days=30) <= d < day for d in samples[(q["customer_id"], category)])
            t = tally[category]
            t[0 if had else 2] += 1
            t[1 if had else 3] += q["status"] == "Won"
    for row in sql["samples_and_win_rate"]["rows"]:
        t = tally[row["category"]]
        check(f"{row['category']} win rate with sample", round(100 * t[1] / t[0], 1), row["win_rate_with_sample_pct"])
        check(f"{row['category']} win rate without", round(100 * t[3] / t[2], 1), row["win_rate_without_sample_pct"])

    # 7. Reorder list: rebuild the whole list and compare customer by customer
    order_days = defaultdict(set)
    for i in invoices:
        order_days[i["quote"]["customer_id"]].add(i["date"])
    has_open = {q["customer_id"] for q in quotes.values() if q["status"] == "Open"}
    expected = {}
    for customer_id, days in order_days.items():
        days = sorted(days)
        if len(days) < 4 or customer_id in has_open or by_customer.get(customer_id, 0) <= 0:
            continue
        gaps = [(b - a).days for a, b in zip(days, days[1:])]
        usual = int(sum(gaps) / len(gaps) + 0.5)
        since = (AS_OF - days[-1]).days
        if since >= 1.5 * usual and since >= 30:
            expected[customers[customer_id]["customer_name"]] = since
    got = {r["customer_name"]: r["days_since_last_order"] for r in sql["reorder_watchlist"]["rows"]}
    ok = expected == got
    checks.append(ok)
    print(f"{'ok  ' if ok else 'FAIL'} reorder list: python found {len(expected)} customers | sql {len(got)}")
    if not ok:
        print("   only in python:", sorted(set(expected) - set(got))[:5])
        print("   only in sql:", sorted(set(got) - set(expected))[:5])

    print(f"\n{sum(checks)} of {len(checks)} checks passed")
    sys.exit(0 if all(checks) else 1)


if __name__ == "__main__":
    main()
