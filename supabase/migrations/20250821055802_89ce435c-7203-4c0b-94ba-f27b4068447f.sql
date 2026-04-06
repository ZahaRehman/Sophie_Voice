-- Clean up conversations table by ending all ongoing conversations
UPDATE conversations 
SET status = 'ended', 
    ended_at = now() 
WHERE status != 'ended' OR ended_at IS NULL;