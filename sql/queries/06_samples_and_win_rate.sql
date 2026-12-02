-- Do samples help win quotes? For each category, compare the win rate of quotes where the
-- customer asked for a sample in that category during the 30 days before the quote,
-- against quotes where they did not. Setting materials are left out: nobody samples grout.
WITH quote_categories AS (
    -- One row per quote and category on it. Only quotes with an answer, from the last 12 months.
    SELECT DISTINCT
        q.quote_id,
        q.customer_id,
        q.quote_date,
        q.status,
        pr.category
    FROM quotes AS q
    JOIN quote_lines AS ql ON ql.quote_id = q.quote_id
    JOIN products AS pr ON pr.product_id = ql.product_id
    CROSS JOIN report_periods AS p
    WHERE q.status IN ('Won', 'Lost')
      AND q.quote_date > p.current_start
      AND q.quote_date <= p.as_of
      AND pr.category <> 'Setting Materials'
),
flagged AS (
    SELECT
        qc.category,
        CASE WHEN qc.status = 'Won' THEN 1 ELSE 0 END AS won,
        EXISTS (
            SELECT 1
            FROM sample_requests AS sr
            JOIN products AS sp ON sp.product_id = sr.product_id
            WHERE sr.customer_id = qc.customer_id
              AND sp.category = qc.category
              AND sr.request_date < qc.quote_date
              AND sr.request_date >= DATE(qc.quote_date, '-30 days')
        ) AS had_sample
    FROM quote_categories AS qc
),
rates AS (
    SELECT
        category,
        SUM(had_sample)                                            AS quotes_with_sample,
        ROUND(100.0 * SUM(won * had_sample) / SUM(had_sample), 1)  AS win_rate_with_sample_pct,
        SUM(1 - had_sample)                                        AS quotes_without_sample,
        ROUND(100.0 * SUM(won * (1 - had_sample)) / SUM(1 - had_sample), 1) AS win_rate_without_sample_pct
    FROM flagged
    GROUP BY category
)
SELECT
    *,
    ROUND(win_rate_with_sample_pct - win_rate_without_sample_pct, 1) AS lift_points
FROM rates
ORDER BY lift_points DESC;
