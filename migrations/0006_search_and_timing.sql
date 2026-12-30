CREATE TABLE IF NOT EXISTS public.search_entries_daily (
  day date NOT NULL,
  engine text NOT NULL,
  page text NOT NULL,
  hits bigint NOT NULL DEFAULT 0,
  PRIMARY KEY(day,engine,page)
);
ALTER TABLE public.quote_attempts ADD COLUMN IF NOT EXISTS elapsed_ms integer;
