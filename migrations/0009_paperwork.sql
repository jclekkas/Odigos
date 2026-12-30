ALTER TABLE public.dealer_submissions ADD COLUMN IF NOT EXISTS commercial_opt_in_v1 boolean;
CREATE TABLE IF NOT EXISTS public.paperwork_attempts (
  attempt uuid PRIMARY KEY, started_at timestamptz NOT NULL DEFAULT now(),
  home boolean NOT NULL, started boolean NOT NULL, discrepancy boolean,
  useful boolean, correction text, version integer NOT NULL
);
CREATE OR REPLACE VIEW public.commercial_fee_summary_v1 AS
SELECT state_code, count(DISTINCT content_hash) AS quotes, round(avg(total_fees_amount),0) AS mean_fees
FROM public.dealer_submissions
WHERE commercial_opt_in_v1 IS TRUE AND NOT is_seeded AND NOT exclude_from_metrics AND state_code ~ '^[A-Z]{2}$'
  AND total_fees_amount IS NOT NULL AND content_hash IS NOT NULL
GROUP BY state_code HAVING count(DISTINCT content_hash)>=10;
