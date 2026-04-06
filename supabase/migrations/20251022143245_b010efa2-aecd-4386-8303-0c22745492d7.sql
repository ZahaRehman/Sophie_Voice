-- Update evidence RLS policy to use token from request headers
DROP POLICY IF EXISTS "Demo users can only manage evidence for demo claims" ON public.evidence;

CREATE POLICY "Demo users can only manage evidence for demo claims" 
ON public.evidence 
FOR ALL 
USING (
  -- Check if the claim is a demo claim
  EXISTS (
    SELECT 1
    FROM claims c
    WHERE c.claim_id = evidence.claim_id
    AND c.is_demo = true
  )
  AND
  -- Verify the demo token from request headers
  is_valid_demo_token(
    evidence.claim_id,
    COALESCE(
      current_setting('request.headers', true)::json->>'x-demo-token',
      current_setting('request.jwt.claims', true)::json->>'demo_token'
    )
  )
);

-- Update conversations RLS policy
DROP POLICY IF EXISTS "Demo users can only view conversations for their demo claim" ON public.conversations;

CREATE POLICY "Demo users can only view conversations for their demo claim" 
ON public.conversations 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1
    FROM claims c
    WHERE c.claim_id = conversations.claim_id
    AND c.is_demo = true
  )
  AND
  is_valid_demo_token(
    conversations.claim_id,
    COALESCE(
      current_setting('request.headers', true)::json->>'x-demo-token',
      current_setting('request.jwt.claims', true)::json->>'demo_token'
    )
  )
);

-- Update conversation_messages RLS policy  
DROP POLICY IF EXISTS "Demo users can only view messages for their demo conversations" ON public.conversation_messages;

CREATE POLICY "Demo users can only view messages for their demo conversations" 
ON public.conversation_messages 
FOR SELECT 
USING (
  conversation_id IN (
    SELECT c.id
    FROM conversations c
    JOIN claims cl ON cl.claim_id = c.claim_id
    WHERE cl.is_demo = true
    AND is_valid_demo_token(
      c.claim_id,
      COALESCE(
        current_setting('request.headers', true)::json->>'x-demo-token',
        current_setting('request.jwt.claims', true)::json->>'demo_token'
      )
    )
  )
);