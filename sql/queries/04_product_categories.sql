-- Revenue by product category for the last 12 months, and each category's share.
SELECT
    pr.category,
    ROUND(SUM(ql.quantity * ql.unit_price), 2) AS revenue,
    ROUND(100.0 * SUM(ql.quantity * ql.unit_price)
          / SUM(SUM(ql.quantity * ql.unit_price)) OVER (), 1) AS share_pct,
    COUNT(DISTINCT i.invoice_id)               AS orders
FROM invoices AS i
JOIN quote_lines AS ql ON ql.quote_id = i.quote_id
JOIN products AS pr ON pr.product_id = ql.product_id
CROSS JOIN report_periods AS p
WHERE i.invoice_date > p.current_start
  AND i.invoice_date <= p.as_of
GROUP BY pr.category
ORDER BY revenue DESC;
