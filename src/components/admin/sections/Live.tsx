// Hidden file
import React, { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { MessagesSquare, ArrowLeft, Send, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
type MessageRow = {
  id: string;
  role: string;
  content: string;
  created_at: string;
  claim_id: string;
  conversation_id?: string | null;
  device_id?: string | null;
};

type OngoingConversation = {
  id: string;
  claim_id: string;
  started_at: string;
  user_name?: string;
  device_id?: string;
  elevenlabs_conversation_id?: string;
};

interface LiveProps {
  claimId?: string;
  onBackToClaims?: () => void;
}

const LiveSection: React.FC<LiveProps> = ({ claimId, onBackToClaims }) => {
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [ongoingConversations, setOngoingConversations] = useState<OngoingConversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [adminMessage, setAdminMessage] = useState("");
  const { toast } = useToast();

  const loadOngoingConversations = useCallback(async () => {
    try {
      console.log('[LiveSection] Loading ongoing conversations...');
      const { data, error } = await supabase
        .from('conversations')
        .select('id, claim_id, started_at, user_name, device_id, status, elevenlabs_conversation_id')
        .eq('status', 'active')
        .order('started_at', { ascending: false });
      
      if (error) {
        console.error('[LiveSection] Error loading conversations:', error);
        throw error;
      }
      
      console.log('[LiveSection] Loaded conversations:', data);
      const mappedConversations = (data || []).map(conv => ({
        ...conv,
        id: conv.id.toString(),
        elevenlabs_conversation_id: conv.elevenlabs_conversation_id
      }));
      setOngoingConversations(mappedConversations);
    } catch (e) {
      console.error('[LiveSection] load ongoing conversations failed', e);
      toast({
        title: "Error",
        description: "Failed to load active conversations",
        variant: "destructive",
      });
    }
  }, [toast]);

  const loadMessagesForConversation = useCallback(async (conversationId: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('conversation_messages')
        .select('id, message_type, content, created_at, conversation_id')
        .eq('conversation_id', parseInt(conversationId))
        .order('created_at', { ascending: true });
        
      if (error) throw error;
      
      // Map conversation_messages format to MessageRow format
      const mappedMessages = (data || []).map(msg => ({
        id: msg.id.toString(),
        role: msg.message_type,
        content: msg.content,
        created_at: msg.created_at,
        claim_id: '',
        conversation_id: msg.conversation_id.toString()
      }));
      setMessages(mappedMessages as MessageRow[]);
    } catch (e) {
      console.warn('[LiveSection] load messages failed', e);
    } finally {
      setLoading(false);
    }
  }, []);

  const sendAdminGuidance = useCallback(async () => {
    if (!selectedConversationId || !adminMessage.trim()) return;
    
    // Get the selected conversation to find the ElevenLabs ID
    const selectedConv = ongoingConversations.find(c => c.id === selectedConversationId);
    if (!selectedConv || !selectedConv.elevenlabs_conversation_id) {
      toast({
        title: "Error",
        description: "Cannot send guidance: No ElevenLabs conversation ID found",
        variant: "destructive",
      });
      return;
    }
    
    const elevenLabsId = selectedConv.elevenlabs_conversation_id;
    console.log('[Admin Guidance] Attempting to send guidance:', {
      dbConversationId: selectedConversationId,
      elevenLabsId: elevenLabsId,
      message: adminMessage.substring(0, 50) + '...'
    });
    
    try {
      const numericId = parseInt(selectedConversationId);
      
      if (isNaN(numericId)) {
        throw new Error(`Invalid conversation ID: ${selectedConversationId} is not a number`);
      }
      
      // Send via Supabase Realtime broadcast using the ElevenLabs ID
      const channel = supabase.channel(`admin-guidance-${elevenLabsId}`);
      
      await channel.subscribe();
      
      const sendResult = await channel.send({
        type: 'broadcast',
        event: 'admin-guidance',
        payload: {
          message: adminMessage.trim(),
          adminId: 'admin',
          timestamp: Date.now()
        }
      });
      
      console.log('[Admin Guidance] Broadcast result:', sendResult);
      
      toast({
        title: "Guidance Sent",
        description: "Your guidance has been broadcast to the agent",
      });
      
      // Save to database for record keeping
      const { error: dbError } = await supabase
        .from('conversation_messages')
        .insert([{
          conversation_id: numericId,
          message_type: 'admin_guidance',
          content: adminMessage.trim(),
          timestamp_ms: Date.now()
        }]);
      
      if (dbError) {
        console.error('[Admin Guidance] Database error:', dbError);
        throw dbError;
      }
      
      console.log('[Admin Guidance] Successfully saved guidance to database');
      
      setAdminMessage("");
      toast({
        title: "Guidance sent",
        description: "Your guidance has been sent to the agent",
      });
      
      // Refresh messages to show the sent guidance immediately
      if (selectedConversationId) {
        await loadMessagesForConversation(selectedConversationId);
      }
      
      // Clean up channel
      await supabase.removeChannel(channel);
    } catch (e) {
      console.error('[Admin Guidance] Send failed:', e);
      toast({
        title: "Error",
        description: e instanceof Error ? e.message : "Failed to send guidance. Please try again.",
        variant: "destructive",
      });
    }
  }, [selectedConversationId, adminMessage, toast, loadMessagesForConversation, ongoingConversations]);

  useEffect(() => {
    loadOngoingConversations();
    
    // Set up real-time subscriptions for conversations
    const conversationChannel = supabase
      .channel("olivia-conversations-admin")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "conversations" },
        (payload: any) => {
          console.log('[LiveSection] Conversation change:', payload);
          if (payload.eventType === 'INSERT') {
            // New conversation started
            loadOngoingConversations();
          } else if (payload.eventType === 'UPDATE') {
            const conversation = payload.new;
            // If conversation status changed, refresh the list
            if (conversation.status === 'ended' && selectedConversationId === conversation.id.toString()) {
              setSelectedConversationId(null);
              setMessages([]);
            }
            loadOngoingConversations();
          } else if (payload.eventType === 'DELETE') {
            // Conversation deleted
            if (selectedConversationId === payload.old.id.toString()) {
              setSelectedConversationId(null);
              setMessages([]);
            }
            loadOngoingConversations();
          }
        }
      )
      .subscribe();

    // Set up real-time subscriptions for messages
    const messageChannel = supabase
      .channel("olivia-messages-admin")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "conversation_messages" },
        (payload: any) => {
          console.log('[LiveSection] Message change:', payload);
          if (payload.eventType === 'INSERT') {
            const msg = payload.new;
            // Add new message if it's for the selected conversation
            if (selectedConversationId && msg.conversation_id.toString() === selectedConversationId) {
              const mappedMessage = {
                id: msg.id.toString(),
                role: msg.message_type,
                content: msg.content,
                created_at: msg.created_at,
                claim_id: '',
                conversation_id: msg.conversation_id.toString()
              };
              setMessages((prev) => [...prev, mappedMessage]);
            }
          } else if (payload.eventType === 'UPDATE' && selectedConversationId) {
            // Update message if it's for the selected conversation
            const msg = payload.new;
            if (msg.conversation_id.toString() === selectedConversationId) {
              setMessages((prev) => prev.map(m => 
                m.id === msg.id.toString() 
                  ? {
                      id: msg.id.toString(),
                      role: msg.message_type,
                      content: msg.content,
                      created_at: msg.created_at,
                      claim_id: '',
                      conversation_id: msg.conversation_id.toString()
                    }
                  : m
              ));
            }
          } else if (payload.eventType === 'DELETE' && selectedConversationId) {
            // Remove deleted message
            const msg = payload.old;
            if (msg.conversation_id.toString() === selectedConversationId) {
              setMessages((prev) => prev.filter(m => m.id !== msg.id.toString()));
            }
          }
        }
      )
      .subscribe();
    
    return () => { 
      void supabase.removeChannel(conversationChannel);
      void supabase.removeChannel(messageChannel);
    };
  }, [selectedConversationId, loadOngoingConversations]);

  useEffect(() => {
    if (selectedConversationId) {
      loadMessagesForConversation(selectedConversationId);
    }
  }, [selectedConversationId, loadMessagesForConversation]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-foreground">
          Live Conversation Monitor
        </h2>
        <div className="flex items-center gap-2">
          {onBackToClaims && (
            <Button variant="outline" onClick={onBackToClaims}>
              <ArrowLeft className="w-4 h-4 mr-2" /> Back
            </Button>
          )}
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">
              Real-time updates enabled
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Ongoing Conversations List */}
        <Card className="bg-white/90 border border-[hsl(var(--phenix-sage))]">
          <CardHeader>
            <CardTitle className="text-foreground flex items-center gap-2">
              <Users className="w-4 h-4" />
              Active Conversations ({ongoingConversations.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {ongoingConversations.length === 0 ? (
                <div className="text-[hsl(var(--phenix-charcoal-light))]">No active conversations</div>
              ) : (
                ongoingConversations.map((conv) => (
                  <div
                    key={conv.id}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      selectedConversationId === conv.id.toString()
                        ? 'border-[hsl(var(--phenix-primary))] bg-[hsl(var(--phenix-primary))]/10'
                        : 'border-[hsl(var(--phenix-sage))] hover:bg-[hsl(var(--phenix-sage))]/20'
                    }`}
                    onClick={() => setSelectedConversationId(conv.id.toString())}
                  >
                    <div className="text-sm font-medium text-foreground">
                      Claim: {conv.claim_id || 'Unknown'}
                    </div>
                    <div className="text-xs text-[hsl(var(--phenix-charcoal-light))]">
                      User: {conv.user_name || 'Anonymous'}
                    </div>
                    <div className="text-xs text-[hsl(var(--phenix-charcoal-light))]">
                      Started: {new Date(conv.started_at).toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Conversation Transcript */}
        <Card className="lg:col-span-2 bg-white/90 border border-[hsl(var(--phenix-sage))]">
          <CardHeader>
            <CardTitle className="text-foreground flex items-center gap-2">
              <MessagesSquare className="w-4 h-4" />
              Conversation Transcript
              {selectedConversationId && (
                <div className="text-xs text-[hsl(var(--phenix-charcoal-light))] ml-auto">
                  Live updates
                </div>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!selectedConversationId ? (
              <div className="text-[hsl(var(--phenix-charcoal-light))]">
                Select a conversation to view transcript
              </div>
            ) : (
              <>
                {/* Messages Display */}
                <div className="h-80 overflow-y-auto rounded-lg border border-[hsl(var(--phenix-sage))] bg-white/60 p-3">
                  {loading && <div className="text-[hsl(var(--phenix-charcoal-light))]">Loading...</div>}
                  {!loading && messages.length === 0 && (
                    <div className="text-[hsl(var(--phenix-charcoal-light))]">No messages yet.</div>
                  )}
                  {!loading &&
                    messages.map((m) => (
                      <div key={m.id} className="mb-3">
                        <div className="text-xs text-[hsl(var(--phenix-charcoal-light))]">
                          {new Date(m.created_at).toLocaleTimeString()} • {m.role.toUpperCase()}
                        </div>
                        <div
                          className={`px-3 py-2 rounded-lg inline-block max-w-xs ${
                            m.role === "user" 
                              ? "bg-[hsl(var(--phenix-accent))] text-foreground" 
                              : m.role === "admin_guidance"
                              ? "bg-orange-100 border border-orange-300 text-orange-800"
                              : "bg-[hsl(var(--phenix-sage))] text-foreground"
                          }`}
                        >
                          {m.role === "admin_guidance" && (
                            <div className="text-xs font-medium mb-1">Admin Guidance:</div>
                          )}
                          {m.content}
                        </div>
                      </div>
                    ))}
                </div>

                {/* Admin Guidance Input */}
                <div className="flex gap-2">
                  <Input
                    placeholder="Send guidance to the agent..."
                    value={adminMessage}
                    onChange={(e) => setAdminMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && sendAdminGuidance()}
                    className="flex-1"
                  />
                  <Button onClick={sendAdminGuidance} disabled={!adminMessage.trim()}>
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
                <div className="text-xs text-[hsl(var(--phenix-charcoal-light))]">
                  Send guidance messages to help the agent during the conversation
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default LiveSection;
