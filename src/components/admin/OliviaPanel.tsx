// Hidden file

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Copy, RefreshCw, Link2, List, MessagesSquare } from 'lucide-react';

type Claim = {
  id: string;
  title?: string | null;
  claimant_name?: string | null;
  claimant_email?: string | null;
  claimant_phone?: string | null;
  insurer_name?: string | null;
  policy_number?: string | null;
  status: string;
  source?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
};

type MessageRow = {
  id: string;
  role: 'user' | 'ai' | string;
  content: string;
  created_at: string;
  claim_id: string;
  conversation_id?: string | null;
  device_id?: string | null;
};

function generateClaimId() {
  const y = new Date();
  const date = `${y.getFullYear()}${String(y.getMonth() + 1).padStart(2, '0')}${String(y.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `PHX-${date}-${rand}`;
}

function generateToken() {
  const a = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(a).map(b => b.toString(16).padStart(2, '0')).join('');
}

const OliviaPanel: React.FC = () => {
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'create' | 'claims' | 'chat'>('create');

  // form state
  const [claimId, setClaimId] = useState(generateClaimId());
  const [title, setTitle] = useState('');
  const [claimantName, setClaimantName] = useState('');
  const [claimantEmail, setClaimantEmail] = useState('');
  const [claimantPhone, setClaimantPhone] = useState('');
  const [insurerName, setInsurerName] = useState('');
  const [policyNumber, setPolicyNumber] = useState('');
  const [source, setSource] = useState('manual');
  const [notes, setNotes] = useState('');

  const [creating, setCreating] = useState(false);
  const [createdLink, setCreatedLink] = useState<string | null>(null);
  const [createdClaim, setCreatedClaim] = useState<Claim | null>(null);

  // claims list
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loadingClaims, setLoadingClaims] = useState(false);

  // chat viewer
  const [selectedClaimId, setSelectedClaimId] = useState<string>('');
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const customerLink = useMemo(() => {
    const base = window.location.origin;
    // 直接进入聊天页（当前已存在的路由：/chat-new）
    if (!claimId) return '';
    return `${base}/chat-new?claimId=${encodeURIComponent(claimId)}&items=1&insurer=${encodeURIComponent(insurerName || '')}`;
  }, [claimId, insurerName]);

  const copyToClipboard = useCallback(async (text: string) => {
    await navigator.clipboard.writeText(text);
    toast({ title: '已复制到剪贴板', description: text });
  }, [toast]);

  const handleCreateClaimAndLink = async () => {
    setCreating(true);
    setCreatedLink(null);
    setCreatedClaim(null);
    try {
      // 1) upsert claim（id 为 PK，避免重复）
      const payload = {
        id: claimId,
        title: title || null,
        claimant_name: claimantName || null,
        claimant_email: claimantEmail || null,
        claimant_phone: claimantPhone || null,
        insurer_name: insurerName || null,
        policy_number: policyNumber || null,
        status: 'new',
        source: source || null,
        notes: notes || null,
        updated_at: new Date().toISOString(),
      };
      const { data: claimData, error: claimErr } = await supabase
        .from('claims')
        .upsert(payload as any, { onConflict: 'claim_id' })
        .select('*')
        .single();

      if (claimErr) throw claimErr;

      // 2) 生成 demo_links token（便于后续实现基于 token 的单点访问）
      const token = generateToken();
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30); // 30 天
      const { error: linkErr } = await (supabase as any).from('demo_links').insert({
        token,
        claim_id: claimId,
        email: claimantEmail || null,
        expires_at: expiresAt.toISOString(),
        notes: 'Created from Olivia Admin Panel',
      });
      if (linkErr) throw linkErr;

      // 3) 返回用户可用的访问链接（当前采用 claimId 直达聊天）
      const link = `${window.location.origin}/chat-new?claimId=${encodeURIComponent(claimId)}&items=1&insurer=${encodeURIComponent(insurerName || '')}`;

      setCreatedClaim(claimData as any);
      setCreatedLink(link);

      toast({
        title: 'Case 已创建并生成链接',
        description: '你可以复制该链接发送给客户，或在 “Claims” 标签查看列表。',
      });
    } catch (e: any) {
      console.error('[OliviaPanel] create failed', e);
      toast({
        title: '创建失败',
        description: e?.message || '请稍后再试',
        variant: 'destructive',
      } as any);
    } finally {
      setCreating(false);
    }
  };

  const reloadClaims = useCallback(async () => {
    setLoadingClaims(true);
    try {
      const { data, error } = await supabase
        .from('claims')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      setClaims((data as any) || []);
    } catch (e) {
      console.warn('[OliviaPanel] load claims failed', e);
    } finally {
      setLoadingClaims(false);
    }
  }, []);

  const loadMessages = useCallback(async (cid: string) => {
    setLoadingMessages(true);
    try {
      // First find conversations for this claim
      const { data: convos, error: convoError } = await supabase
        .from('conversations')
        .select('id')
        .eq('claim_id', cid);
      
      if (convoError) throw convoError;
      
      if (!convos || convos.length === 0) {
        setMessages([]);
        return;
      }
      
      const conversationIds = convos.map(c => c.id);
      
      const { data, error } = await supabase
        .from('conversation_messages')
        .select('id, message_type, content, created_at, conversation_id')
        .in('conversation_id', conversationIds)
        .order('created_at', { ascending: true });
      
      if (error) throw error;
      
      // Map conversation_messages format to MessageRow format
      const mappedMessages = (data || []).map(msg => ({
        id: msg.id.toString(),
        role: msg.message_type,
        content: msg.content,
        created_at: msg.created_at,
        claim_id: cid,
        conversation_id: msg.conversation_id.toString()
      }));
      setMessages(mappedMessages as MessageRow[]);
    } catch (e) {
      console.warn('[OliviaPanel] load messages failed', e);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  // subscribe realtime for selected claim
  useEffect(() => {
    if (!selectedClaimId) return;
    const channel = supabase
      .channel('olivia-messages')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'conversation_messages' },
        (payload: any) => {
          const msg = payload.new;
          // Check if this message belongs to any conversation for this claim
          supabase
            .from('conversations')
            .select('claim_id')
            .eq('id', msg.conversation_id)
            .single()
            .then(({ data: conv }) => {
              if (conv?.claim_id === selectedClaimId) {
                const mappedMessage = {
                  id: msg.id.toString(),
                  role: msg.message_type,
                  content: msg.content,
                  created_at: msg.created_at,
                  claim_id: selectedClaimId,
                  conversation_id: msg.conversation_id.toString()
                };
                setMessages(prev => [...prev, mappedMessage]);
              }
            });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedClaimId]);

  const openChatForClaim = async (cid: string) => {
    setSelectedClaimId(cid);
    setActiveTab('chat');
    await loadMessages(cid);
  };

  return (
    <div className="w-full">
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
        <TabsList className="grid grid-cols-3 w-full bg-[hsl(var(--phenix-accent))]">
          <TabsTrigger value="create" className="text-[hsl(var(--phenix-charcoal))]">Create Case</TabsTrigger>
          <TabsTrigger value="claims" className="text-[hsl(var(--phenix-charcoal))]">Claims</TabsTrigger>
          <TabsTrigger value="chat" className="text-[hsl(var(--phenix-charcoal))]">Live Chat</TabsTrigger>
        </TabsList>

        <TabsContent value="create" className="mt-4">
          <Card className="bg-white/90 border border-[hsl(var(--phenix-sage))]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[hsl(var(--phenix-charcoal))]">
                <Link2 className="w-5 h-5" />
                New Case & Link
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="claimId">Claim ID</Label>
                  <div className="flex gap-2">
                    <Input id="claimId" value={claimId} onChange={(e) => setClaimId(e.target.value)} />
                    <Button variant="secondary" onClick={() => setClaimId(generateClaimId())}>
                      <RefreshCw className="w-4 h-4 mr-2" /> Regenerate
                    </Button>
                  </div>
                </div>
                <div>
                  <Label htmlFor="title">Title</Label>
                  <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Lost ring at park" />
                </div>
                <div>
                  <Label htmlFor="claimantName">Claimant Name</Label>
                  <Input id="claimantName" value={claimantName} onChange={(e) => setClaimantName(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="claimantEmail">Claimant Email</Label>
                  <Input id="claimantEmail" value={claimantEmail} onChange={(e) => setClaimantEmail(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="claimantPhone">Claimant Phone</Label>
                  <Input id="claimantPhone" value={claimantPhone} onChange={(e) => setClaimantPhone(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="insurerName">Insurer</Label>
                  <Input id="insurerName" value={insurerName} onChange={(e) => setInsurerName(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="policyNumber">Policy #</Label>
                  <Input id="policyNumber" value={policyNumber} onChange={(e) => setPolicyNumber(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="source">Source</Label>
                  <Input id="source" value={source} onChange={(e) => setSource(e.target.value)} placeholder="email | pdf | api | manual" />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Input id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Any notes..." />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Button onClick={handleCreateClaimAndLink} disabled={creating} className="bg-[hsl(var(--phenix-gold))] text-[hsl(var(--phenix-charcoal))] hover:bg-[hsl(var(--phenix-gold-dark))]">
                  {creating ? 'Creating...' : 'Create Case & Generate Link'}
                </Button>
                <Button variant="outline" onClick={() => {
                  setClaimId(generateClaimId());
                  setTitle('');
                  setClaimantName('');
                  setClaimantEmail('');
                  setClaimantPhone('');
                  setInsurerName('');
                  setPolicyNumber('');
                  setSource('manual');
                  setNotes('');
                  setCreatedLink(null);
                  setCreatedClaim(null);
                }}>
                  Reset
                </Button>
              </div>

              {createdLink && (
                <div className="mt-4 p-3 rounded-lg bg-[hsl(var(--phenix-accent))] border border-[hsl(var(--phenix-sage))]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">Customer Link</div>
                      <div className="font-medium text-[hsl(var(--phenix-charcoal))] truncate">{createdLink}</div>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => copyToClipboard(createdLink)}>
                      <Copy className="w-4 h-4 mr-2" /> Copy
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="claims" className="mt-4">
          <Card className="bg-white/90 border border-[hsl(var(--phenix-sage))]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[hsl(var(--phenix-charcoal))]">
                <List className="w-5 h-5" />
                Claims
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-3">
                <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">
                  最近 50 条
                </div>
                <Button variant="outline" onClick={reloadClaims}>
                  <RefreshCw className="w-4 h-4 mr-2" /> Refresh
                </Button>
              </div>
              <div className="space-y-2">
                {loadingClaims && <div className="text-[hsl(var(--phenix-charcoal-light))]">Loading...</div>}
                {!loadingClaims && claims.length === 0 && (
                  <div className="text-[hsl(var(--phenix-charcoal-light))]">No claims yet.</div>
                )}
                {!loadingClaims && claims.map((c) => (
                  <div key={c.id} className="p-3 rounded-lg border border-[hsl(var(--phenix-sage))] bg-white/80 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium text-[hsl(var(--phenix-charcoal))] truncate">{c.id} • {c.title || 'Untitled'}</div>
                      <div className="text-xs text-[hsl(var(--phenix-charcoal-light))] truncate">
                        {c.claimant_name || '-'} • {c.insurer_name || '-'} • {new Date(c.created_at).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="secondary" onClick={() => openChatForClaim(c.id)}>
                        <MessagesSquare className="w-4 h-4 mr-2" /> Live Chat
                      </Button>
                      <Button variant="outline" onClick={() => copyToClipboard(`${window.location.origin}/chat-new?claimId=${encodeURIComponent(c.id)}&items=1&insurer=${encodeURIComponent(c.insurer_name || '')}`)}>
                        <Copy className="w-4 h-4 mr-2" /> Copy Link
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="chat" className="mt-4">
          <Card className="bg-white/90 border border-[hsl(var(--phenix-sage))]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[hsl(var(--phenix-charcoal))]">
                <MessagesSquare className="w-5 h-5" />
                Live Chat Viewer {selectedClaimId ? `• ${selectedClaimId}` : ''}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!selectedClaimId ? (
                <div className="text-[hsl(var(--phenix-charcoal-light))]">在 “Claims” 标签选择一个 Case 查看实时聊天。</div>
              ) : (
                <div className="space-y-3">
                  {loadingMessages && <div className="text-[hsl(var(--phenix-charcoal-light))]">Loading messages...</div>}
                  <div className="h-72 overflow-y-auto rounded-lg border border-[hsl(var(--phenix-sage))] bg-white/60 p-3">
                    {messages.length === 0 ? (
                      <div className="text-[hsl(var(--phenix-charcoal-light))]">No messages yet.</div>
                    ) : (
                      messages.map(m => (
                        <div key={m.id} className="mb-3">
                          <div className="text-xs text-[hsl(var(--phenix-charcoal-light))]">
                            {new Date(m.created_at).toLocaleTimeString()} • {m.role.toUpperCase()}
                          </div>
                          <div className={`px-3 py-2 rounded-lg inline-block ${m.role === 'user' ? 'bg-[hsl(var(--phenix-accent))]' : 'bg-[hsl(var(--phenix-sage))]'} text-[hsl(var(--phenix-charcoal))]`}>
                            {m.content}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="text-xs text-[hsl(var(--phenix-charcoal-light))]">
                    提示：此处仅查看。不影响用户侧。后续可加入 Admin Intervention。
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default OliviaPanel;
