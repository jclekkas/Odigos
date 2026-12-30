ALTER TABLE public.deal_feedback
  ALTER COLUMN rating DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS user_paid_amount_final numeric,
  ADD COLUMN IF NOT EXISTS doc_fee_removed boolean,
  ADD COLUMN IF NOT EXISTS add_ons_removed text[],
  ADD COLUMN IF NOT EXISTS overpayment_estimate_felt_accurate boolean,
  ADD COLUMN IF NOT EXISTS final_paid_amount numeric,
  ADD COLUMN IF NOT EXISTS fees_removed boolean,
  ADD COLUMN IF NOT EXISTS outcome_status text,
  ADD COLUMN IF NOT EXISTS follow_up_completed_at timestamptz;

CREATE TABLE IF NOT EXISTS public.buyer_activity_daily (
  day date NOT NULL,
  action text NOT NULL,
  hits bigint NOT NULL DEFAULT 0,
  PRIMARY KEY(day, action)
);
