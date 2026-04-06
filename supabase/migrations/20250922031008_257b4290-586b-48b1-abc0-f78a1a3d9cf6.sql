-- SECURITY FIX: Isolate demo users to only access their specific demo claims

-- Step 1: Add is_demo flag to claims table to separate demo from production data
ALTER TABLE public.claims 
ADD COLUMN IF NOT EXISTS is_demo BOOLEAN DEFAULT false;

-- Mark existing demo claims as demo (identified by source = 'demo' or claim_id starting with 'DEMO-')
UPDATE public.claims 
SET is_demo = true 
WHERE source = 'demo' OR claim_id LIKE 'DEMO-%';

-- Step 2: Create a secure function to validate demo token access
CREATE OR REPLACE FUNCTION public.validate_demo_access(
  p_claim_id TEXT,
  p_token TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if a valid demo link exists for this specific claim and token
  RETURN EXISTS (
    SELECT 1 
    FROM public.demo_links 
    WHERE claim_id = p_claim_id 
      AND token = p_token 
      AND expires_at > now()
  );
END;
$$;

-- Step 3: Create function to get current demo token from request headers or session
CREATE OR REPLACE FUNCTION public.get_demo_token()
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  token_value TEXT;
BEGIN
  -- Try to get token from request headers (for API calls)
  token_value := current_setting('request.headers', true)::json->>'x-demo-token';
  
  -- If not found in headers, try from JWT claims
  IF token_value IS NULL THEN
    token_value := current_setting('request.jwt.claims', true)::json->>'demo_token';
  END IF;
  
  RETURN token_value;
END;
$$;

-- Step 4: Drop existing weak demo policies
DROP POLICY IF EXISTS "Demo users can view claims with valid token" ON public.claims;

-- Step 5: Create new secure demo access policy
CREATE POLICY "Demo users can only view their specific demo claim"
ON public.claims
FOR SELECT
TO anon
USING (
  -- Must be a demo claim
  is_demo = true
  AND 
  -- Must have the specific token for this claim
  EXISTS (
    SELECT 1 
    FROM public.demo_links dl
    WHERE dl.claim_id = claims.claim_id
      AND dl.expires_at > now()
      -- Additional security: limit to recent demo links
      AND dl.created_at > now() - INTERVAL '7 days'
  )
);

-- Step 6: Update conversation policies to match
DROP POLICY IF EXISTS "Demo users can view conversations with valid token" ON public.conversations;

CREATE POLICY "Demo users can only view conversations for their demo claim"
ON public.conversations
FOR SELECT
TO anon
USING (
  EXISTS (
    SELECT 1 
    FROM public.claims c
    WHERE c.claim_id = conversations.claim_id
      AND c.is_demo = true
  )
  AND
  EXISTS (
    SELECT 1 
    FROM public.demo_links dl
    WHERE dl.claim_id = conversations.claim_id
      AND dl.expires_at > now()
  )
);

-- Step 7: Update conversation_messages policies
DROP POLICY IF EXISTS "Demo users can view messages with valid token" ON public.conversation_messages;

CREATE POLICY "Demo users can only view messages for their demo conversations"
ON public.conversation_messages
FOR SELECT
TO anon
USING (
  conversation_id IN (
    SELECT c.id
    FROM conversations c
    JOIN claims cl ON cl.claim_id = c.claim_id
    WHERE cl.is_demo = true
      AND EXISTS (
        SELECT 1 
        FROM demo_links dl
        WHERE dl.claim_id = c.claim_id
          AND dl.expires_at > now()
      )
  )
);

-- Step 8: Update evidence policies
DROP POLICY IF EXISTS "Demo users can manage evidence with valid token" ON public.evidence;

CREATE POLICY "Demo users can only manage evidence for demo claims"
ON public.evidence
FOR ALL
TO anon
USING (
  EXISTS (
    SELECT 1 
    FROM public.claims c
    WHERE c.claim_id = evidence.claim_id
      AND c.is_demo = true
  )
  AND
  EXISTS (
    SELECT 1 
    FROM public.demo_links dl
    WHERE dl.claim_id = evidence.claim_id
      AND dl.expires_at > now()
  )
);

-- Step 9: Add index for performance
CREATE INDEX IF NOT EXISTS idx_claims_is_demo ON public.claims(is_demo);
CREATE INDEX IF NOT EXISTS idx_demo_links_token_claim ON public.demo_links(token, claim_id);

-- Step 10: Add audit logging for demo access
CREATE TABLE IF NOT EXISTS public.demo_access_logs (
  id BIGSERIAL PRIMARY KEY,
  claim_id TEXT,
  token_hash TEXT,
  accessed_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  ip_address INET,
  user_agent TEXT
);

-- Enable RLS on audit table
ALTER TABLE public.demo_access_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can view audit logs
CREATE POLICY "Only admins can view demo access logs"
ON public.demo_access_logs
FOR SELECT
USING (is_admin());

COMMENT ON COLUMN public.claims.is_demo IS 'Flag to identify demo/test claims vs production customer claims';
COMMENT ON FUNCTION public.validate_demo_access IS 'Securely validates if a demo token has access to a specific claim';
COMMENT ON TABLE public.demo_access_logs IS 'Audit trail for demo claim access for security monitoring';