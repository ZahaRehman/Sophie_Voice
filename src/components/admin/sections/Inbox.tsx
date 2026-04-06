// Hidden file
import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { Activity, Briefcase, Images, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { startDemoRun } from "@/demo/demoData";
const StatCard = ({ title, value, icon: Icon }: { title: string; value: number | string; icon: any }) => (
  <Card className="bg-white/90 border border-[hsl(var(--phenix-sage))]">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium text-foreground">{title}</CardTitle>
      <Icon className="h-4 w-4 text-[hsl(var(--phenix-charcoal-light))]" />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold text-foreground">{value}</div>
    </CardContent>
  </Card>
);

const InboxSection: React.FC = () => {
  const [claimsCount, setClaimsCount] = useState<number>(0);
  const [activeConvos, setActiveConvos] = useState<number>(0);
  const [evidenceCount, setEvidenceCount] = useState<number>(0);
  const [todayNew, setTodayNew] = useState<number>(0);
const [intakes, setIntakes] = useState<Array<any>>([]);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    const load = async () => {
      const [{ data: claims }, { data: convos }, { data: ev }, { data: links }] = await Promise.all([
        supabase.from("claims").select("id, created_at").order("created_at", { ascending: false }).limit(200),
        supabase.from("conversations").select("id, status").eq("status", "active"),
        supabase.from("evidence").select("id"),
        (supabase as any).from("demo_links").select("token, claim_id, email, created_at").order("created_at", { ascending: false }).limit(5),
      ]);

      setClaimsCount(claims?.length || 0);
      setActiveConvos(convos?.length || 0);
      setEvidenceCount(ev?.length || 0);

      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const newToday = (claims || []).filter((c: any) => new Date(c.created_at) >= start).length;
      setTodayNew(newToday);

      // join with claims meta for display
      if (links && links.length > 0) {
        const ids = links.map((l: any) => l.claim_id);
        const { data: claimMeta } = await supabase
          .from("claims")
          .select("claim_id, title, insurer_name, claimant_name")
          .in("claim_id", ids);
        const map = new Map((claimMeta || []).map((c: any) => [c.claim_id, c]));
        const enriched = links.map((l: any) => ({
          ...l,
          claim: map.get(l.claim_id) || null,
        }));
        setIntakes(enriched);
      } else {
        setIntakes([]);
      }
    };

    load();
  }, []);
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-end">
        <Button size="sm" variant="default" disabled={seeding} onClick={async () => { try { setSeeding(true); const res = await startDemoRun(); window.open(res.link, "_blank"); } catch (e) { console.error("Start flow failed", e); } finally { setSeeding(false); } }}>
          {seeding ? "Starting..." : "Start Flow"}
        </Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Claims" value={claimsCount} icon={Briefcase} />
        <StatCard title="Active Conversations" value={activeConvos} icon={Activity} />
        <StatCard title="Evidence Items" value={evidenceCount} icon={Images} />
        <StatCard title="Today New" value={todayNew} icon={MessageSquare} />
      </div>

      <Card className="bg-white/90 border border-[hsl(var(--phenix-sage))]">
        <CardHeader>
          <CardTitle className="text-foreground">Recent Intake (Links Sent)</CardTitle>
        </CardHeader>
        <CardContent>
          {intakes.length === 0 ? (
            <div className="text-[hsl(var(--phenix-charcoal-light))]">No recent intake links.</div>
          ) : (
            <div className="space-y-2">
              {intakes.map((it: any) => {
                const c = it.claim || {};
                const link = `${window.location.origin}/chat-new?claimId=${encodeURIComponent(it.claim_id)}&items=1&insurer=${encodeURIComponent(
                  c.insurer_name || ""
                )}`;
                return (
                  <div key={`${it.claim_id}-${it.token}`} className="p-3 rounded-lg border border-[hsl(var(--phenix-sage))] bg-white/80 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium text-foreground truncate">
                        {it.claim_id} • {c.title || "Untitled"}
                      </div>
                      <div className="text-xs text-[hsl(var(--phenix-charcoal-light))] truncate">
                        {c.claimant_name || "-"} • {c.insurer_name || "-"} • {new Date(it.created_at).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="secondary" onClick={() => window.open(link, "_blank")}>Open Customer View</Button>
                      <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(link)}>Copy Link</Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default InboxSection;
