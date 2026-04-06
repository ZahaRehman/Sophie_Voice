// Hidden file
import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { Activity, Briefcase, FileText, BarChart3, Calendar } from "lucide-react";

const Metric = ({ label, value, icon: Icon }: { label: string; value: number | string; icon: any }) => (
  <Card className="bg-white/90 border border-[hsl(var(--phenix-sage))]">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium text-foreground">{label}</CardTitle>
      <Icon className="h-4 w-4 text-[hsl(var(--phenix-charcoal-light))]" />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold text-foreground">{value}</div>
    </CardContent>
  </Card>
);

const AnalyticsSection: React.FC = () => {
  const [stats, setStats] = useState({
    claims: 0,
    completed: 0,
    valuations: 0,
    activeConvos: 0,
    visits: 0,
  });

  useEffect(() => {
    const load = async () => {
      const [{ data: claims }, { data: completed }, { data: vals }, { data: convos }, { data: appts }] = await Promise.all([
        supabase.from("claims").select("id"),
        supabase.from("claims").select("id").eq("status", "completed"),
        (supabase as any).from("valuations").select("id"),
        supabase.from("conversations").select("id").eq("status", "active"),
        (supabase as any).from("appointments").select("id"),
      ]);
      setStats({
        claims: claims?.length || 0,
        completed: completed?.length || 0,
        valuations: vals?.length || 0,
        activeConvos: convos?.length || 0,
        visits: appts?.length || 0,
      });
    };
    load();
  }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
      <Metric label="Total Claims" value={stats.claims} icon={Briefcase} />
      <Metric label="Completed Claims" value={stats.completed} icon={BarChart3} />
      <Metric label="Valuations / Quotes" value={stats.valuations} icon={FileText} />
      <Metric label="Active Conversations" value={stats.activeConvos} icon={Activity} />
      <Metric label="Scheduled Visits" value={stats.visits} icon={Calendar} />
    </div>
  );
};

export default AnalyticsSection;
