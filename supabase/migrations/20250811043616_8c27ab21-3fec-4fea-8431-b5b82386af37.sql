-- Create appointments table for demo visit scheduling
CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id TEXT NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

-- Permissive demo policies (align with other demo tables)
CREATE POLICY "Demo: anyone can select appointments"
ON public.appointments FOR SELECT USING (true);

CREATE POLICY "Demo: anyone can insert appointments"
ON public.appointments FOR INSERT WITH CHECK (true);

CREATE POLICY "Demo: anyone can update appointments"
ON public.appointments FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "Demo: anyone can delete appointments"
ON public.appointments FOR DELETE USING (true);

-- Index for claims lookup
CREATE INDEX IF NOT EXISTS idx_appointments_claim_id ON public.appointments (claim_id);
