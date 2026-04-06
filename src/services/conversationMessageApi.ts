import { apiClient } from './apiClient';

export type MessageType = 'user' | 'assistant' | 'admin_guidance' | 'system';

export interface CreateConversationMessageRequest {
  messageType: MessageType;
  content: string;
  timestampMs?: number;
}

export interface ConversationMessage {
  id: string;
  conversationId: string;
  messageType: MessageType;
  content: string;
  timestampMs: number;
  createdAt: string;
}

export const conversationMessageApi = {
  create: async (
    conversationId: string,
    data: CreateConversationMessageRequest
  ): Promise<ConversationMessage> => {
    return apiClient.post<ConversationMessage>(
      `/api/conversations/${conversationId}/messages`,
      data,
      { requireAuth: false }
    );
  },
};
