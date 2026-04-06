import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.55.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Google Cloud Storage configuration
const GCS_BUCKET_NAME = Deno.env.get('GCS_BUCKET_NAME')?.trim();
const CLOUD_RUN_URL = Deno.env.get('CLOUD_RUN_FUNCTION_URL');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

interface GoogleCredentials {
  type: string;
  project_id: string;
  private_key_id: string;
  private_key: string;
  client_email: string;
  client_id: string;
  auth_uri: string;
  token_uri: string;
  auth_provider_x509_cert_url: string;
  client_x509_cert_url: string;
}

// Generate OAuth2 access token for Google Cloud Storage
async function getAccessToken(credentials: GoogleCredentials): Promise<string> {
  const jwtHeader = btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  
  const now = Math.floor(Date.now() / 1000);
  const jwtClaimSet = {
    iss: credentials.client_email,
    scope: 'https://www.googleapis.com/auth/devstorage.read_write',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now,
  };
  
  const jwtClaimSetEncoded = btoa(JSON.stringify(jwtClaimSet));
  const signatureInput = `${jwtHeader}.${jwtClaimSetEncoded}`;
  
  // Import private key
  const privateKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(credentials.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  
  // Sign the JWT
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    privateKey,
    new TextEncoder().encode(signatureInput)
  );
  
  const jwtSignature = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  
  const jwt = `${signatureInput}.${jwtSignature}`;
  
  // Exchange JWT for access token
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });
  
  const tokenData = await tokenResponse.json();
  return tokenData.access_token;
}

// Generate ID token for Cloud Run authentication
async function getIdToken(credentials: GoogleCredentials, targetAudience: string): Promise<string> {
  const jwtHeader = btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  
  const now = Math.floor(Date.now() / 1000);
  const jwtClaimSet = {
    iss: credentials.client_email,
    sub: credentials.client_email,
    aud: 'https://oauth2.googleapis.com/token',
    target_audience: targetAudience,
    exp: now + 3600,
    iat: now,
  };
  
  const jwtClaimSetEncoded = btoa(JSON.stringify(jwtClaimSet));
  const signatureInput = `${jwtHeader}.${jwtClaimSetEncoded}`;
  
  // Import private key
  const privateKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(credentials.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  
  // Sign the JWT
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    privateKey,
    new TextEncoder().encode(signatureInput)
  );
  
  const jwtSignature = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  
  const jwt = `${signatureInput}.${jwtSignature}`;
  
  // Exchange JWT for ID token
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });
  
  const tokenData = await tokenResponse.json();
  return tokenData.id_token;
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const b64 = pem
    .replace(/-----BEGIN PRIVATE KEY-----/, '')
    .replace(/-----END PRIVATE KEY-----/, '')
    .replace(/\s/g, '');
  
  const binaryString = atob(b64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('[upload-to-gcs] Starting request processing');
    
    // Parse multipart form data
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const claimId = formData.get('claim_id') as string;
    const evidenceType = formData.get('evidence_type') as string || 'photo';
    
    if (!file || !claimId) {
      console.error('[upload-to-gcs] Missing required fields', { hasFile: !!file, claimId });
      return new Response(
        JSON.stringify({ error: 'Missing required fields: file and claim_id' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('[upload-to-gcs] Processing file:', {
      name: file.name,
      type: file.type,
      size: file.size,
      claimId,
    });

    // Initialize Supabase client to read credentials from Storage
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);
    
    // Download Google credentials from Storage
    console.log('[upload-to-gcs] Downloading credentials from Storage');
    const { data: credentialsFile, error: downloadError } = await supabase
      .storage
      .from('secret')
      .download('able-goods-398007-0fc9b0383bd1.json');
    
    if (downloadError || !credentialsFile) {
      console.error('[upload-to-gcs] Failed to download credentials:', downloadError);
      throw new Error(`Failed to download credentials: ${downloadError?.message}`);
    }
    
    const credentialsText = await credentialsFile.text();
    const credentials: GoogleCredentials = JSON.parse(credentialsText);
    console.log('[upload-to-gcs] Parsed Google credentials from Storage');

    // Get access token
    const accessToken = await getAccessToken(credentials);
    console.log('[upload-to-gcs] Obtained access token');

    // Upload to GCS
    const fileName = `${claimId}/${Date.now()}-${file.name}`;
    const fileArrayBuffer = await file.arrayBuffer();
    
    const uploadUrl = `https://storage.googleapis.com/upload/storage/v1/b/${GCS_BUCKET_NAME}/o?uploadType=media&name=${encodeURIComponent(fileName)}`;
    
    console.log('[upload-to-gcs] Uploading to GCS:', fileName);
    
    const uploadResponse = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': file.type,
      },
      body: fileArrayBuffer,
    });

    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();
      console.error('[upload-to-gcs] GCS upload failed:', errorText);
      throw new Error(`GCS upload failed: ${uploadResponse.status} - ${errorText}`);
    }

    const uploadData = await uploadResponse.json();
    const gcsUrl = `gs://${GCS_BUCKET_NAME}/${fileName}`;
    
    console.log('[upload-to-gcs] File uploaded to GCS:', gcsUrl);

    // Upload the same file to Supabase Storage for frontend display
    const supabaseStoragePath = `${claimId}/${Date.now()}-${file.name}`;
    console.log('[upload-to-gcs] Uploading to Supabase Storage:', supabaseStoragePath);

    const { data: storageData, error: storageError } = await supabase.storage
      .from('claim-files')
      .upload(supabaseStoragePath, fileArrayBuffer, {
        contentType: file.type,
        cacheControl: '3600',
        upsert: false,
      });

    if (storageError) {
      console.error('[upload-to-gcs] Supabase Storage upload failed:', storageError);
      // Continue anyway, since GCS upload succeeded
    }

    // Generate Signed URL from Supabase Storage (7-day expiration)
    let signedUrl = null;
    let expiresAt = null;

    if (storageData) {
      const { data: urlData, error: urlError } = await supabase.storage
        .from('claim-files')
        .createSignedUrl(supabaseStoragePath, 7 * 24 * 60 * 60); // 7 days in seconds

      if (urlData?.signedUrl) {
        signedUrl = urlData.signedUrl;
        expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
        console.log('[upload-to-gcs] Generated Supabase Signed URL:', signedUrl);
      } else {
        console.error('[upload-to-gcs] Failed to generate Signed URL:', urlError);
      }
    }

    // Insert initial evidence record with signed URL
    const { data: evidenceData, error: evidenceError } = await supabase
      .from('evidence')
      .insert({
        claim_id: claimId,
        evidence_type: evidenceType,
        details: file.name,
        file_path: gcsUrl,
        gcs_url: gcsUrl,
        signed_url: signedUrl,
        signed_url_expires_at: expiresAt,
        audit_status: 'pending',
      })
      .select()
      .single();

    if (evidenceError) {
      console.error('[upload-to-gcs] Failed to insert evidence:', evidenceError);
      throw evidenceError;
    }

    console.log('[upload-to-gcs] Evidence record created with Signed URL:', evidenceData.id);

    // Call Cloud Run function for audit (non-blocking)
    if (CLOUD_RUN_URL) {
      console.log('[upload-to-gcs] Sending to Cloud Run for audit');
      
      // Generate ID token for Cloud Run authentication
      const idToken = await getIdToken(credentials, CLOUD_RUN_URL);
      console.log('[upload-to-gcs] Obtained ID token for Cloud Run');
      
      // Log request details
      const requestBody = {
        query: `Analyze and validate this insurance claim evidence. Claim ID: ${claimId}, Evidence Type: ${evidenceType}, File: ${file.name}`,
        image_uri: gcsUrl,
      };
      console.log('[upload-to-gcs] Request details:', {
        url: CLOUD_RUN_URL,
        body: requestBody,
        hasIdToken: !!idToken,
        idTokenLength: idToken?.length,
      });
      
      // Start audit in background without awaiting
      fetch(CLOUD_RUN_URL, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify(requestBody),
      })
        .then(async (auditResponse) => {
          console.log('[upload-to-gcs] Audit response status:', auditResponse.status);
          console.log('[upload-to-gcs] Response headers:', {
            contentType: auditResponse.headers.get('content-type'),
            contentLength: auditResponse.headers.get('content-length'),
            allHeaders: Object.fromEntries(auditResponse.headers.entries()),
          });
          
          // Read raw text first (before .json())
          const responseText = await auditResponse.text();
          console.log('[upload-to-gcs] Raw response length:', responseText.length);
          console.log('[upload-to-gcs] Raw response text (full):', responseText);
          
          if (auditResponse.ok) {
            // Check for empty response
            if (!responseText || responseText.trim() === '') {
              console.error('[upload-to-gcs] Cloud Run returned empty response');
              await supabase.from('evidence').update({
                audit_status: 'error',
                audit_result: { error: 'Cloud Run returned empty response', details: 'Response body was empty' },
                audit_timestamp: new Date().toISOString(),
              }).eq('id', evidenceData.id);
              console.log('[upload-to-gcs] Updated evidence with error status');
              return;
            }
            
            let rawResponse;
            try {
              rawResponse = JSON.parse(responseText);
              
              // Handle double-encoded JSON (Cloud Run sometimes returns stringified JSON)
              if (typeof rawResponse === 'string') {
                console.log('[upload-to-gcs] Detected double-encoded JSON, parsing again');
                rawResponse = JSON.parse(rawResponse);
              }
              
              console.log('[upload-to-gcs] Parsed response type:', typeof rawResponse);
              console.log('[upload-to-gcs] Parsed response preview:', JSON.stringify(rawResponse).substring(0, 500));
            } catch (jsonError) {
              console.error('[upload-to-gcs] Failed to parse response as JSON:', jsonError);
              await supabase.from('evidence').update({
                audit_status: 'error',
                audit_result: { error: 'Invalid JSON response', rawText: responseText.substring(0, 500) },
                audit_timestamp: new Date().toISOString(),
              }).eq('id', evidenceData.id);
              console.log('[upload-to-gcs] Updated evidence with JSON parse error');
              return;
            }
            
            // Parse audit results - support multiple response formats
            let auditResults: any[] = [];
            let overallStatus = 'error';
            
            try {
              // 情况1：数组包含 Gemini API 响应格式（最常见）
              if (Array.isArray(rawResponse) && rawResponse[0]?.content?.parts?.[0]?.text) {
                const textContent = rawResponse[0].content.parts[0].text;
                console.log('[upload-to-gcs] Array with nested Gemini response, text preview:', textContent.substring(0, 300));
                
                const jsonMatch = textContent.match(/```json\s*\n([\s\S]*?)\n```/i);
                const jsonString = (jsonMatch ? jsonMatch[1] : textContent).trim();
                
                const parsed = JSON.parse(jsonString);
                auditResults = Array.isArray(parsed) ? parsed : [parsed];
                console.log('[upload-to-gcs] Parsed from nested array response');
              }
              // 情况2：直接是审计结果数组（期望的格式）
              else if (Array.isArray(rawResponse) && rawResponse[0]?.requirement) {
                auditResults = rawResponse;
                console.log('[upload-to-gcs] Response is already audit result array');
              }
              // 情况3：单个对象包含 content.parts[0].text
              else if (rawResponse?.content?.parts?.[0]?.text) {
                const textContent = rawResponse.content.parts[0].text;
                console.log('[upload-to-gcs] Single object with text content, preview:', textContent.substring(0, 300));
                
                const jsonMatch = textContent.match(/```json\s*\n([\s\S]*?)\n```/i);
                const jsonString = (jsonMatch ? jsonMatch[1] : textContent).trim();
                
                const parsed = JSON.parse(jsonString);
                auditResults = Array.isArray(parsed) ? parsed : [parsed];
                console.log('[upload-to-gcs] Parsed from single object response');
              }
              // 情况4：纯文本字符串（可能含 Markdown）
              else if (typeof rawResponse === 'string') {
                console.log('[upload-to-gcs] Response is plain string');
                const jsonMatch = rawResponse.match(/```json\s*\n([\s\S]*?)\n```/i);
                const jsonString = (jsonMatch ? jsonMatch[1] : rawResponse).trim();
                
                const parsed = JSON.parse(jsonString);
                auditResults = Array.isArray(parsed) ? parsed : [parsed];
                console.log('[upload-to-gcs] Parsed from plain string');
              }
              // 情况5：其他情况
              else {
                console.error('[upload-to-gcs] Unexpected response format:', JSON.stringify(rawResponse).substring(0, 200));
                throw new Error('Unexpected response format');
              }
              
              console.log('[upload-to-gcs] Final audit results array length:', auditResults.length);
              console.log('[upload-to-gcs] First item structure:', JSON.stringify(auditResults[0]));
              
              // 最终验证：确保每个项都有必需的字段
              if (!Array.isArray(auditResults) || auditResults.length === 0) {
                throw new Error('Audit results must be a non-empty array');
              }
              
              const hasValidStructure = auditResults.every(item => 
                item && typeof item === 'object' && 'requirement' in item && 'status' in item
              );
              
              if (!hasValidStructure) {
                console.error('[upload-to-gcs] Invalid audit result structure:', JSON.stringify(auditResults));
                throw new Error('Audit results missing required fields (requirement, status)');
              }
              
              // Determine overall status based on all requirements
              if (auditResults.length === 0) {
                overallStatus = 'error';
              } else {
                const allAccepted = auditResults.every(r => r.status === 'accepted');
                const anyRejected = auditResults.some(r => r.status === 'rejected');
                
                if (allAccepted) {
                  overallStatus = 'approved';
                } else if (anyRejected) {
                  overallStatus = 'rejected';
                } else {
                  overallStatus = 'manual_review';
                }
              }
              
              console.log('[upload-to-gcs] Overall status:', overallStatus);
            } catch (parseError) {
              console.error('[upload-to-gcs] Failed to parse audit result:', parseError);
              overallStatus = 'error';
            }
            
            // Update evidence with parsed audit results
            const { error: updateError } = await supabase
              .from('evidence')
              .update({
                audit_status: overallStatus,
                audit_result: auditResults,
                audit_timestamp: new Date().toISOString(),
              })
              .eq('id', evidenceData.id);
            
            if (updateError) {
              console.error('[upload-to-gcs] Failed to update audit result:', updateError);
            } else {
              console.log('[upload-to-gcs] Audit result saved successfully');
            }
          } else {
            const errorText = await auditResponse.text();
            console.error('[upload-to-gcs] Cloud Run audit failed:', errorText);
            
            // Mark as error
            await supabase
              .from('evidence')
              .update({
                audit_status: 'error',
                audit_result: { error: errorText },
                audit_timestamp: new Date().toISOString(),
              })
              .eq('id', evidenceData.id);
          }
        })
        .catch((error) => {
          console.error('[upload-to-gcs] Audit request failed:', error);
          
          // Mark as error
          supabase
            .from('evidence')
            .update({
              audit_status: 'error',
              audit_result: { error: error.message },
              audit_timestamp: new Date().toISOString(),
            })
            .eq('id', evidenceData.id);
        });
    }

    // Return success immediately (audit happens in background) with signed URL
    return new Response(
      JSON.stringify({
        success: true,
        evidence: evidenceData,
        gcs_url: gcsUrl,
        signed_url: evidenceData.signed_url,
        signed_url_expires_at: evidenceData.signed_url_expires_at,
        audit_status: 'pending',
        message: 'File uploaded successfully. Audit in progress.',
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error: unknown) {
    console.error('[upload-to-gcs] Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorDetails = error instanceof Error ? error.toString() : String(error);
    return new Response(
      JSON.stringify({
        error: errorMessage,
        details: errorDetails,
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
