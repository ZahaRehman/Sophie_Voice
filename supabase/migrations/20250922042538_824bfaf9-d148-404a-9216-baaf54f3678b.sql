-- Drop the existing check constraint
ALTER TABLE public.conversation_messages 
DROP CONSTRAINT IF EXISTS conversation_messages_message_type_check;

-- Add the updated check constraint that includes 'admin_guidance'
ALTER TABLE public.conversation_messages 
ADD CONSTRAINT conversation_messages_message_type_check 
CHECK (message_type IN ('user', 'assistant', 'admin_guidance'));