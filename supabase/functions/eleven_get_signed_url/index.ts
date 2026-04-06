// Supabase Edge Function: eleven_get_signed_url
// Generates a signed WebSocket URL for ElevenLabs Conversational AI using the secret ELEVENLABS_API_KEY
// Endpoint: POST /functions/v1/eleven_get_signed_url  { agentId: string }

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

  const agentId = body?.agentId || body?.agent_id;
  const dynamicVariables = body?.dynamicVariables || {};
  if (!agentId) return json({ error: "Missing 'agentId'" }, { status: 400 });

  console.log("Dynamic variables received:", dynamicVariables);

  const apiKey = Deno.env.get("ELEVENLABS_API_KEY");
  if (!apiKey) return json({ error: "Server misconfig: ELEVENLABS_API_KEY not set" }, { status: 500 });

  try {
    const headers = new Headers();
    headers.set("xi-api-key", apiKey);
    headers.set("content-type", "application/json");

    // Build URL with dynamic variables if provided
    let url = `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(agentId)}`;
    
    // Add dynamic variables as query parameters
    if (Object.keys(dynamicVariables).length > 0) {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(dynamicVariables)) {
        params.append(key, String(value));
      }
      url += `&${params.toString()}`;
    }

    console.log("Requesting signed URL with:", url);

    const resp = await fetch(url, { method: "GET", headers });

    if (!resp.ok) {
      const text = await resp.text();
      return json({ error: "Failed to get signed URL", status: resp.status, details: text }, { status: 502 });
    }

    const data = await resp.json();
    const signed = data?.signed_url || data?.signedUrl || data?.url || null;
    if (!signed) return json({ error: "Malformed response from ElevenLabs" }, { status: 502 });

    return json({ signed_url: signed });
  } catch (e) {
    return json({ error: "Unexpected error", details: String(e) }, { status: 500 });
  }
});
