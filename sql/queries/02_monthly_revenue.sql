-- Revenue by month for the latest 12 months, with the same month a year earlier.
WITH monthly AS (
    SELECT
        STRFTIME('%Y-%m', invoice_date) AS month,
        ROUND(SUM(revenue), 2)          AS revenue,
        COUNT(*)                        AS orders
    FROM invoice_revenue
    GROUP BY month
),
with_last_year AS (
    SELECT
        month,
        revenue,
        orders,
        LAG(revenue, 12) OVER (ORDER BY month) AS revenue_year_ago
    FROM monthly
)
SELECT
    month,
    revenue,
    orders,
    revenue_year_ago,
    ROUND(100.0 * (revenue - revenue_year_ago) / revenue_year_ago, 1) AS change_pct
FROM with_last_year
WHERE month > (SELECT STRFTIME('%Y-%m', current_start) FROM report_periods)
ORDER BY month;
