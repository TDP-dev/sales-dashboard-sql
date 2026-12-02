-- Each salesperson's last 12 months: revenue, orders, and how many quotes they win.
WITH revenue_by_rep AS (
    SELECT
        r.salesperson_id,
        ROUND(SUM(r.revenue), 2) AS revenue,
        COUNT(*)                 AS orders
    FROM invoice_revenue AS r
    CROSS JOIN report_periods AS p
    WHERE r.invoice_date > p.current_start
      AND r.invoice_date <= p.as_of
    GROUP BY r.salesperson_id
),
quotes_by_rep AS (
    SELECT
        q.salesperson_id,
        COUNT(*)                                          AS quotes_decided,
        SUM(CASE WHEN q.status = 'Won' THEN 1 ELSE 0 END) AS quotes_won
    FROM quotes AS q
    CROSS JOIN report_periods AS p
    WHERE q.status IN ('Won', 'Lost')
      AND q.quote_date > p.current_start
      AND q.quote_date <= p.as_of
    GROUP BY q.salesperson_id
)
SELECT
    RANK() OVER (ORDER BY rr.revenue DESC)                       AS revenue_rank,
    s.salesperson_name,
    s.region,
    rr.revenue,
    ROUND(100.0 * rr.revenue / SUM(rr.revenue) OVER (), 1)       AS share_pct,
    rr.orders,
    qr.quotes_decided,
    ROUND(100.0 * qr.quotes_won / qr.quotes_decided, 1)          AS win_rate_pct
FROM salespeople AS s
JOIN revenue_by_rep AS rr ON rr.salesperson_id = s.salesperson_id
JOIN quotes_by_rep AS qr ON qr.salesperson_id = s.salesperson_id
ORDER BY rr.revenue DESC;
