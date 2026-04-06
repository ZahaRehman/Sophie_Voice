// Hidden file
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Copy, Link2, RefreshCw, List, MessagesSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ClaimsSectionProps {
  onOpenLive: (claimId: string) => void;
}

function generateClaimId() {
  const y = new Date();
  const date = `${y.getFullYear()}${String(y.getMonth() + 1).padStart(2, "0")}${String(y.getDate()).padStart(2, "0")}`;
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `PHX-${date}-${rand}`;
}

function generateToken() {
  const a = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(a).map((b) => b.toString(16).padStart(2, "0")).join("");
}

type Claim = {
  id: string;
  claim_id?: string | null;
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
  token?: string | null;
};

const ClaimsSection: React.FC<ClaimsSectionProps> = ({ onOpenLive }) => {
  const { toast } = useToast();

  // form state
  const [claimId, setClaimId] = useState(generateClaimId());
  const [title, setTitle] = useState("");
  const [claimantName, setClaimantName] = useState("");
  const [claimantEmail, setClaimantEmail] = useState("");
  const [claimantPhone, setClaimantPhone] = useState("");
  const [insurerName, setInsurerName] = useState("Suncorp Insurance");
  const [policyNumber, setPolicyNumber] = useState("");
  const [source, setSource] = useState("manual");
  const [notes, setNotes] = useState("");
  const [creating, setCreating] = useState(false);
  const [createdLink, setCreatedLink] = useState<string | null>(null);
  const [currentToken, setCurrentToken] = useState<string | null>(null);

  // claims list
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loadingClaims, setLoadingClaims] = useState(false);

  const customerLink = useMemo(() => {
    const base = window.location.origin;
    if (!claimId) return "";
    const params = new URLSearchParams({
      claimId: claimId,
      items: '1',
      insurer: insurerName || ''
    });
    if (currentToken) {
      params.set('token', currentToken);
    }
    return `${base}/chat-new?${params.toString()}`;
  }, [claimId, insurerName, currentToken]);

  const copyToClipboard = useCallback(async (text: string) => {
    await navigator.clipboard.writeText(text);
    toast({ title: "Copied to clipboard", description: text });
  }, [toast]);

  const handleCreateClaimAndLink = async () => {
    setCreating(true);
    setCreatedLink(null);
    try {
      const isDemo = claimId.includes("DEMO") || claimId.includes("TEST");
      const payload = {
        id: claimId,
        title: title || null,
        claimant_name: claimantName || null,
        claimant_email: claimantEmail || null,
        claimant_phone: claimantPhone || null,
        insurer_name: insurerName || null,
        policy_number: policyNumber || null,
        status: "new",
        source: source || null,
        notes: notes || null,
        is_demo: isDemo,  // Mark demo claims for security isolation
        updated_at: new Date().toISOString(),
      };
      const { error: claimErr } = await supabase.from("claims").upsert(payload as any, { onConflict: "claim_id" });
      if (claimErr) throw claimErr;

      const token = generateToken();
      setCurrentToken(token);
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
      const { error: linkErr } = await (supabase as any).from("demo_links").insert({
        token,
        claim_id: claimId,
        email: claimantEmail || null,
        expires_at: expiresAt.toISOString(),
        notes: "Created from Olivia Admin Panel",
      });
      if (linkErr) throw linkErr;

      const link = `${window.location.origin}/chat-new?claimId=${encodeURIComponent(claimId)}&items=1&insurer=${encodeURIComponent(
        insurerName || ""
      )}&token=${encodeURIComponent(token)}`;
      setCreatedLink(link);
      toast({ title: "Case created and link generated", description: "Copy the link to send to the customer, or see it in the list below." });
    } catch (e: any) {
      console.error("[ClaimsSection] create failed", e);
      toast({ title: "Creation failed", description: e?.message || "Please try again later", variant: "destructive" } as any);
    } finally {
      setCreating(false);
    }
  };

  const reloadClaims = useCallback(async () => {
    setLoadingClaims(true);
    try {
      const { data, error } = await supabase
        .from("claims")
        .select(`
          *,
          demo_links(token)
        `)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      const claimsWithTokens = (data || []).map((claim: any) => ({
        ...claim,
        claim_id: claim.claim_id || claim.id,
        token: claim.demo_links?.[0]?.token || null
      }));
      setClaims(claimsWithTokens);
    } catch (e) {
      console.warn("[ClaimsSection] load claims failed", e);
    } finally {
      setLoadingClaims(false);
    }
  }, []);

  useEffect(() => {
    reloadClaims();
  }, [reloadClaims]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-white/90 border border-[hsl(var(--phenix-sage))]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <Link2 className="w-5 h-5" /> New Case & Link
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
                {creating ? "Creating..." : "Create Case & Generate Link"}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setClaimId(generateClaimId());
                  setTitle("");
                  setClaimantName("");
                  setClaimantEmail("");
                  setClaimantPhone("");
                  setInsurerName("Suncorp Insurance");
                  setPolicyNumber("");
                  setSource("manual");
                  setNotes("");
                  setCreatedLink(null);
                  setCurrentToken(null);
                }}
              >
                Reset
              </Button>
            </div>

            {createdLink && (
              <div className="mt-4 p-3 rounded-lg bg-[hsl(var(--phenix-accent))] border border-[hsl(var(--phenix-sage))]">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">Customer Link</div>
                    <div className="font-medium text-foreground truncate">{createdLink}</div>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => copyToClipboard(createdLink)}>
                    <Copy className="w-4 h-4 mr-2" /> Copy
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white/90 border border-[hsl(var(--phenix-sage))]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <List className="w-5 h-5" /> Claims
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">Latest 50</div>
              <Button variant="outline" onClick={reloadClaims}>
                <RefreshCw className="w-4 h-4 mr-2" /> Refresh
              </Button>
            </div>
            <div className="space-y-2">
              {loadingClaims && <div className="text-[hsl(var(--phenix-charcoal-light))]">Loading...</div>}
              {!loadingClaims && claims.length === 0 && (
                <div className="text-[hsl(var(--phenix-charcoal-light))]">No claims yet.</div>
              )}
              {!loadingClaims &&
                claims.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-lg border border-[hsl(var(--phenix-sage))] bg-white/80 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-foreground truncate">
                        {c.id} • {c.title || "Untitled"}
                      </div>
                      <div className="text-xs text-[hsl(var(--phenix-charcoal-light))] truncate">
                        {c.claimant_name || "-"} • {c.insurer_name || "-"} • {new Date(c.created_at).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="secondary" onClick={() => onOpenLive(c.id)}>
                        <MessagesSquare className="w-4 h-4 mr-2" /> Live Chat
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          const params = new URLSearchParams({
                            claimId: c.claim_id || c.id,
                            items: '1',
                            insurer: c.insurer_name || ''
                          });
                          if (c.token) {
                            params.set('token', c.token);
                          }
                          const link = `${window.location.origin}/chat-new?${params.toString()}`;
                          navigator.clipboard.writeText(link);
                          toast({ title: "Link copied", description: link });
                        }}
                      >
                        <Copy className="w-4 h-4 mr-2" /> Copy Link
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ClaimsSection;
