import { useState, useCallback } from 'react';
import { conversationApi, type CreateConversationRequest, type Conversation } from '@/services/conversationApi';
import { storeConversation, getConversation, clearConversation } from '@/utils/storage';
import type { ApiError } from '@/services/apiClient';

interface UseConversationReturn {
  conversation: Conversation | null;
  isLoading: boolean;
  error: string | null;
  createConversation: (data: CreateConversationRequest) => Promise<Conversation | null>;
  loadStoredConversation: () => Conversation | null;
  clearStoredConversation: () => void;
}

export function useConversation(): UseConversationReturn {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createConversation = useCallback(
    async (data: CreateConversationRequest): Promise<Conversation | null> => {
      setIsLoading(true);
      setError(null);

      try {
        const result = await conversationApi.create(data);
        setConversation(result);
        storeConversation(result);
        return result;
      } catch (err) {
        const apiError = err as ApiError;
        const errorMessage =
          apiError.message || 'Failed to create conversation';
        setError(errorMessage);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const loadStoredConversation = useCallback((): Conversation | null => {
    const stored = getConversation();
    if (stored) {
      setConversation(stored);
      return stored;
    }
    return null;
  }, []);

  const clearStoredConversation = useCallback(() => {
    clearConversation();
    setConversation(null);
  }, []);

  return {
    conversation,
    isLoading,
    error,
    createConversation,
    loadStoredConversation,
    clearStoredConversation,
  };
}

