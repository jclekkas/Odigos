CREATE TABLE IF NOT EXISTS public.install_confirmations (
  receipt_hash text PRIMARY KEY CHECK(length(receipt_hash)=64),
  confirmed_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.hosting_evidence (
  provider text NOT NULL CHECK(provider IN ('vercel','neon')),
  observed_on date NOT NULL,
  plan text NOT NULL, base_usd numeric(10,2) CHECK(base_usd>=0),
  source text NOT NULL, PRIMARY KEY(provider, observed_on)
);
CREATE TABLE IF NOT EXISTS public.hosting_charges (
  provider text NOT NULL CHECK(provider IN ('vercel','neon')),
  usage_day date NOT NULL, amount_usd numeric(14,6) NOT NULL CHECK(amount_usd>=0),
  source text NOT NULL, PRIMARY KEY(provider,usage_day)
);

CREATE OR REPLACE VIEW public.hosting_daily_report AS
SELECT vendors.provider, d::date AS usage_day, p.observed_on, p.plan,p.base_usd,p.source AS plan_source,
       c.amount_usd AS reported_usd, c.source AS charge_source
FROM (VALUES ('vercel'),('neon')) vendors(provider)
CROSS JOIN generate_series('2026-12-30'::timestamp, date_trunc('day', now() AT TIME ZONE 'UTC'), interval '1 day') d
LEFT JOIN LATERAL (
  SELECT * FROM public.hosting_evidence e
  WHERE e.provider=vendors.provider AND e.observed_on<=d::date
  ORDER BY e.observed_on DESC LIMIT 1
) p ON true
LEFT JOIN public.hosting_charges c ON c.provider=vendors.provider AND c.usage_day=d::date;
