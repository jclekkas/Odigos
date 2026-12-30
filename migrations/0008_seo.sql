ALTER TABLE public.gsc_reports ADD COLUMN IF NOT EXISTS breakdowns jsonb;
ALTER TABLE public.quote_attempts ADD COLUMN IF NOT EXISTS organic boolean;
CREATE TABLE IF NOT EXISTS public.gsc_index_checks (
  page text PRIMARY KEY,
  verdict text NOT NULL,
  coverage text,
  inspected_at timestamptz NOT NULL DEFAULT now()
);
