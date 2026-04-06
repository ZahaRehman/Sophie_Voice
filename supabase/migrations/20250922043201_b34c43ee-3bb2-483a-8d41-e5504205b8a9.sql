-- Add elevenlabs_conversation_id column to conversations table
ALTER TABLE public.conversations 
ADD COLUMN IF NOT EXISTS elevenlabs_conversation_id TEXT;