CREATE TABLE IF NOT EXISTS public.gsc_reports (
  property text PRIMARY KEY,
  start_day date NOT NULL,
  end_day date NOT NULL,
  incomplete_from date,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  daily jsonb NOT NULL,
  keywords jsonb NOT NULL,
  limited boolean NOT NULL
);
