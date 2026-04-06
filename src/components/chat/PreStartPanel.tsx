import React, { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
interface PreStartPanelProps {
  claimId: string;
  customerName: string;
  insurer: string;
  items: { name: string; completed?: boolean }[];
  evidence: { name: string; uploadedAt?: Date }[];
  claimDataJson: string;
  claimDataError: string | null;
  onClaimDataChange: (value: string) => void;
  onStart: () => void;
  disabled?: boolean;
}

// 👇 mock “API response” shape – just for clarity
type MockClaimApiResponse = {
  claimId: string;
  insurer: string;
  claimant: {
    fullName: string;
    city: string;
  };
  incident: {
    lossDate: string; // ISO date string
    reportedDate: string; // ISO date string
    lossCity: string;
  };
  items: Array<{
    id: number;
    name: string;
    brand?: string;
    description?: string;
    status: "" | "lost" | "stolen";
    lossDate?: string;
  }>;
};

// 👇 this simulates a backend call: send claimId, get claim details back
function mockFetchClaimData(params: {
  claimId: string;
  customerName: string;
  insurer: string;
}): Promise<MockClaimApiResponse> {
  const { claimId, customerName, insurer } = params;

  // in real life, backend would look this up in a DB
  const [firstName, ...rest] = customerName.split(" ");
  const lastName = rest.join(" ") || "Customer";

  const response: MockClaimApiResponse = {
    claimId,
    insurer,
    claimant: {
      fullName: `${firstName} ${lastName}`,
      city: "Melbourne", // or leave empty if unknown
    },
    incident: {
      lossDate: "2025-01-15",
      reportedDate: "2025-01-17",
      lossCity: "Melbourne",
    },
    items: [
      {
        id: 1,
        name: "Gold necklace",
        brand: "Tiffany & Co", // optional – you can delete this
        description: "Fine curb chain", // optional
        status: "stolen", // or 'lost' or '' (unknown)
        lossDate: "2025-01-15",
      },
    ],
  };

  // simulate network latency so it feels like an API call
  return new Promise((resolve) => {
    setTimeout(() => resolve(response), 300);
  });
}

const PreStartPanel: React.FC<PreStartPanelProps> = ({
  claimId,
  customerName,
  insurer,
  items,
  evidence,
  claimDataJson,
  claimDataError,
  onClaimDataChange,
  onStart,
  disabled = false,
}) => {
  const completedCount = items.filter((i) => i.completed).length;
  const progress = items.length ? Math.round((completedCount / items.length) * 100) : 0;
  const recentEvidence = evidence.slice(-3).reverse();

  // ⬇️ Auto-load claim data on mount via mock "API"
  useEffect(() => {
    // if user already typed JSON, or you loaded it from somewhere else, don't overwrite it
    if (claimDataJson.trim()) return;

    let cancelled = false;

    async function loadClaimData() {
      try {
        const data = await mockFetchClaimData({ claimId, customerName, insurer });
        if (cancelled) return;
        const prettyJson = JSON.stringify(data, null, 2);
        onClaimDataChange(prettyJson);
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to load mock claim data", err);
        // you could also surface an error string via claimDataError if you want
      }
    }

    loadClaimData();

    // cleanup in case the component unmounts while "loading"
    return () => {
      cancelled = true;
    };
  }, [claimId, customerName, insurer, claimDataJson, onClaimDataChange]);

  return (
    <div className="space-y-4">
      <Card className="border-[hsl(var(--phenix-sage))] bg-white/90">
        <CardHeader>
          <CardTitle className="text-[hsl(var(--phenix-charcoal))]">Welcome, {customerName}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-[hsl(var(--phenix-charcoal-light))]">
            You’re about to speak with Sophie, your PHENIX claims assistant. This call helps verify your claim details
            and collect any missing evidence.
          </p>
          <ul className="list-disc pl-5 text-sm text-[hsl(var(--phenix-charcoal))] space-y-2">
            <li>Have your receipts, photos, or certificates handy (if available).</li>
            <li>You can interrupt Sophie anytime by speaking.</li>
            <li>If you prefer, switch to Chat mode using the chat icon.</li>
          </ul>

          <Button onClick={onStart} size="lg" className="w-full" disabled={disabled}>
            {disabled ? "Preview Mode - Conversation Already Started" : "Start Conversation"}
          </Button>
          {disabled && (
            <p className="text-sm text-[hsl(var(--phenix-charcoal-light))] text-center mt-2">
              This is a preview of a previously used demo link. You can view the conversation history but cannot start a new conversation.
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="border-[hsl(var(--phenix-sage))] bg-white/90">
        <CardHeader>
          <CardTitle className="text-[hsl(var(--phenix-charcoal))]">Your Claim Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">
            {insurer} · Claim {claimId}
          </div>
          <div className="flex items-center gap-3">
            <div className="w-48 md:w-64 h-2 rounded-full bg-[hsl(var(--phenix-sage))]/30 overflow-hidden">
              <div
                className="h-full bg-[hsl(var(--phenix-gold))] transition-[width] duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="text-xs text-[hsl(var(--phenix-charcoal-light))]">
              {completedCount}/{items.length} items
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {items.map((it, idx) => (
              <div
                key={`${it.name}-${idx}`}
                className={`p-3 rounded-xl border ${it.completed ? "border-[hsl(var(--phenix-gold))] bg-[hsl(var(--phenix-gold))]/10" : "border-[hsl(var(--phenix-sage))] bg-white"}`}
              >
                <div className="text-sm font-medium text-[hsl(var(--phenix-charcoal))]">{it.name}</div>
                <div className="text-xs text-[hsl(var(--phenix-charcoal-light))] mt-1">
                  {it.completed ? "Verified" : "Pending"}
                </div>
              </div>
            ))}
          </div>
          <div>
            <div className="text-sm font-medium text-[hsl(var(--phenix-charcoal))] mb-1">Recent attachments</div>
            {recentEvidence.length ? (
              <ul className="text-sm text-[hsl(var(--phenix-charcoal))] space-y-1">
                {recentEvidence.map((e, i) => (
                  <li key={`${e.name}-${i}`} className="flex items-center justify-between">
                    <span className="truncate">{e.name}</span>
                    <span className="text-[hsl(var(--phenix-charcoal-light))] text-xs">
                      {e.uploadedAt ? new Date(e.uploadedAt).toLocaleDateString() : ""}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">No attachments yet</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PreStartPanel;
