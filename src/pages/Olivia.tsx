// Hidden file
import React, { useEffect, useState } from "react";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import AppSidebar, { OliviaNavKey } from "@/components/admin/AppSidebar";
import InboxSection from "@/components/admin/sections/Inbox";
import ClaimsSection from "@/components/admin/sections/Claims";
import LiveSection from "@/components/admin/sections/Live";
import AnalyticsSection from "@/components/admin/sections/Analytics";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
const OliviaPage: React.FC = () => {
  const [view, setView] = useState<OliviaNavKey>("claims");
  const [selectedClaimId, setSelectedClaimId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Olivia Admin Console | Phenix";
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast.error('Please login to access the admin panel');
        navigate('/auth');
        return;
      }

      // Check if user is admin
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (profile?.role !== 'admin') {
        toast.error('You do not have admin access');
        navigate('/');
        return;
      }

      setIsAdmin(true);
    } catch (error) {
      console.error('Auth check error:', error);
      toast.error('Authentication error');
      navigate('/auth');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-lg">Loading admin panel...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }
  return (
    <SidebarProvider>
      <header className="h-12 flex items-center border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <SidebarTrigger className="ml-2" />
        <h1 className="ml-3 text-sm font-semibold text-foreground">Olivia Admin Console</h1>
        <div className="ml-auto mr-3 flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => navigate("/")}
          >
            Exit
          </Button>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-3rem)] w-full">
        <AppSidebar current={view} onNavigate={setView} />

        <SidebarInset className="flex-1">
          <main className="p-4 md:p-6">
            {view === "inbox" && <InboxSection />}
            {view === "claims" && (
              <ClaimsSection
                onOpenLive={(cid) => {
                  setSelectedClaimId(cid);
                  setView("live");
                }}
              />
            )}
            {view === "live" && (
              <LiveSection
                claimId={selectedClaimId}
                onBackToClaims={() => setView("claims")}
              />
            )}
            {view === "analytics" && (
              <AnalyticsSection />
            )}
            {view === "settings" && (
              <div className="text-muted-foreground">Settings coming soon.</div>
            )}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default OliviaPage;
