-- Add GCS and audit columns to evidence table
ALTER TABLE public.evidence
ADD COLUMN IF NOT EXISTS gcs_url TEXT,
ADD COLUMN IF NOT EXISTS audit_status TEXT DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS audit_result JSONB,
ADD COLUMN IF NOT EXISTS audit_timestamp TIMESTAMP WITH TIME ZONE;

-- Add check constraint for audit_status
ALTER TABLE public.evidence
ADD CONSTRAINT evidence_audit_status_check 
CHECK (audit_status IN ('pending', 'approved', 'rejected', 'manual_review', 'error'));

-- Create index for faster queries on audit_status
CREATE INDEX IF NOT EXISTS idx_evidence_audit_status ON public.evidence(audit_status);

-- Create index for claim_id and audit_status combination
CREATE INDEX IF NOT EXISTS idx_evidence_claim_audit ON public.evidence(claim_id, audit_status);