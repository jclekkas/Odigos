CREATE TABLE IF NOT EXISTS public.quote_attempts (
  attempt uuid PRIMARY KEY,
  started_at timestamptz NOT NULL DEFAULT now(),
  submitted boolean NOT NULL DEFAULT false,
  completed boolean NOT NULL DEFAULT false,
  failed boolean NOT NULL DEFAULT false
);
