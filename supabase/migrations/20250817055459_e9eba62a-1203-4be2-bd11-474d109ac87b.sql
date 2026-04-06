-- First drop the foreign key constraint
ALTER TABLE public.conversation_messages DROP CONSTRAINT IF EXISTS conversation_messages_conversation_id_fkey;

-- Add missing columns to conversations table
ALTER TABLE public.conversations 
ADD COLUMN IF NOT EXISTS claim_id TEXT,
ADD COLUMN IF NOT EXISTS device_id TEXT,
ADD COLUMN IF NOT EXISTS started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
ADD COLUMN IF NOT EXISTS ended_at TIMESTAMP WITH TIME ZONE;

-- Make conversation_id nullable in conversation_messages to fix constraint issues
ALTER TABLE public.conversation_messages ALTER COLUMN conversation_id DROP NOT NULL;

-- Update the conversations table structure to match what the code expects
UPDATE public.conversations SET claim_id = user_name WHERE claim_id IS NULL;

-- Add back foreign key constraint
ALTER TABLE public.conversation_messages 
ADD CONSTRAINT conversation_messages_conversation_id_fkey 
FOREIGN KEY (conversation_id) REFERENCES public.conversations(id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_conversations_claim_id ON public.conversations(claim_id);
CREATE INDEX IF NOT EXISTS idx_conversation_messages_conversation_id ON public.conversation_messages(conversation_id);