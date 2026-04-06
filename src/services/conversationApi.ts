import { apiClient } from './apiClient';

export interface CreateConversationRequest {
  claimId?: string;
  elevenlabsConversationId?: string;
  userName?: string;
  agentId?: string;
  deviceId?: string;
  summary?: string;
}

export interface Conversation {
  id: string;
  claimId?: string | null;
  elevenlabsConversationId?: string | null;
  userName?: string | null;
  agentId?: string | null;
  status: string;
  startedAt: string;
  endedAt?: string | null;
  deviceId?: string | null;
  summary?: string | null;
}

export const conversationApi = {
  create: async (
    data: CreateConversationRequest
  ): Promise<Conversation> => {
    return apiClient.post<Conversation>('/api/conversations', data);
  },

  getById: async (id: string): Promise<Conversation> => {
    return apiClient.get<Conversation>(`/api/conversations/${id}`);
  },

  update: async (
    id: string,
    data: Partial<CreateConversationRequest>
  ): Promise<Conversation> => {
    return apiClient.patch<Conversation>(`/api/conversations/${id}`, data);
  },

  updateStatus: async (
    id: string,
    status: 'active' | 'completed' | 'abandoned'
  ): Promise<Conversation> => {
    return apiClient.patch<Conversation>(`/api/conversations/${id}/status`, { status });
  },
};

