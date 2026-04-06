-- Add indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_messages_conversation_created 
ON conversation_messages(conversation_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_conversations_claim 
ON conversations(claim_id);

CREATE INDEX IF NOT EXISTS idx_evidence_claim 
ON evidence(claim_id, created_at DESC);