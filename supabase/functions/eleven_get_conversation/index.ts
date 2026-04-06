// Supabase Edge Function: eleven_get_conversation
// Returns conversation details (including transcript) from ElevenLabs by conversationId
// Endpoint: POST /functions/v1/eleven_get_conversation  { conversationId: string }

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

function json(data: unknown, init: ResponseInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("content-type", "application/json");
  headers.set("access-control-allow-origin", "*");
  headers.set("access-control-allow-headers", "authorization, x-client-info, apikey, content-type");
  headers.set("access-control-allow-methods", "POST, GET, OPTIONS");
  return new Response(JSON.stringify(data), { ...init, headers });
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return json({ ok: true });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, { status: 405 });

  let body: any = {};
  try {
    body = await req.json();
  } catch (_) {}

  const conversationId = body?.conversationId || body?.conversation_id;
  if (!conversationId) return json({ error: "Missing 'conversationId'" }, { status: 400 });

  const apiKey = Deno.env.get("ELEVENLABS_API_KEY");
  if (!apiKey) return json({ error: "Server misconfig: ELEVENLABS_API_KEY not set" }, { status: 500 });

  try {
    const headers = new Headers();
    headers.set("xi-api-key", apiKey);

    const url = `https://api.elevenlabs.io/v1/convai/conversations/${encodeURIComponent(conversationId)}`;
    const resp = await fetch(url, { method: "GET", headers });

    if (!resp.ok) {
      const text = await resp.text();
      return json({ error: "Failed to fetch conversation", status: resp.status, details: text }, { status: 502 });
    }

    const data = await resp.json();
    return json(data);
  } catch (e) {
    return json({ error: "Unexpected error", details: String(e) }, { status: 500 });
  }
});
