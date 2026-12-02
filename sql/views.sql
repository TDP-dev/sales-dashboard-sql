-- Views the report queries share, so I only had to write these joins once.

-- Dollar amount of each quote.
CREATE VIEW quote_totals AS
SELECT
    q.quote_id,
    q.customer_id,
    q.salesperson_id,
    q.quote_date,
    q.status,
    ROUND(SUM(ql.quantity * ql.unit_price), 2) AS amount
FROM quotes AS q
JOIN quote_lines AS ql ON ql.quote_id = q.quote_id
GROUP BY q.quote_id;

-- One row per invoice with its revenue. An invoice = an order.
CREATE VIEW invoice_revenue AS
SELECT
    i.invoice_id,
    i.invoice_date,
    qt.quote_id,
    qt.customer_id,
    qt.salesperson_id,
    qt.amount AS revenue
FROM invoices AS i
JOIN quote_totals AS qt ON qt.quote_id = i.quote_id;

-- The two periods the queries compare: the latest 12 months and the 12 before that.
CREATE VIEW report_periods AS
SELECT
    as_of,
    DATE(as_of, '-12 months') AS current_start,   -- current period is after this date
    DATE(as_of, '-24 months') AS prior_start      -- prior period is after this date
FROM report_settings;
