ALTER TABLE public.models
  ADD COLUMN IF NOT EXISTS data_consent_at timestamptz;
