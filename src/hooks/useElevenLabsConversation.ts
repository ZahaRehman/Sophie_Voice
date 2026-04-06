import { useState, useCallback, useRef } from 'react';
import { 
  getElevenLabsSignedUrl, 
  getElevenLabsConnection,
  type ElevenLabsDynamicVariables 
} from '@/services/elevenLabsApi';
import { useConversation } from '@elevenlabs/react';

// Type for the conversation object returned by useConversation hook
type ConversationType = ReturnType<typeof useConversation>;

export interface StartConversationParams {
  agentId: string;
  conversation: ConversationType;
  dynamicVariables?: ElevenLabsDynamicVariables;
  overrides?: {
    agent?: {
      prompt?: { prompt: string };
      firstMessage?: string;
    };
  };
  onSuccess?: (conversationId: string, hasPreview?: boolean) => void;
  onError?: (error: Error) => void;
}

export interface UseElevenLabsConversationReturn {
  startConversation: (params: StartConversationParams) => Promise<string | null>;
  isStarting: boolean;
  error: Error | null;
}

/**
 * Hook for managing ElevenLabs conversation sessions
 * Handles getting signed URLs and starting conversation sessions
 */
export function useElevenLabsConversation(): UseElevenLabsConversationReturn {
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const startInProgressRef = useRef(false);

  const startConversation = useCallback(
    async ({
      agentId,
      conversation,
      dynamicVariables,
      overrides,
      onSuccess,
      onError,
    }: StartConversationParams): Promise<string | null> => {
      // Prevent duplicate calls
      if (startInProgressRef.current) {
        console.warn('[ElevenLabs Conversation] Start already in progress, skipping duplicate request');
        return null;
      }

      startInProgressRef.current = true;
      setIsStarting(true);
      setError(null);

      const attemptStartSession = async (retryCount = 0): Promise<string | null> => {
        try {
          console.log(
            `[ElevenLabs Conversation] Getting signed URL for agent: ${agentId} (attempt ${retryCount + 1})`
          );

          // Get signed URL with dynamic variables
          const signedUrlResponse = await getElevenLabsSignedUrl(agentId, dynamicVariables);
          const signedUrl = signedUrlResponse.signed_url;
          const hasPreview = signedUrlResponse.preview === true;

          if (hasPreview) {
            console.log('[ElevenLabs Conversation] Preview mode detected in response');
            localStorage.setItem('preview', 'true');
          }

          // Build session options with overrides passed at session start time
          const sessionOptions: any = {
            signedUrl,
            connectionType: 'websocket',
            dynamicVariables: dynamicVariables as any,
          };

          // Add overrides if provided - this ensures fresh values are used each session
          if (overrides) {
            sessionOptions.overrides = overrides;
            console.log('[ElevenLabs Conversation] Using session-time overrides:', {
              hasFirstMessage: !!overrides.agent?.firstMessage,
              hasPrompt: !!overrides.agent?.prompt?.prompt,
            });
          }

          // Start the conversation session
          const startSessionResult = await conversation.startSession?.(sessionOptions);

          // Handle both string ID and object response
          const conversationId = typeof startSessionResult === 'string'
            ? startSessionResult
            : (startSessionResult as any)?.id || (startSessionResult as any)?.conversationId;

          if (!conversationId) {
            throw new Error('No conversation ID returned from session');
          }

          console.log('[ElevenLabs Conversation] ✅ Session started successfully:', {
            conversationId,
            preview: hasPreview,
          });

          onSuccess?.(conversationId, hasPreview);
          return conversationId;
        } catch (authError: any) {
          console.error(`[ElevenLabs Conversation] Session start attempt ${retryCount + 1} failed:`, authError);

          // Check if it's an authorization error (code 3000) and we haven't retried yet
          if (authError?.code === 3000 && retryCount === 0) {
            console.log('[ElevenLabs Conversation] Authorization error detected, retrying with fresh signed URL...');
            // Wait a moment before retrying
            await new Promise((resolve) => setTimeout(resolve, 1000));
            return attemptStartSession(1);
          }

          // If we've already retried or it's not an auth error, fail
          const error = authError instanceof Error 
            ? authError 
            : new Error('Failed to start conversation session');
          setError(error);
          onError?.(error);
          throw error;
        }
      };

      try {
        const conversationId = await attemptStartSession();
        return conversationId;
      } catch (finalError) {
        console.error('[ElevenLabs Conversation] All connection attempts failed:', finalError);
        return null;
      } finally {
        setIsStarting(false);
        // Reset the lock after a short delay
        setTimeout(() => {
          startInProgressRef.current = false;
        }, 1000);
      }
    },
    []
  );

  return {
    startConversation,
    isStarting,
    error,
  };
}

