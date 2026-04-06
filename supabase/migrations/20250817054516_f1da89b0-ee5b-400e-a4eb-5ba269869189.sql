-- Add missing columns to claims table
ALTER TABLE public.claims 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
ADD COLUMN IF NOT EXISTS title TEXT,
ADD COLUMN IF NOT EXISTS claimant_name TEXT,
ADD COLUMN IF NOT EXISTS claimant_email TEXT,
ADD COLUMN IF NOT EXISTS insurer_name TEXT,
ADD COLUMN IF NOT EXISTS policy_number TEXT,
ADD COLUMN IF NOT EXISTS source TEXT,
ADD COLUMN IF NOT EXISTS notes TEXT;

-- Update existing claims to have updated_at
UPDATE public.claims SET updated_at = created_at WHERE updated_at IS NULL;

-- Create demo_links table
CREATE TABLE IF NOT EXISTS public.demo_links (
    id BIGSERIAL PRIMARY KEY,
    token TEXT NOT NULL UNIQUE,
    claim_id TEXT NOT NULL,
    email TEXT NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create messages table (alias/view for conversation_messages for compatibility)
CREATE OR REPLACE VIEW public.messages AS 
SELECT 
    id,
    content,
    message_type as role,
    created_at,
    conversation_id as claim_id,
    conversation_id,
    timestamp_ms
FROM public.conversation_messages;

-- Create valuations table
CREATE TABLE IF NOT EXISTS public.valuations (
    id BIGSERIAL PRIMARY KEY,
    claim_id TEXT NOT NULL,
    amount DECIMAL(10,2),
    status TEXT DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create appointments table
CREATE TABLE IF NOT EXISTS public.appointments (
    id BIGSERIAL PRIMARY KEY,
    claim_id TEXT NOT NULL,
    appointment_date TIMESTAMP WITH TIME ZONE,
    status TEXT DEFAULT 'scheduled',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on new tables
ALTER TABLE public.demo_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.valuations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (since existing tables have public access)
CREATE POLICY "Anyone can view demo_links" ON public.demo_links FOR SELECT USING (true);
CREATE POLICY "Anyone can create demo_links" ON public.demo_links FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update demo_links" ON public.demo_links FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete demo_links" ON public.demo_links FOR DELETE USING (true);

CREATE POLICY "Anyone can view valuations" ON public.valuations FOR SELECT USING (true);
CREATE POLICY "Anyone can create valuations" ON public.valuations FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update valuations" ON public.valuations FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete valuations" ON public.valuations FOR DELETE USING (true);

CREATE POLICY "Anyone can view appointments" ON public.appointments FOR SELECT USING (true);
CREATE POLICY "Anyone can create appointments" ON public.appointments FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update appointments" ON public.appointments FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete appointments" ON public.appointments FOR DELETE USING (true);

-- Create trigger function for updating updated_at columns
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language plpgsql;

-- Add triggers for updated_at columns
CREATE TRIGGER update_claims_updated_at 
    BEFORE UPDATE ON public.claims 
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_valuations_updated_at 
    BEFORE UPDATE ON public.valuations 
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_appointments_updated_at 
    BEFORE UPDATE ON public.appointments 
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();