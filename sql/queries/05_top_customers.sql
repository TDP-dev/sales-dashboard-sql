-- The ten biggest customers of the last 12 months and how much of total revenue they add up to.
WITH customer_revenue AS (
    SELECT
        r.customer_id,
        ROUND(SUM(r.revenue), 2) AS revenue,
        COUNT(*)                 AS orders
    FROM invoice_revenue AS r
    CROSS JOIN report_periods AS p
    WHERE r.invoice_date > p.current_start
      AND r.invoice_date <= p.as_of
    GROUP BY r.customer_id
),
ranked AS (
    SELECT
        ROW_NUMBER() OVER (ORDER BY revenue DESC)                              AS revenue_rank,
        customer_id,
        revenue,
        orders,
        ROUND(100.0 * revenue / SUM(revenue) OVER (), 1)                       AS share_pct,
        ROUND(100.0 * SUM(revenue) OVER (ORDER BY revenue DESC)
              / SUM(revenue) OVER (), 1)                                       AS running_share_pct
    FROM customer_revenue
)
SELECT
    k.revenue_rank,
    c.customer_name,
    c.customer_type,
    c.state,
    s.salesperson_name,
    k.revenue,
    k.orders,
    k.share_pct,
    k.running_share_pct
FROM ranked AS k
JOIN customers AS c ON c.customer_id = k.customer_id
JOIN salespeople AS s ON s.salesperson_id = c.salesperson_id
WHERE k.revenue_rank <= 10
ORDER BY k.revenue_rank;
