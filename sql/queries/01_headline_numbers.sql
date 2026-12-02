-- Headline numbers: the latest 12 months next to the 12 months before.
WITH orders AS (
    SELECT
        CASE WHEN r.invoice_date > p.current_start THEN 'current' ELSE 'prior' END AS period,
        r.revenue
    FROM invoice_revenue AS r
    CROSS JOIN report_periods AS p
    WHERE r.invoice_date > p.prior_start
      AND r.invoice_date <= p.as_of
),
order_stats AS (
    SELECT
        period,
        ROUND(SUM(revenue), 2) AS revenue,
        COUNT(*)               AS orders,
        ROUND(AVG(revenue), 2) AS average_order
    FROM orders
    GROUP BY period
),
quote_stats AS (
    -- win rate only counts quotes that got an answer, open ones are left out
    SELECT
        CASE WHEN q.quote_date > p.current_start THEN 'current' ELSE 'prior' END AS period,
        COUNT(*)                                             AS quotes_decided,
        SUM(CASE WHEN q.status = 'Won' THEN 1 ELSE 0 END)    AS quotes_won
    FROM quotes AS q
    CROSS JOIN report_periods AS p
    WHERE q.status IN ('Won', 'Lost')
      AND q.quote_date > p.prior_start
      AND q.quote_date <= p.as_of
    GROUP BY period
)
SELECT
    o.period,
    o.revenue,
    o.orders,
    o.average_order,
    q.quotes_decided,
    q.quotes_won,
    ROUND(100.0 * q.quotes_won / q.quotes_decided, 1) AS win_rate_pct
FROM order_stats AS o
JOIN quote_stats AS q ON q.period = o.period
ORDER BY o.period;
