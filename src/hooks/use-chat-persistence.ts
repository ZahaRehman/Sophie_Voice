import { conversationMessageApi, type MessageType } from '@/services/conversationMessageApi';
import { getConversation } from '@/utils/storage';
import { supabase as sb } from '@/integrations/supabase/client';

function hashString(str: string): number {
  let hash = 0;
  if (str.length === 0) return hash;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

function getNumericConversationId(conversationId: string): number {
  const stored = localStorage.getItem(`conv_mapping_${conversationId}`);
  if (stored) return parseInt(stored);
  
  const numericId = hashString(conversationId);
  localStorage.setItem(`conv_mapping_${conversationId}`, numericId.toString());
  return numericId;
}

export type StoredMessage = {
  id: string;
  type: 'assistant' | 'user';  // Changed from 'ai' to 'assistant' to match DB constraint
  content: string;
  timestamp: number; // epoch ms
  sessionId?: string;
  claimId: string;
};

interface UseChatPersistenceArgs {
  claimId: string;
  deviceId: string;
}

const LS_KEY = 'phx_chat_history';

function saveToLocal(msg: StoredMessage) {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const data = raw ? JSON.parse(raw) : { sessions: {} as Record<string, { messages: StoredMessage[] }> };
    const sid = msg.sessionId || 'pending';
    if (!data.sessions[sid]) data.sessions[sid] = { messages: [] };
    data.sessions[sid].messages.push(msg);
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  } catch {}
}

function loadFromLocalByClaim(claimId: string): StoredMessage[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    const all: StoredMessage[] = Object.values(data.sessions || {}).flatMap((s: any) => s.messages || []);
    return all.filter((m) => m.claimId === claimId);
  } catch { return []; }
}

export function useChatPersistence({ claimId, deviceId }: UseChatPersistenceArgs) {
  async function loadHistoryForClaim(limit: number = 50, offset: number = 0): Promise<StoredMessage[]> {
    const supabase = sb;
    const hasSupabase = !!supabase;
    if (!hasSupabase || !supabase) return loadFromLocalByClaim(claimId);
    try {
      // Try to find conversations for this claim first, then get messages for those conversations
      const { data: convos, error: convoError } = await supabase
        .from('conversations')
        .select('id')
        .eq('claim_id', claimId);
      
      if (convoError) throw convoError;
      
      if (!convos || convos.length === 0) {
        return []; // No conversations found for this claim
      }
      
      const conversationIds = convos.map(c => c.id);
      
      // Load messages with pagination - most recent first, then reverse for display
      const { data, error } = await supabase
        .from('conversation_messages')
        .select('id, conversation_id, message_type, content, created_at, timestamp_ms')
        .in('conversation_id', conversationIds)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);
      
      if (error) throw error;
      
      const mapped: StoredMessage[] = (data || []).map((r: any) => ({
        id: r.id.toString(),
        type: (r.message_type === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: r.content,
        timestamp: r.timestamp_ms || new Date(r.created_at).getTime(),
        sessionId: r.conversation_id ? r.conversation_id.toString() : undefined,
        claimId: claimId,
      })).reverse(); // Reverse to show oldest first in UI
      
      // Also mirror to local for offline use
      mapped.forEach(saveToLocal);
      return mapped;
    } catch (e) {
      console.warn('[Supabase] loadHistoryForClaim failed, using local fallback', e);
      return loadFromLocalByClaim(claimId);
    }
  }

  async function saveMessageToHistory(msg: StoredMessage) {
    saveToLocal(msg);
    
    try {
      const conversation = getConversation();
      const conversationId = conversation?.id || msg.sessionId;
      
      if (!conversationId) {
        console.warn('[Chat Persistence] No conversation ID available, message saved locally only');
        return;
      }
      
      console.log('[Chat Persistence] Saving message:', {
        type: msg.type,
        content: msg.content.substring(0, 50) + '...',
        conversationId,
        claimId: msg.claimId
      });
      
      const messageType: MessageType = msg.type === 'user' ? 'user' : 
                                      msg.type === 'assistant' ? 'assistant' : 
                                      'system';
      
      await conversationMessageApi.create(conversationId, {
        messageType,
        content: msg.content,
        timestampMs: msg.timestamp,
      });
      
      console.log('[Chat Persistence] Message saved successfully');
    } catch (e) {
      console.warn('[Chat Persistence] Failed to save message to API, kept local only', e);
    }
  }

  async function startSessionRecord(conversationId: string, agentId?: string) {
    const supabase = sb;
    const hasSupabase = !!supabase;
    if (!hasSupabase || !supabase) return;
    try {
      // Generate a numeric ID based on the conversation ID string
      const numericId = Math.abs(hashString(conversationId));
      
      console.log('[Chat Persistence] Starting session record:', {
        originalId: conversationId,
        numericId,
        claimId,
        deviceId,
        agentId
      });
      
      const payload = {
        id: numericId,
        claim_id: claimId,
        device_id: deviceId,
        agent_id: agentId || null,
        elevenlabs_conversation_id: conversationId, // Store the original ElevenLabs ID
        started_at: new Date().toISOString(),
        status: 'active',
      };
      const { error } = await supabase.from('conversations').upsert(payload as any, { onConflict: 'id' });
      if (error) {
        console.error('[Chat Persistence] Error starting session:', error);
        throw error;
      }
      
      console.log('[Chat Persistence] Session record created successfully');
      
      // Store the mapping for later use
      localStorage.setItem(`conv_mapping_${conversationId}`, numericId.toString());
    } catch (e) {
      console.warn('[Supabase] startSessionRecord failed', e);
    }
  }

  async function endSessionRecord(conversationId?: string | null) {
    const supabase = sb;
    const hasSupabase = !!supabase;
    if (!conversationId || !hasSupabase || !supabase) return;
    try {
      const { error } = await supabase
        .from('conversations')
        .update({ ended_at: new Date().toISOString(), status: 'ended' })
        .eq('id', getNumericConversationId(conversationId));
      if (error) throw error;
    } catch (e) {
      console.warn('[Supabase] endSessionRecord failed', e);
    }
  }

  return {
    loadHistoryForClaim,
    saveMessageToHistory,
    startSessionRecord,
    endSessionRecord,
  };
}
