import { useState, useCallback } from 'react';
import { getElevenLabsConversationDetails } from '@/services/elevenLabsApi';

export interface ConversationMessage {
  id: string;
  type: 'assistant' | 'user';
  content: string;
  timestamp: Date;
}

export interface UseElevenLabsHistoryReturn {
  fetchHistory: (conversationId: string) => Promise<ConversationMessage[]>;
  isFetching: boolean;
  error: Error | null;
}

/**
 * Hook for fetching conversation history from ElevenLabs
 * Transforms ElevenLabs transcript format into our Message format
 */
export function useElevenLabsHistory(): UseElevenLabsHistoryReturn {
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchHistory = useCallback(
    async (conversationId: string): Promise<ConversationMessage[]> => {
      if (!conversationId) {
        console.warn('[ElevenLabs History] No conversationId provided');
        return [];
      }

      setIsFetching(true);
      setError(null);

      try {
        const data = await getElevenLabsConversationDetails(conversationId);
        
        // Check for preview field in conversation response
        const conversationPreview = data?.preview;
        if (conversationPreview === true) {
          console.log('[ElevenLabs History] Preview mode detected in conversation response');
          localStorage.setItem('preview', 'true');
        }

        const transcript = data?.transcript || data?.data?.transcript || [];
        
        if (!Array.isArray(transcript)) {
          console.warn('[ElevenLabs History] Transcript is not an array:', transcript);
          return [];
        }

        const base = Date.now();
        const messages: ConversationMessage[] = [];

        transcript.forEach((entry: any, idx: number) => {
          const role = (entry.role || entry.speaker || '').toString().toLowerCase();
          const type: 'assistant' | 'user' = role === 'user' ? 'user' : 'assistant';
          const content = entry.message || entry.text || entry.content || '';
          
          if (!content || !content.trim()) {
            return;
          }

          const timestamp = new Date();
          const id = `${base + idx}-${type}-hist`;
          
          messages.push({
            id,
            type,
            content,
            timestamp,
          });
        });

        console.log('[ElevenLabs History] ✅ Fetched conversation history:', {
          conversationId,
          messageCount: messages.length,
        });

        return messages;
      } catch (err) {
        const error = err instanceof Error 
          ? err 
          : new Error('Failed to fetch conversation history');
        setError(error);
        console.error('[ElevenLabs History] Failed to fetch history:', error);
        throw error;
      } finally {
        setIsFetching(false);
      }
    },
    []
  );

  return {
    fetchHistory,
    isFetching,
    error,
  };
}

