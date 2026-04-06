// Hidden file
import React from "react";
import { Inbox, ClipboardList, Radio, BarChart3, Settings as SettingsIcon, LogOut } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { startDemoRun } from "@/demo/demoData";
import { useToast } from "@/hooks/use-toast";

export type OliviaNavKey = "inbox" | "claims" | "live" | "analytics" | "settings";

const items: { key: OliviaNavKey; title: string; icon: React.ComponentType<any> }[] = [
  { key: "inbox", title: "Inbox", icon: Inbox },
  { key: "claims", title: "Claims", icon: ClipboardList },
  { key: "live", title: "Live", icon: Radio },
  { key: "analytics", title: "Analytics", icon: BarChart3 },
  { key: "settings", title: "Settings", icon: SettingsIcon },
];

interface AppSidebarProps {
  current: OliviaNavKey;
  onNavigate: (key: OliviaNavKey) => void;
}

export function AppSidebar({ current, onNavigate }: AppSidebarProps) {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const navigate = useNavigate();
  const { toast } = useToast();
  const getCls = (key: OliviaNavKey) =>
    key === current ? "bg-muted text-primary font-medium" : "hover:bg-muted/50";
  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Olivia</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.key}>
                  <SidebarMenuButton asChild>
                    <button
                      onClick={() => onNavigate(item.key)}
                      className={`flex items-center w-full text-left rounded-md px-2 py-1.5 text-base ${getCls(item.key)}`}
                    >
                      <item.icon className="mr-2 h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </button>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarFooter>
          <div className="w-full flex flex-col gap-2">
            <button
              onClick={async () => {
                try {
                  const res = await startDemoRun();
                  toast({ title: "Demo started", description: `Created ${res.claimId}. Opening customer view...` } as any);
                  window.open(res.link, "_blank", "noopener,noreferrer");
                } catch (e: any) {
                  console.error("[Sidebar] start demo failed", e);
                  toast({ title: "Failed to start demo", description: e?.message || "Try again.", variant: "destructive" } as any);
                }
              }}
              className="flex items-center w-full text-left rounded-md px-2 py-1.5 hover:bg-muted/50 text-base"
            >
              {!collapsed && <span>Start Demo</span>}
              {collapsed && <span className="sr-only">Start Demo</span>}
            </button>
            <button
              onClick={async () => {
                try {
                  await supabase.auth.signOut();
                } finally {
                  navigate("/");
                }
              }}
              className="flex items-center w-full text-left rounded-md px-2 py-1.5 hover:bg-muted/50 text-base"
            >
              <LogOut className="mr-2 h-4 w-4" />
              {!collapsed && <span>Logout</span>}
            </button>
          </div>
        </SidebarFooter>
      </SidebarContent>
    </Sidebar>
  );
}

export default AppSidebar;
