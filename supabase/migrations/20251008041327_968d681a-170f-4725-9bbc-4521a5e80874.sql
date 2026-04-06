-- Add signed URL fields to evidence table
ALTER TABLE public.evidence 
ADD COLUMN signed_url TEXT,
ADD COLUMN signed_url_expires_at TIMESTAMP WITH TIME ZONE;

-- Add index for faster queries on expiration
CREATE INDEX IF NOT EXISTS idx_evidence_signed_url_expires 
ON public.evidence(signed_url_expires_at) 
WHERE signed_url IS NOT NULL;

-- Add comment for documentation
COMMENT ON COLUMN public.evidence.signed_url IS 'GCS Signed URL for public access to the file (7-day expiration)';
COMMENT ON COLUMN public.evidence.signed_url_expires_at IS 'Expiration timestamp for the signed URL';