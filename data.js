// Made by build.py. Do not edit by hand.
window.DASHBOARD = {
 "as_of": "2026-11-30",
 "row_counts": {
  "salespeople": 6,
  "customers": 420,
  "products": 28,
  "quotes": 7299,
  "quote_lines": 17355,
  "invoices": 4384,
  "sample_requests": 1858
 },
 "queries": {
  "headline_numbers": {
   "file": "sql/queries/01_headline_numbers.sql",
   "sql": "-- Headline numbers: the latest 12 months next to the 12 months before.\nWITH orders AS (\n    SELECT\n        CASE WHEN r.invoice_date > p.current_start THEN 'current' ELSE 'prior' END AS period,\n        r.revenue\n    FROM invoice_revenue AS r\n    CROSS JOIN report_periods AS p\n    WHERE r.invoice_date > p.prior_start\n      AND r.invoice_date <= p.as_of\n),\norder_stats AS (\n    SELECT\n        period,\n        ROUND(SUM(revenue), 2) AS revenue,\n        COUNT(*)               AS orders,\n        ROUND(AVG(revenue), 2) AS average_order\n    FROM orders\n    GROUP BY period\n),\nquote_stats AS (\n    -- Win rate only counts quotes with an answer. Open quotes are left out.\n    SELECT\n        CASE WHEN q.quote_date > p.current_start THEN 'current' ELSE 'prior' END AS period,\n        COUNT(*)                                             AS quotes_decided,\n        SUM(CASE WHEN q.status = 'Won' THEN 1 ELSE 0 END)    AS quotes_won\n    FROM quotes AS q\n    CROSS JOIN report_periods AS p\n    WHERE q.status IN ('Won', 'Lost')\n      AND q.quote_date > p.prior_start\n      AND q.quote_date <= p.as_of\n    GROUP BY period\n)\nSELECT\n    o.period,\n    o.revenue,\n    o.orders,\n    o.average_order,\n    q.quotes_decided,\n    q.quotes_won,\n    ROUND(100.0 * q.quotes_won / q.quotes_decided, 1) AS win_rate_pct\nFROM order_stats AS o\nJOIN quote_stats AS q ON q.period = o.period\nORDER BY o.period;",
   "rows": [
    {
     "period": "current",
     "revenue": 11733255.92,
     "orders": 2066,
     "average_order": 5679.21,
     "quotes_decided": 3301,
     "quotes_won": 2016,
     "win_rate_pct": 61.1
    },
    {
     "period": "prior",
     "revenue": 10837960.42,
     "orders": 2031,
     "average_order": 5336.27,
     "quotes_decided": 3347,
     "quotes_won": 2016,
     "win_rate_pct": 60.2
    }
   ]
  },
  "monthly_revenue": {
   "file": "sql/queries/02_monthly_revenue.sql",
   "sql": "-- Revenue by month for the latest 12 months, with the same month a year earlier.\nWITH monthly AS (\n    SELECT\n        STRFTIME('%Y-%m', invoice_date) AS month,\n        ROUND(SUM(revenue), 2)          AS revenue,\n        COUNT(*)                        AS orders\n    FROM invoice_revenue\n    GROUP BY month\n),\nwith_last_year AS (\n    SELECT\n        month,\n        revenue,\n        orders,\n        LAG(revenue, 12) OVER (ORDER BY month) AS revenue_year_ago\n    FROM monthly\n)\nSELECT\n    month,\n    revenue,\n    orders,\n    revenue_year_ago,\n    ROUND(100.0 * (revenue - revenue_year_ago) / revenue_year_ago, 1) AS change_pct\nFROM with_last_year\nWHERE month > (SELECT STRFTIME('%Y-%m', current_start) FROM report_periods)\nORDER BY month;",
   "rows": [
    {
     "month": "2025-12",
     "revenue": 792707.69,
     "orders": 148,
     "revenue_year_ago": 805443.07,
     "change_pct": -1.6
    },
    {
     "month": "2026-01",
     "revenue": 939959.11,
     "orders": 148,
     "revenue_year_ago": 803411.3,
     "change_pct": 17.0
    },
    {
     "month": "2026-02",
     "revenue": 740452.09,
     "orders": 127,
     "revenue_year_ago": 527465.03,
     "change_pct": 40.4
    },
    {
     "month": "2026-03",
     "revenue": 732319.09,
     "orders": 142,
     "revenue_year_ago": 804517.59,
     "change_pct": -9.0
    },
    {
     "month": "2026-04",
     "revenue": 884158.94,
     "orders": 162,
     "revenue_year_ago": 779263.68,
     "change_pct": 13.5
    },
    {
     "month": "2026-05",
     "revenue": 1164315.34,
     "orders": 202,
     "revenue_year_ago": 931226.12,
     "change_pct": 25.0
    },
    {
     "month": "2026-06",
     "revenue": 1111370.63,
     "orders": 197,
     "revenue_year_ago": 1044871.24,
     "change_pct": 6.4
    },
    {
     "month": "2026-07",
     "revenue": 1186641.01,
     "orders": 206,
     "revenue_year_ago": 1036852.65,
     "change_pct": 14.4
    },
    {
     "month": "2026-08",
     "revenue": 1152358.61,
     "orders": 205,
     "revenue_year_ago": 1004461.57,
     "change_pct": 14.7
    },
    {
     "month": "2026-09",
     "revenue": 1054153.04,
     "orders": 179,
     "revenue_year_ago": 1036919.49,
     "change_pct": 1.7
    },
    {
     "month": "2026-10",
     "revenue": 1063011.45,
     "orders": 189,
     "revenue_year_ago": 1150293.02,
     "change_pct": -7.6
    },
    {
     "month": "2026-11",
     "revenue": 911808.92,
     "orders": 161,
     "revenue_year_ago": 913235.66,
     "change_pct": -0.2
    }
   ]
  },
  "salespeople": {
   "file": "sql/queries/03_salespeople.sql",
   "sql": "-- Each salesperson's last 12 months: revenue, orders, and how many quotes they win.\nWITH revenue_by_rep AS (\n    SELECT\n        r.salesperson_id,\n        ROUND(SUM(r.revenue), 2) AS revenue,\n        COUNT(*)                 AS orders\n    FROM invoice_revenue AS r\n    CROSS JOIN report_periods AS p\n    WHERE r.invoice_date > p.current_start\n      AND r.invoice_date <= p.as_of\n    GROUP BY r.salesperson_id\n),\nquotes_by_rep AS (\n    SELECT\n        q.salesperson_id,\n        COUNT(*)                                          AS quotes_decided,\n        SUM(CASE WHEN q.status = 'Won' THEN 1 ELSE 0 END) AS quotes_won\n    FROM quotes AS q\n    CROSS JOIN report_periods AS p\n    WHERE q.status IN ('Won', 'Lost')\n      AND q.quote_date > p.current_start\n      AND q.quote_date <= p.as_of\n    GROUP BY q.salesperson_id\n)\nSELECT\n    RANK() OVER (ORDER BY rr.revenue DESC)                       AS revenue_rank,\n    s.salesperson_name,\n    s.region,\n    rr.revenue,\n    ROUND(100.0 * rr.revenue / SUM(rr.revenue) OVER (), 1)       AS share_pct,\n    rr.orders,\n    qr.quotes_decided,\n    ROUND(100.0 * qr.quotes_won / qr.quotes_decided, 1)          AS win_rate_pct\nFROM salespeople AS s\nJOIN revenue_by_rep AS rr ON rr.salesperson_id = s.salesperson_id\nJOIN quotes_by_rep AS qr ON qr.salesperson_id = s.salesperson_id\nORDER BY rr.revenue DESC;",
   "rows": [
    {
     "revenue_rank": 1,
     "salesperson_name": "Dana Whitaker",
     "region": "New England",
     "revenue": 2893621.66,
     "share_pct": 24.7,
     "orders": 497,
     "quotes_decided": 713,
     "win_rate_pct": 67.7
    },
    {
     "revenue_rank": 2,
     "salesperson_name": "Marcus Lee",
     "region": "New York and New Jersey",
     "revenue": 2531112.71,
     "share_pct": 21.6,
     "orders": 429,
     "quotes_decided": 700,
     "win_rate_pct": 60.0
    },
    {
     "revenue_rank": 3,
     "salesperson_name": "Priya Nair",
     "region": "Mid-Atlantic",
     "revenue": 1845706.55,
     "share_pct": 15.7,
     "orders": 362,
     "quotes_decided": 559,
     "win_rate_pct": 63.5
    },
    {
     "revenue_rank": 4,
     "salesperson_name": "Tom Becker",
     "region": "Mountain and West",
     "revenue": 1532374.16,
     "share_pct": 13.1,
     "orders": 233,
     "quotes_decided": 445,
     "win_rate_pct": 51.7
    },
    {
     "revenue_rank": 5,
     "salesperson_name": "Elena Ruiz",
     "region": "Midwest",
     "revenue": 1479572.05,
     "share_pct": 12.6,
     "orders": 291,
     "quotes_decided": 450,
     "win_rate_pct": 61.8
    },
    {
     "revenue_rank": 6,
     "salesperson_name": "Sam Okafor",
     "region": "Southeast",
     "revenue": 1450868.79,
     "share_pct": 12.4,
     "orders": 254,
     "quotes_decided": 434,
     "win_rate_pct": 57.6
    }
   ]
  },
  "product_categories": {
   "file": "sql/queries/04_product_categories.sql",
   "sql": "-- Revenue by product category for the last 12 months, and each category's share.\nSELECT\n    pr.category,\n    ROUND(SUM(ql.quantity * ql.unit_price), 2) AS revenue,\n    ROUND(100.0 * SUM(ql.quantity * ql.unit_price)\n          / SUM(SUM(ql.quantity * ql.unit_price)) OVER (), 1) AS share_pct,\n    COUNT(DISTINCT i.invoice_id)               AS orders\nFROM invoices AS i\nJOIN quote_lines AS ql ON ql.quote_id = i.quote_id\nJOIN products AS pr ON pr.product_id = ql.product_id\nCROSS JOIN report_periods AS p\nWHERE i.invoice_date > p.current_start\n  AND i.invoice_date <= p.as_of\nGROUP BY pr.category\nORDER BY revenue DESC;",
   "rows": [
    {
     "category": "Natural Stone",
     "revenue": 4001495.4,
     "share_pct": 34.1,
     "orders": 693
    },
    {
     "category": "Hardwood",
     "revenue": 2929721.4,
     "share_pct": 25.0,
     "orders": 748
    },
    {
     "category": "Porcelain Tile",
     "revenue": 2100851.2,
     "share_pct": 17.9,
     "orders": 696
    },
    {
     "category": "Setting Materials",
     "revenue": 1518269.02,
     "share_pct": 12.9,
     "orders": 890
    },
    {
     "category": "Luxury Vinyl",
     "revenue": 1182918.9,
     "share_pct": 10.1,
     "orders": 703
    }
   ]
  },
  "top_customers": {
   "file": "sql/queries/05_top_customers.sql",
   "sql": "-- The ten biggest customers of the last 12 months and how much of total revenue they add up to.\nWITH customer_revenue AS (\n    SELECT\n        r.customer_id,\n        ROUND(SUM(r.revenue), 2) AS revenue,\n        COUNT(*)                 AS orders\n    FROM invoice_revenue AS r\n    CROSS JOIN report_periods AS p\n    WHERE r.invoice_date > p.current_start\n      AND r.invoice_date <= p.as_of\n    GROUP BY r.customer_id\n),\nranked AS (\n    SELECT\n        ROW_NUMBER() OVER (ORDER BY revenue DESC)                              AS revenue_rank,\n        customer_id,\n        revenue,\n        orders,\n        ROUND(100.0 * revenue / SUM(revenue) OVER (), 1)                       AS share_pct,\n        ROUND(100.0 * SUM(revenue) OVER (ORDER BY revenue DESC)\n              / SUM(revenue) OVER (), 1)                                       AS running_share_pct\n    FROM customer_revenue\n)\nSELECT\n    k.revenue_rank,\n    c.customer_name,\n    c.customer_type,\n    c.state,\n    s.salesperson_name,\n    k.revenue,\n    k.orders,\n    k.share_pct,\n    k.running_share_pct\nFROM ranked AS k\nJOIN customers AS c ON c.customer_id = k.customer_id\nJOIN salespeople AS s ON s.salesperson_id = c.salesperson_id\nWHERE k.revenue_rank <= 10\nORDER BY k.revenue_rank;",
   "rows": [
    {
     "revenue_rank": 1,
     "customer_name": "Granite Hill Tile Shop",
     "customer_type": "Dealer",
     "state": "NJ",
     "salesperson_name": "Marcus Lee",
     "revenue": 390348.13,
     "orders": 15,
     "share_pct": 3.3,
     "running_share_pct": 3.3
    },
    {
     "revenue_rank": 2,
     "customer_name": "Juniper Floors",
     "customer_type": "Dealer",
     "state": "CO",
     "salesperson_name": "Tom Becker",
     "revenue": 177460.01,
     "orders": 14,
     "share_pct": 1.5,
     "running_share_pct": 4.8
    },
    {
     "revenue_rank": 3,
     "customer_name": "Whitcombe Tile Shop",
     "customer_type": "Dealer",
     "state": "MA",
     "salesperson_name": "Dana Whitaker",
     "revenue": 145849.14,
     "orders": 14,
     "share_pct": 1.2,
     "running_share_pct": 6.1
    },
    {
     "revenue_rank": 4,
     "customer_name": "Union Square Flooring",
     "customer_type": "Dealer",
     "state": "CO",
     "salesperson_name": "Tom Becker",
     "revenue": 143718.83,
     "orders": 9,
     "share_pct": 1.2,
     "running_share_pct": 7.3
    },
    {
     "revenue_rank": 5,
     "customer_name": "Redfern Floor Center",
     "customer_type": "Dealer",
     "state": "CO",
     "salesperson_name": "Tom Becker",
     "revenue": 134910.18,
     "orders": 13,
     "share_pct": 1.1,
     "running_share_pct": 8.5
    },
    {
     "revenue_rank": 6,
     "customer_name": "Sterling Floors",
     "customer_type": "Dealer",
     "state": "VA",
     "salesperson_name": "Priya Nair",
     "revenue": 118827.35,
     "orders": 7,
     "share_pct": 1.0,
     "running_share_pct": 9.5
    },
    {
     "revenue_rank": 7,
     "customer_name": "Cedar Point Flooring Supply",
     "customer_type": "Dealer",
     "state": "UT",
     "salesperson_name": "Tom Becker",
     "revenue": 118662.24,
     "orders": 13,
     "share_pct": 1.0,
     "running_share_pct": 10.5
    },
    {
     "revenue_rank": 8,
     "customer_name": "Foundry Flooring",
     "customer_type": "Dealer",
     "state": "VA",
     "salesperson_name": "Priya Nair",
     "revenue": 112401.52,
     "orders": 8,
     "share_pct": 1.0,
     "running_share_pct": 11.4
    },
    {
     "revenue_rank": 9,
     "customer_name": "Bayside Builders",
     "customer_type": "Builder",
     "state": "CT",
     "salesperson_name": "Dana Whitaker",
     "revenue": 111843.41,
     "orders": 7,
     "share_pct": 1.0,
     "running_share_pct": 12.4
    },
    {
     "revenue_rank": 10,
     "customer_name": "Greenway Construction",
     "customer_type": "Builder",
     "state": "VA",
     "salesperson_name": "Priya Nair",
     "revenue": 107641.9,
     "orders": 6,
     "share_pct": 0.9,
     "running_share_pct": 13.3
    }
   ]
  },
  "samples_and_win_rate": {
   "file": "sql/queries/06_samples_and_win_rate.sql",
   "sql": "-- Do samples help win quotes? For each category, compare the win rate of quotes where the\n-- customer asked for a sample in that category during the 30 days before the quote,\n-- against quotes where they did not. Setting materials are left out: nobody samples grout.\nWITH quote_categories AS (\n    -- One row per quote and category on it. Only quotes with an answer, from the last 12 months.\n    SELECT DISTINCT\n        q.quote_id,\n        q.customer_id,\n        q.quote_date,\n        q.status,\n        pr.category\n    FROM quotes AS q\n    JOIN quote_lines AS ql ON ql.quote_id = q.quote_id\n    JOIN products AS pr ON pr.product_id = ql.product_id\n    CROSS JOIN report_periods AS p\n    WHERE q.status IN ('Won', 'Lost')\n      AND q.quote_date > p.current_start\n      AND q.quote_date <= p.as_of\n      AND pr.category <> 'Setting Materials'\n),\nflagged AS (\n    SELECT\n        qc.category,\n        CASE WHEN qc.status = 'Won' THEN 1 ELSE 0 END AS won,\n        EXISTS (\n            SELECT 1\n            FROM sample_requests AS sr\n            JOIN products AS sp ON sp.product_id = sr.product_id\n            WHERE sr.customer_id = qc.customer_id\n              AND sp.category = qc.category\n              AND sr.request_date < qc.quote_date\n              AND sr.request_date >= DATE(qc.quote_date, '-30 days')\n        ) AS had_sample\n    FROM quote_categories AS qc\n),\nrates AS (\n    SELECT\n        category,\n        SUM(had_sample)                                            AS quotes_with_sample,\n        ROUND(100.0 * SUM(won * had_sample) / SUM(had_sample), 1)  AS win_rate_with_sample_pct,\n        SUM(1 - had_sample)                                        AS quotes_without_sample,\n        ROUND(100.0 * SUM(won * (1 - had_sample)) / SUM(1 - had_sample), 1) AS win_rate_without_sample_pct\n    FROM flagged\n    GROUP BY category\n)\nSELECT\n    *,\n    ROUND(win_rate_with_sample_pct - win_rate_without_sample_pct, 1) AS lift_points\nFROM rates\nORDER BY lift_points DESC;",
   "rows": [
    {
     "category": "Natural Stone",
     "quotes_with_sample": 199,
     "win_rate_with_sample_pct": 75.9,
     "quotes_without_sample": 873,
     "win_rate_without_sample_pct": 61.3,
     "lift_points": 14.6
    },
    {
     "category": "Hardwood",
     "quotes_with_sample": 235,
     "win_rate_with_sample_pct": 73.2,
     "quotes_without_sample": 925,
     "win_rate_without_sample_pct": 60.2,
     "lift_points": 13.0
    },
    {
     "category": "Luxury Vinyl",
     "quotes_with_sample": 223,
     "win_rate_with_sample_pct": 70.4,
     "quotes_without_sample": 897,
     "win_rate_without_sample_pct": 58.8,
     "lift_points": 11.6
    },
    {
     "category": "Porcelain Tile",
     "quotes_with_sample": 218,
     "win_rate_with_sample_pct": 62.4,
     "quotes_without_sample": 928,
     "win_rate_without_sample_pct": 58.5,
     "lift_points": 3.9
    }
   ]
  },
  "reorder_watchlist": {
   "file": "sql/queries/07_reorder_watchlist.sql",
   "sql": "-- Customers who are overdue for an order.\n-- Work out each customer's usual number of days between orders, then flag the ones who have\n-- gone at least 1.5 times that long without ordering. Biggest accounts first.\nWITH order_days AS (\n    -- A customer can have two invoices on one day. Count that as one order day.\n    SELECT DISTINCT customer_id, invoice_date\n    FROM invoice_revenue\n),\ngaps AS (\n    SELECT\n        customer_id,\n        invoice_date,\n        JULIANDAY(invoice_date)\n            - JULIANDAY(LAG(invoice_date) OVER (PARTITION BY customer_id ORDER BY invoice_date)) AS days_since_previous\n    FROM order_days\n),\nhabits AS (\n    SELECT\n        customer_id,\n        COUNT(*)                        AS order_days,\n        ROUND(AVG(days_since_previous)) AS usual_gap_days,\n        MAX(invoice_date)               AS last_order_date\n    FROM gaps\n    GROUP BY customer_id\n    HAVING COUNT(*) >= 4               -- need a few orders before a \"usual gap\" means anything\n),\nrecent_revenue AS (\n    SELECT\n        r.customer_id,\n        ROUND(SUM(r.revenue), 2) AS revenue_12m\n    FROM invoice_revenue AS r\n    CROSS JOIN report_periods AS p\n    WHERE r.invoice_date > p.current_start\n      AND r.invoice_date <= p.as_of\n    GROUP BY r.customer_id\n)\nSELECT\n    c.customer_name,\n    c.customer_type,\n    s.salesperson_name,\n    h.usual_gap_days,\n    h.last_order_date,\n    CAST(JULIANDAY(p.as_of) - JULIANDAY(h.last_order_date) AS INTEGER) AS days_since_last_order,\n    rr.revenue_12m\nFROM habits AS h\nJOIN customers AS c ON c.customer_id = h.customer_id\nJOIN salespeople AS s ON s.salesperson_id = c.salesperson_id\nJOIN recent_revenue AS rr ON rr.customer_id = h.customer_id\nCROSS JOIN report_periods AS p\nWHERE JULIANDAY(p.as_of) - JULIANDAY(h.last_order_date) >= 1.5 * h.usual_gap_days\n  AND JULIANDAY(p.as_of) - JULIANDAY(h.last_order_date) >= 30\n  -- Skip customers with a quote still open. They are already in a conversation with us.\n  AND NOT EXISTS (\n      SELECT 1 FROM quotes AS q\n      WHERE q.customer_id = h.customer_id AND q.status = 'Open'\n  )\nORDER BY rr.revenue_12m DESC;",
   "rows": [
    {
     "customer_name": "Ivy Lane Homes",
     "customer_type": "Builder",
     "salesperson_name": "Sam Okafor",
     "usual_gap_days": 57.0,
     "last_order_date": "2026-08-12",
     "days_since_last_order": 110,
     "revenue_12m": 101521.76
    },
    {
     "customer_name": "Birchwood Tile Shop",
     "customer_type": "Dealer",
     "salesperson_name": "Tom Becker",
     "usual_gap_days": 29.0,
     "last_order_date": "2026-10-14",
     "days_since_last_order": 47,
     "revenue_12m": 90033.79
    },
    {
     "customer_name": "Eastlake Builders",
     "customer_type": "Builder",
     "salesperson_name": "Dana Whitaker",
     "usual_gap_days": 44.0,
     "last_order_date": "2026-08-12",
     "days_since_last_order": 110,
     "revenue_12m": 76147.24
    },
    {
     "customer_name": "Meadowlark Tile and Stone",
     "customer_type": "Dealer",
     "salesperson_name": "Marcus Lee",
     "usual_gap_days": 55.0,
     "last_order_date": "2026-09-05",
     "days_since_last_order": 86,
     "revenue_12m": 75677.04
    },
    {
     "customer_name": "Redfern Homes",
     "customer_type": "Builder",
     "salesperson_name": "Tom Becker",
     "usual_gap_days": 44.0,
     "last_order_date": "2026-09-17",
     "days_since_last_order": 74,
     "revenue_12m": 74822.1
    },
    {
     "customer_name": "Valley Forge Tile and Stone",
     "customer_type": "Dealer",
     "salesperson_name": "Marcus Lee",
     "usual_gap_days": 47.0,
     "last_order_date": "2026-09-16",
     "days_since_last_order": 75,
     "revenue_12m": 67581.44
    },
    {
     "customer_name": "Upland Flooring Supply",
     "customer_type": "Dealer",
     "salesperson_name": "Priya Nair",
     "usual_gap_days": 27.0,
     "last_order_date": "2026-09-23",
     "days_since_last_order": 68,
     "revenue_12m": 52230.02
    },
    {
     "customer_name": "Hartwell Flooring",
     "customer_type": "Dealer",
     "salesperson_name": "Sam Okafor",
     "usual_gap_days": 34.0,
     "last_order_date": "2026-09-23",
     "days_since_last_order": 68,
     "revenue_12m": 45769.7
    },
    {
     "customer_name": "Goldfinch Builders",
     "customer_type": "Builder",
     "salesperson_name": "Priya Nair",
     "usual_gap_days": 84.0,
     "last_order_date": "2026-07-22",
     "days_since_last_order": 131,
     "revenue_12m": 38646.58
    },
    {
     "customer_name": "Crestline Renovations",
     "customer_type": "Contractor",
     "salesperson_name": "Sam Okafor",
     "usual_gap_days": 77.0,
     "last_order_date": "2026-07-04",
     "days_since_last_order": 149,
     "revenue_12m": 35475.9
    },
    {
     "customer_name": "Greenway Floor Center",
     "customer_type": "Dealer",
     "salesperson_name": "Dana Whitaker",
     "usual_gap_days": 32.0,
     "last_order_date": "2026-06-24",
     "days_since_last_order": 159,
     "revenue_12m": 33264.06
    },
    {
     "customer_name": "Evergreen Remodeling",
     "customer_type": "Contractor",
     "salesperson_name": "Priya Nair",
     "usual_gap_days": 40.0,
     "last_order_date": "2026-08-01",
     "days_since_last_order": 121,
     "revenue_12m": 31188.93
    },
    {
     "customer_name": "Foundry Tile and Stone",
     "customer_type": "Dealer",
     "salesperson_name": "Marcus Lee",
     "usual_gap_days": 39.0,
     "last_order_date": "2026-07-24",
     "days_since_last_order": 129,
     "revenue_12m": 27089.84
    },
    {
     "customer_name": "Keystone Tile and Stone",
     "customer_type": "Dealer",
     "salesperson_name": "Priya Nair",
     "usual_gap_days": 39.0,
     "last_order_date": "2026-09-28",
     "days_since_last_order": 63,
     "revenue_12m": 26756.95
    },
    {
     "customer_name": "Ivy Lane Floor Center",
     "customer_type": "Dealer",
     "salesperson_name": "Priya Nair",
     "usual_gap_days": 56.0,
     "last_order_date": "2026-07-07",
     "days_since_last_order": 146,
     "revenue_12m": 26345.96
    },
    {
     "customer_name": "Granite Hill Flooring Supply",
     "customer_type": "Dealer",
     "salesperson_name": "Dana Whitaker",
     "usual_gap_days": 30.0,
     "last_order_date": "2026-10-04",
     "days_since_last_order": 57,
     "revenue_12m": 23924.54
    },
    {
     "customer_name": "Glenmoor Homes",
     "customer_type": "Builder",
     "salesperson_name": "Sam Okafor",
     "usual_gap_days": 77.0,
     "last_order_date": "2026-06-25",
     "days_since_last_order": 158,
     "revenue_12m": 21720.12
    },
    {
     "customer_name": "Sagewood Kitchen and Bath",
     "customer_type": "Contractor",
     "salesperson_name": "Sam Okafor",
     "usual_gap_days": 72.0,
     "last_order_date": "2026-03-17",
     "days_since_last_order": 258,
     "revenue_12m": 19638.85
    },
    {
     "customer_name": "Pembroke Flooring Installers",
     "customer_type": "Contractor",
     "salesperson_name": "Elena Ruiz",
     "usual_gap_days": 55.0,
     "last_order_date": "2026-08-22",
     "days_since_last_order": 100,
     "revenue_12m": 18152.26
    },
    {
     "customer_name": "Ashford Remodeling",
     "customer_type": "Contractor",
     "salesperson_name": "Dana Whitaker",
     "usual_gap_days": 94.0,
     "last_order_date": "2026-06-19",
     "days_since_last_order": 164,
     "revenue_12m": 17851.52
    },
    {
     "customer_name": "Westfield Interiors",
     "customer_type": "Designer",
     "salesperson_name": "Elena Ruiz",
     "usual_gap_days": 77.0,
     "last_order_date": "2026-04-25",
     "days_since_last_order": 219,
     "revenue_12m": 17495.75
    },
    {
     "customer_name": "Sterling Remodeling",
     "customer_type": "Contractor",
     "salesperson_name": "Sam Okafor",
     "usual_gap_days": 103.0,
     "last_order_date": "2026-05-22",
     "days_since_last_order": 192,
     "revenue_12m": 17237.39
    },
    {
     "customer_name": "Keystone Flooring Installers",
     "customer_type": "Contractor",
     "salesperson_name": "Dana Whitaker",
     "usual_gap_days": 48.0,
     "last_order_date": "2025-12-18",
     "days_since_last_order": 347,
     "revenue_12m": 16933.4
    },
    {
     "customer_name": "Foundry Kitchen and Bath",
     "customer_type": "Contractor",
     "salesperson_name": "Dana Whitaker",
     "usual_gap_days": 41.0,
     "last_order_date": "2026-06-28",
     "days_since_last_order": 155,
     "revenue_12m": 16876.82
    },
    {
     "customer_name": "Nautilus Tile Shop",
     "customer_type": "Dealer",
     "salesperson_name": "Dana Whitaker",
     "usual_gap_days": 36.0,
     "last_order_date": "2026-02-03",
     "days_since_last_order": 300,
     "revenue_12m": 16524.7
    },
    {
     "customer_name": "Maple Hollow Flooring Installers",
     "customer_type": "Contractor",
     "salesperson_name": "Marcus Lee",
     "usual_gap_days": 59.0,
     "last_order_date": "2026-07-15",
     "days_since_last_order": 138,
     "revenue_12m": 16323.12
    },
    {
     "customer_name": "Quarry Lane Floor Center",
     "customer_type": "Dealer",
     "salesperson_name": "Marcus Lee",
     "usual_gap_days": 64.0,
     "last_order_date": "2026-07-06",
     "days_since_last_order": 147,
     "revenue_12m": 15552.08
    },
    {
     "customer_name": "Union Square Construction",
     "customer_type": "Builder",
     "salesperson_name": "Priya Nair",
     "usual_gap_days": 68.0,
     "last_order_date": "2026-05-21",
     "days_since_last_order": 193,
     "revenue_12m": 11884.67
    },
    {
     "customer_name": "Bayside Floors",
     "customer_type": "Dealer",
     "salesperson_name": "Elena Ruiz",
     "usual_gap_days": 38.0,
     "last_order_date": "2026-03-16",
     "days_since_last_order": 259,
     "revenue_12m": 11866.7
    },
    {
     "customer_name": "Dunmore Interior Design",
     "customer_type": "Designer",
     "salesperson_name": "Priya Nair",
     "usual_gap_days": 58.0,
     "last_order_date": "2026-02-06",
     "days_since_last_order": 297,
     "revenue_12m": 11473.0
    },
    {
     "customer_name": "Quarry Lane Homes",
     "customer_type": "Builder",
     "salesperson_name": "Dana Whitaker",
     "usual_gap_days": 106.0,
     "last_order_date": "2026-06-03",
     "days_since_last_order": 180,
     "revenue_12m": 11451.68
    },
    {
     "customer_name": "Meadowlark Floors",
     "customer_type": "Dealer",
     "salesperson_name": "Dana Whitaker",
     "usual_gap_days": 70.0,
     "last_order_date": "2026-07-15",
     "days_since_last_order": 138,
     "revenue_12m": 11152.36
    },
    {
     "customer_name": "Elmwood Flooring Installers",
     "customer_type": "Contractor",
     "salesperson_name": "Tom Becker",
     "usual_gap_days": 67.0,
     "last_order_date": "2026-05-26",
     "days_since_last_order": 188,
     "revenue_12m": 10979.2
    },
    {
     "customer_name": "Copper Ridge Interiors",
     "customer_type": "Designer",
     "salesperson_name": "Marcus Lee",
     "usual_gap_days": 113.0,
     "last_order_date": "2026-05-20",
     "days_since_last_order": 194,
     "revenue_12m": 10544.36
    },
    {
     "customer_name": "Kingsley Remodeling",
     "customer_type": "Contractor",
     "salesperson_name": "Marcus Lee",
     "usual_gap_days": 144.0,
     "last_order_date": "2025-12-24",
     "days_since_last_order": 341,
     "revenue_12m": 9492.42
    },
    {
     "customer_name": "Thornbury Builders",
     "customer_type": "Builder",
     "salesperson_name": "Priya Nair",
     "usual_gap_days": 66.0,
     "last_order_date": "2026-02-11",
     "days_since_last_order": 292,
     "revenue_12m": 9401.5
    },
    {
     "customer_name": "Dunmore Tile Shop",
     "customer_type": "Dealer",
     "salesperson_name": "Marcus Lee",
     "usual_gap_days": 36.0,
     "last_order_date": "2026-04-20",
     "days_since_last_order": 224,
     "revenue_12m": 9360.2
    },
    {
     "customer_name": "Riverbend Tile and Stone",
     "customer_type": "Dealer",
     "salesperson_name": "Elena Ruiz",
     "usual_gap_days": 69.0,
     "last_order_date": "2026-04-11",
     "days_since_last_order": 233,
     "revenue_12m": 8720.89
    },
    {
     "customer_name": "Goldfinch Kitchen and Bath",
     "customer_type": "Contractor",
     "salesperson_name": "Sam Okafor",
     "usual_gap_days": 130.0,
     "last_order_date": "2026-05-17",
     "days_since_last_order": 197,
     "revenue_12m": 8321.0
    },
    {
     "customer_name": "Copper Ridge Floors",
     "customer_type": "Dealer",
     "salesperson_name": "Elena Ruiz",
     "usual_gap_days": 37.0,
     "last_order_date": "2026-01-18",
     "days_since_last_order": 316,
     "revenue_12m": 7792.57
    },
    {
     "customer_name": "Dunmore Renovations",
     "customer_type": "Contractor",
     "salesperson_name": "Elena Ruiz",
     "usual_gap_days": 84.0,
     "last_order_date": "2026-07-16",
     "days_since_last_order": 137,
     "revenue_12m": 7738.9
    },
    {
     "customer_name": "Lighthouse Floor Center",
     "customer_type": "Dealer",
     "salesperson_name": "Dana Whitaker",
     "usual_gap_days": 28.0,
     "last_order_date": "2026-05-17",
     "days_since_last_order": 197,
     "revenue_12m": 7688.23
    },
    {
     "customer_name": "Fairhaven Floor Center",
     "customer_type": "Dealer",
     "salesperson_name": "Sam Okafor",
     "usual_gap_days": 44.0,
     "last_order_date": "2026-01-27",
     "days_since_last_order": 307,
     "revenue_12m": 6460.8
    },
    {
     "customer_name": "Upland Flooring Installers",
     "customer_type": "Contractor",
     "salesperson_name": "Dana Whitaker",
     "usual_gap_days": 81.0,
     "last_order_date": "2026-07-07",
     "days_since_last_order": 146,
     "revenue_12m": 6147.42
    },
    {
     "customer_name": "Sagewood Interiors",
     "customer_type": "Designer",
     "salesperson_name": "Dana Whitaker",
     "usual_gap_days": 126.0,
     "last_order_date": "2026-02-06",
     "days_since_last_order": 297,
     "revenue_12m": 4739.59
    },
    {
     "customer_name": "Sterling Tile Shop",
     "customer_type": "Dealer",
     "salesperson_name": "Marcus Lee",
     "usual_gap_days": 54.0,
     "last_order_date": "2026-04-05",
     "days_since_last_order": 239,
     "revenue_12m": 4506.34
    },
    {
     "customer_name": "Evergreen Design Group",
     "customer_type": "Designer",
     "salesperson_name": "Dana Whitaker",
     "usual_gap_days": 75.0,
     "last_order_date": "2026-02-17",
     "days_since_last_order": 286,
     "revenue_12m": 4423.9
    },
    {
     "customer_name": "Lakeshore Tile Installers",
     "customer_type": "Contractor",
     "salesperson_name": "Priya Nair",
     "usual_gap_days": 95.0,
     "last_order_date": "2026-06-05",
     "days_since_last_order": 178,
     "revenue_12m": 4187.2
    },
    {
     "customer_name": "Morningside Design Group",
     "customer_type": "Designer",
     "salesperson_name": "Marcus Lee",
     "usual_gap_days": 162.0,
     "last_order_date": "2026-02-24",
     "days_since_last_order": 279,
     "revenue_12m": 3896.8
    },
    {
     "customer_name": "Bayside Interiors",
     "customer_type": "Designer",
     "salesperson_name": "Dana Whitaker",
     "usual_gap_days": 57.0,
     "last_order_date": "2025-12-10",
     "days_since_last_order": 355,
     "revenue_12m": 3126.64
    },
    {
     "customer_name": "Oakridge Flooring Supply",
     "customer_type": "Dealer",
     "salesperson_name": "Sam Okafor",
     "usual_gap_days": 61.0,
     "last_order_date": "2025-12-14",
     "days_since_last_order": 351,
     "revenue_12m": 2550.5
    },
    {
     "customer_name": "Quarry Lane Renovations",
     "customer_type": "Contractor",
     "salesperson_name": "Dana Whitaker",
     "usual_gap_days": 91.0,
     "last_order_date": "2026-02-13",
     "days_since_last_order": 290,
     "revenue_12m": 2545.4
    },
    {
     "customer_name": "Juniper Tile Installers",
     "customer_type": "Contractor",
     "salesperson_name": "Elena Ruiz",
     "usual_gap_days": 121.0,
     "last_order_date": "2026-03-07",
     "days_since_last_order": 268,
     "revenue_12m": 2383.06
    },
    {
     "customer_name": "Bayside Remodeling",
     "customer_type": "Contractor",
     "salesperson_name": "Tom Becker",
     "usual_gap_days": 70.0,
     "last_order_date": "2026-06-19",
     "days_since_last_order": 164,
     "revenue_12m": 2330.8
    },
    {
     "customer_name": "Ironwood Remodeling",
     "customer_type": "Contractor",
     "salesperson_name": "Dana Whitaker",
     "usual_gap_days": 86.0,
     "last_order_date": "2026-07-13",
     "days_since_last_order": 140,
     "revenue_12m": 2312.0
    },
    {
     "customer_name": "Foxglove Interior Design",
     "customer_type": "Designer",
     "salesperson_name": "Priya Nair",
     "usual_gap_days": 97.0,
     "last_order_date": "2026-04-03",
     "days_since_last_order": 241,
     "revenue_12m": 1808.5
    },
    {
     "customer_name": "Juniper Remodeling",
     "customer_type": "Contractor",
     "salesperson_name": "Sam Okafor",
     "usual_gap_days": 110.0,
     "last_order_date": "2026-05-23",
     "days_since_last_order": 191,
     "revenue_12m": 1757.96
    },
    {
     "customer_name": "Alder Creek Interiors",
     "customer_type": "Designer",
     "salesperson_name": "Marcus Lee",
     "usual_gap_days": 50.0,
     "last_order_date": "2025-12-31",
     "days_since_last_order": 334,
     "revenue_12m": 1702.7
    },
    {
     "customer_name": "Hartwell Builders",
     "customer_type": "Builder",
     "salesperson_name": "Marcus Lee",
     "usual_gap_days": 87.0,
     "last_order_date": "2026-04-11",
     "days_since_last_order": 233,
     "revenue_12m": 1700.4
    },
    {
     "customer_name": "Quarry Lane Design Studio",
     "customer_type": "Designer",
     "salesperson_name": "Elena Ruiz",
     "usual_gap_days": 101.0,
     "last_order_date": "2026-03-24",
     "days_since_last_order": 251,
     "revenue_12m": 1268.89
    },
    {
     "customer_name": "Union Square Renovations",
     "customer_type": "Contractor",
     "salesperson_name": "Marcus Lee",
     "usual_gap_days": 111.0,
     "last_order_date": "2026-02-03",
     "days_since_last_order": 300,
     "revenue_12m": 524.4
    }
   ]
  }
 }
};
