import { supabase } from "@/integrations/supabase/client";

export type DemoSeedResult = {
  claimId: string;
  token: string;
  link: string;
};

function generateToken() {
  const a = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(a).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function startDemoRun(): Promise<DemoSeedResult> {
  const runId = Date.now();
  const claimId = `DEMO-MARGARET-${runId}`;
  const token = generateToken();

  const base = window.location.origin;
  const link = `${base}/chat-new?claimId=${encodeURIComponent(claimId)}&items=1&insurer=${encodeURIComponent(
    "Suncorp Insurance"
  )}&name=${encodeURIComponent("Margaret Johnson")}`;

  // 1) Create claim from Suncorp intake - marked as demo for security
  await supabase.from("claims").insert({
    claim_id: claimId,
    title: "Jewelry Theft – Gold Necklace",
    claimant_name: "Margaret Johnson",
    claimant_email: "margaret.johnson@example.com",
    insurer_name: "Suncorp Insurance",
    policy_number: "SUN-CTX-019283",
    status: "new",
    source: "demo",
    is_demo: true,  // Critical: Mark as demo claim for security isolation
    notes: "Intake via Suncorp PDF. Auto-generated link sent to claimant.",
    updated_at: new Date().toISOString(),
  } as any);

  // 2) Unique demo link
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);
  await (supabase as any).from("demo_links").insert({
    token,
    claim_id: claimId,
    email: "margaret.johnson@example.com",
    expires_at: expiresAt.toISOString(),
    notes: "Auto-generated from admin demo flow (Suncorp).",
  });

  // 3) Seed initial conversation + messages
  const conversationId = `CONV-${runId}`;
  await supabase.from("conversations").insert({
    id: conversationId,
    claim_id: claimId,
    status: "active",
    device_id: "demo-device",
    agent_id: "sophie",
  } as any);

  const now = new Date();
  const messages = [
    {
      id: `MSG-${runId}-1`,
      role: "assistant",
      content:
        "Hello Margaret, I’m Sophie, your claims assistant. I understand you’ve had some jewelry stolen. I’ll help with your gold necklace today.",
      claim_id: claimId,
      conversation_id: conversationId,
      device_id: "demo-device",
      created_at: new Date(now.getTime()).toISOString(),
    },
    {
      id: `MSG-${runId}-2`,
      role: "assistant",
      content:
        "I’ll need a couple of details and any documents or photos you have. A purchase receipt, certificate or a photo of the necklace works.",
      claim_id: claimId,
      conversation_id: conversationId,
      device_id: "demo-device",
      created_at: new Date(now.getTime() + 1000).toISOString(),
    },
    {
      id: `MSG-${runId}-3`,
      role: "user",
      content: "I’ve uploaded a clear photo of the necklace and I paid about $900 at Tiffany Melbourne around 5 years ago.",
      claim_id: claimId,
      conversation_id: conversationId,
      device_id: "demo-device",
      created_at: new Date(now.getTime() + 2000).toISOString(),
    },
  ];
  await supabase.from("conversation_messages").insert(
    messages.map(msg => ({
      id: parseInt(msg.id.replace("MSG-", "").replace(`${runId}-`, "")),
      message_type: msg.role,
      content: msg.content,
      conversation_id: parseInt(conversationId.replace("CONV-", "")),
      created_at: msg.created_at,
      timestamp_ms: new Date(msg.created_at).getTime()
    }))
  );

  // 4) Seed one evidence file (photo)
  await supabase.from("evidence").insert({
    claim_id: claimId,
    type: "image",
    name: "Necklace photo",
    url: "/placeholder.svg",
  } as any);

  return { claimId, token, link };
}
