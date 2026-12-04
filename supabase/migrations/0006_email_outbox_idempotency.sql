-- ZAVIA CASA — 0006_email_outbox_idempotency.sql
-- Prevents duplicate customer emails when the same order status transition is retried.

ALTER TABLE public.email_outbox
  ADD COLUMN IF NOT EXISTS dedup_key text UNIQUE;

CREATE INDEX IF NOT EXISTS idx_email_outbox_status_attempts
  ON public.email_outbox (status, attempts, scheduled_at)
  WHERE status IN ('pending', 'failed');
