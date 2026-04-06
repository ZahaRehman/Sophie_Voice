import { useState, useCallback } from 'react';
import { conversationApi } from '@/services/conversationApi';

export function useConversationStatus() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateStatus = useCallback(
    async (
      conversationId: string,
      status: 'active' | 'completed' | 'abandoned'
    ) => {
      if (!conversationId) {
        setError('Conversation ID is required');
        return null;
      }

      setLoading(true);
      setError(null);

      try {
        const updatedConversation = await conversationApi.updateStatus(
          conversationId,
          status
        );
        setLoading(false);
        return updatedConversation;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Failed to update conversation status';
        setError(errorMessage);
        setLoading(false);
        console.error('[ConversationStatus] Failed to update status:', err);
        return null;
      }
    },
    []
  );

  return { updateStatus, loading, error };
}

