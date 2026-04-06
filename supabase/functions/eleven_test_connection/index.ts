// Test ElevenLabs API connection
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  
  console.log("Testing ElevenLabs connection...");
  console.log("Request method:", req.method);
  console.log("Request URL:", req.url);
  
  console.log("Testing ElevenLabs connection...");
  
  const apiKey = Deno.env.get("ELEVENLABS_API_KEY");
  if (!apiKey) {
    console.error("ELEVENLABS_API_KEY not found");
    return new Response(
      JSON.stringify({ error: "ELEVENLABS_API_KEY not set" }), 
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
  
  console.log("API key found, length:", apiKey.length);
  
  try {
    // Test 1: Get user info
    console.log("Testing user info endpoint...");
    const userResponse = await fetch("https://api.elevenlabs.io/v1/user", {
      method: "GET",
      headers: {
        "xi-api-key": apiKey,
      },
    });
    
    console.log("User response status:", userResponse.status);
    const userData = await userResponse.json();
    console.log("User data:", userData);
    
    if (!userResponse.ok) {
      return new Response(
        JSON.stringify({ 
          error: "API key validation failed", 
          status: userResponse.status, 
          details: userData 
        }), 
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }
    
    // Test 2: Get agent info
    const agentId = 'agent_8501k2bfqxerecm9a7fdwd64edh4';
    console.log("Testing agent endpoint for:", agentId);
    
    const agentResponse = await fetch(`https://api.elevenlabs.io/v1/convai/agents/${agentId}`, {
      method: "GET",
      headers: {
        "xi-api-key": apiKey,
      },
    });
    
    console.log("Agent response status:", agentResponse.status);
    const agentData = await agentResponse.json();
    console.log("Agent data:", agentData);
    
    // Test 3: Try to get signed URL
    console.log("Testing signed URL endpoint...");
    const signedUrlResponse = await fetch(
      `https://api.elevenlabs.io/v1/convai/conversation/get_signed_url?agent_id=${agentId}`,
      {
        method: "GET",
        headers: {
          "xi-api-key": apiKey,
        },
      }
    );
    
    console.log("Signed URL response status:", signedUrlResponse.status);
    const signedUrlData = await signedUrlResponse.json();
    console.log("Signed URL data:", signedUrlData);
    
    
    return new Response(
      JSON.stringify({
        success: true,
        tests: {
          user: { status: userResponse.status, data: userData },
          agent: { status: agentResponse.status, data: agentData },
          signedUrl: { status: signedUrlResponse.status, data: signedUrlData }
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
    
  } catch (error: unknown) {
    console.error("Test failed:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ 
        error: "Connection test failed", 
        details: errorMessage 
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});