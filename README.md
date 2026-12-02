# Sales dashboard built on SQL

A sales dashboard where every number comes from a SQL query you can read.

**Live dashboard: https://tdp-dev.github.io/sales-dashboard-sql/**

![The dashboard: headline numbers and a revenue trend chart](docs/screenshot.png)

## What it is

At work I keep track of customers, quotes, invoices and sample requests, and build the reports
people use to follow sales and spot customers who are due to reorder. This project is that kind
of reporting, rebuilt from scratch with made-up data so it can be public.

It has three parts:

1. **A small sales database** (SQLite) for a made-up flooring distributor: 420 customers,
   about 7,300 quotes and 4,400 invoices over 26 months.
2. **Seven SQL queries**, one per business question.
3. **A web page** that draws the results and lets you open the SQL behind each chart.

The SQL does all the math. The page only formats the results and draws them.

## The questions it answers

| Question | Query | SQL worth a look |
|---|---|---|
| How did the last 12 months compare with the 12 before? | [01_headline_numbers.sql](sql/queries/01_headline_numbers.sql) | CTEs, `CASE` to split two periods |
| How is revenue trending? | [02_monthly_revenue.sql](sql/queries/02_monthly_revenue.sql) | `LAG(revenue, 12)` for the same month last year |
| Who is selling the most? | [03_salespeople.sql](sql/queries/03_salespeople.sql) | `RANK()`, share of total with `SUM() OVER ()` |
| What are customers buying? | [04_product_categories.sql](sql/queries/04_product_categories.sql) | Window function over a grouped total |
| Who are the biggest customers? | [05_top_customers.sql](sql/queries/05_top_customers.sql) | Running total with `SUM() OVER (ORDER BY ...)` |
| Do samples help win quotes? | [06_samples_and_win_rate.sql](sql/queries/06_samples_and_win_rate.sql) | Correlated `EXISTS` on a 30-day window |
| Who is overdue for an order? | [07_reorder_watchlist.sql](sql/queries/07_reorder_watchlist.sql) | `LAG()` per customer to find each one's usual gap between orders |

The reorder list is my favorite. It works out how often each customer normally orders, then
flags the ones who have gone at least one and a half times that long without ordering, biggest
accounts first. It skips anyone who already has a quote open.

## The data

```mermaid
erDiagram
    salespeople ||--o{ customers : "looks after"
    customers ||--o{ quotes : "receives"
    salespeople ||--o{ quotes : "writes"
    quotes ||--|{ quote_lines : "has"
    products ||--o{ quote_lines : "appears on"
    quotes ||--o| invoices : "billed by, if won"
    customers ||--o{ sample_requests : "asks for"
    products ||--o{ sample_requests : "sampled"
```

A quote goes to a customer. If the customer says yes, the quote is billed with an invoice, and
an invoice is what counts as an order. Table definitions are in [sql/schema.sql](sql/schema.sql),
and three shared views are in [sql/views.sql](sql/views.sql).

**All of it is sample data.** Larkfield Surfaces, its salespeople and its customers do not
exist. [scripts/generate_data.py](scripts/generate_data.py) creates the CSV files in `data/`
using a fixed random seed, with a few patterns built in on purpose so the queries have
something to find: sales are seasonal, salespeople close at different rates, samples help some
products more than others, and some customers go quiet.

## Run it yourself

You only need Python 3. There is nothing to install.

```bash
python build.py                  # load the CSVs into sales.db, run the queries, write data.js
python tests/check_numbers.py    # check the SQL against a second calculation
```

Then open `index.html` in a browser. To explore the database directly:

```bash
sqlite3 sales.db < sql/queries/07_reorder_watchlist.sql
```

## How I know the numbers are right

[tests/check_numbers.py](tests/check_numbers.py) never touches the database. It reads the CSV
files and works out the same numbers again in plain Python, then compares them with the SQL
results: revenue, orders, win rates, every month, every salesperson, every category, and the
full reorder list. All 54 checks pass. If a join double-counted rows or a date window were off
by a day, the two would disagree.

## What is in the repo

```
index.html, styles.css, app.js   the dashboard page (no libraries)
data.js                          query results, written by build.py
build.py                         builds the database and runs the queries
sql/schema.sql, sql/views.sql    tables and shared views
sql/queries/                     one file per question
data/                            sample data as CSV
scripts/generate_data.py         creates the sample data
tests/check_numbers.py           independent check of the SQL
```

## Built with

SQLite, Python (standard library only), and plain HTML, CSS and JavaScript. The charts are
drawn by hand in SVG and CSS. I built this with Claude as a coding partner.

More of my work: [tdp-dev.github.io](https://tdp-dev.github.io)
