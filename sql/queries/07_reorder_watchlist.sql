-- Customers who are overdue for an order.
-- Work out each customer's usual number of days between orders, then flag the ones who have
-- gone at least 1.5 times that long without ordering. Biggest accounts first.
WITH order_days AS (
    -- A customer can have two invoices on one day. Count that as one order day.
    SELECT DISTINCT customer_id, invoice_date
    FROM invoice_revenue
),
gaps AS (
    SELECT
        customer_id,
        invoice_date,
        JULIANDAY(invoice_date)
            - JULIANDAY(LAG(invoice_date) OVER (PARTITION BY customer_id ORDER BY invoice_date)) AS days_since_previous
    FROM order_days
),
habits AS (
    SELECT
        customer_id,
        COUNT(*)                        AS order_days,
        ROUND(AVG(days_since_previous)) AS usual_gap_days,
        MAX(invoice_date)               AS last_order_date
    FROM gaps
    GROUP BY customer_id
    HAVING COUNT(*) >= 4               -- need a few orders before a "usual gap" means anything
),
recent_revenue AS (
    SELECT
        r.customer_id,
        ROUND(SUM(r.revenue), 2) AS revenue_12m
    FROM invoice_revenue AS r
    CROSS JOIN report_periods AS p
    WHERE r.invoice_date > p.current_start
      AND r.invoice_date <= p.as_of
    GROUP BY r.customer_id
)
SELECT
    c.customer_name,
    c.customer_type,
    s.salesperson_name,
    h.usual_gap_days,
    h.last_order_date,
    CAST(JULIANDAY(p.as_of) - JULIANDAY(h.last_order_date) AS INTEGER) AS days_since_last_order,
    rr.revenue_12m
FROM habits AS h
JOIN customers AS c ON c.customer_id = h.customer_id
JOIN salespeople AS s ON s.salesperson_id = c.salesperson_id
JOIN recent_revenue AS rr ON rr.customer_id = h.customer_id
CROSS JOIN report_periods AS p
WHERE JULIANDAY(p.as_of) - JULIANDAY(h.last_order_date) >= 1.5 * h.usual_gap_days
  AND JULIANDAY(p.as_of) - JULIANDAY(h.last_order_date) >= 30
  -- Skip customers with a quote still open. They are already in a conversation with us.
  AND NOT EXISTS (
      SELECT 1 FROM quotes AS q
      WHERE q.customer_id = h.customer_id AND q.status = 'Open'
  )
ORDER BY rr.revenue_12m DESC;
