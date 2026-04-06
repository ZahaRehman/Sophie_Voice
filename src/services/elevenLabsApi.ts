import { getAccessToken } from '@/utils/storage';

export interface ElevenLabsConnection {
  endpoint: string;
  token: string;
  apiKey: string;
  expiresIn: number;
  expiresAt: string;
  websocketUrl?: string;
}

const getApiBaseUrl = (): string => {
  const url = import.meta.env.VITE_API_BASE_URL;
  if (!url) {
    throw new Error('VITE_API_BASE_URL environment variable is required');
  }
  return url;
};

const getTenantId = (): string => {
  return import.meta.env.VITE_TENANT_ID || 'insurance-claims';
};

// Cache for connection to avoid repeated API calls
let cachedConnection: ElevenLabsConnection | null = null;
let cacheExpiry: number | null = null;

/**
 * Checks if the cached connection is still valid
 */
function isConnectionValid(connection: ElevenLabsConnection | null): boolean {
  if (!connection || !connection.expiresAt) return false;
  const expiresAt = new Date(connection.expiresAt).getTime();
  const now = Date.now();
  // Consider expired if less than 60 seconds remaining (buffer time)
  return expiresAt > now + 60000;
}

/**
 * Gets ElevenLabs connection details from backend
 * Caches the result until expiration
 */
export async function getElevenLabsConnection(): Promise<ElevenLabsConnection> {
  // Check cache first
  if (cachedConnection && isConnectionValid(cachedConnection)) {
    console.log('[ElevenLabs API] Using cached connection');
    return cachedConnection;
  }

  const accessToken = getAccessToken();
  if (!accessToken) {
    throw new Error('Access token is required. Please validate your claim access first.');
  }

  const tenantId = getTenantId();
  const baseUrl = getApiBaseUrl();

  try {
    const response = await fetch(`${baseUrl}/api/elevenlabs/connection`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'X-Tenant-Id': tenantId,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Authentication failed. Please login again.');
      }
      if (response.status === 500) {
        throw new Error('ElevenLabs service is not configured.');
      }
      
      let errorMessage = 'Failed to get ElevenLabs connection';
      try {
        const errorData = await response.json();
        if (errorData?.message) {
          errorMessage = errorData.message;
        }
      } catch {
        // Use default error message
      }
      throw new Error(errorMessage);
    }

    const data = await response.json() as ElevenLabsConnection;
    
    // Cache the connection
    cachedConnection = data;
    cacheExpiry = new Date(data.expiresAt).getTime();
    
    console.log('[ElevenLabs API] ✅ Connection obtained:', {
      endpoint: data.endpoint,
      expiresAt: data.expiresAt,
      expiresIn: data.expiresIn,
    });
    
    return data;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Failed to get ElevenLabs connection');
  }
}

/**
 * Clears the cached connection (useful for testing or forced refresh)
 */
export function clearElevenLabsConnectionCache(): void {
  cachedConnection = null;
  cacheExpiry = null;
}

/**
 * Dynamic variables for ElevenLabs conversation
 */
export interface ElevenLabsDynamicVariables {
  claim_id?: string;
  customer_name?: string;
  insurer?: string;
  policy_number?: string;
  item_name?: string;
  item_category?: string;
  item_value?: string;
  item_status?: string;
  evidence_count?: string;
  evidence_approved?: string;
  evidence_pending?: string;
  evidence_rejected?: string;
  is_resuming?: string;
  previous_conversation_history?: string;
  previous_evidence_summary?: string;
  [key: string]: string | undefined;
}

/**
 * Response from get-signed-url endpoint
 */
export interface ElevenLabsSignedUrlResponse {
  signed_url: string;
  signedUrl?: string;
  url?: string;
  preview?: boolean;
}

/**
 * Conversation transcript entry
 */
export interface ElevenLabsTranscriptEntry {
  role?: string;
  speaker?: string;
  message?: string;
  text?: string;
  content?: string;
}

/**
 * Conversation details response
 */
export interface ElevenLabsConversationDetails {
  id?: string;
  transcript?: ElevenLabsTranscriptEntry[];
  data?: {
    transcript?: ElevenLabsTranscriptEntry[];
  };
  preview?: boolean;
  [key: string]: any;
}

/**
 * Gets a signed URL for ElevenLabs conversation WebSocket connection
 * @param agentId The ElevenLabs agent ID
 * @param dynamicVariables Optional dynamic variables to pass to the agent
 * @returns Promise resolving to signed URL response
 */
export async function getElevenLabsSignedUrl(
  agentId: string,
  dynamicVariables?: ElevenLabsDynamicVariables
): Promise<ElevenLabsSignedUrlResponse> {
  if (!agentId) {
    throw new Error('Agent ID is required');
  }

  // Get API key from connection service
  const connection = await getElevenLabsConnection();
  const apiKey = connection.apiKey;

  let url = `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(agentId)}&inactivity_timeout=180`;
  
  if (dynamicVariables && Object.keys(dynamicVariables).length > 0) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(dynamicVariables)) {
      if (value !== undefined && value !== null) {
        params.append(key, String(value));
      }
    }
    url += `&${params.toString()}`;
  }

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'xi-api-key': apiKey,
      'content-type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[ElevenLabs API] Signed URL error:', response.status, errorText);
    throw new Error(`Failed to get signed URL: ${response.status} ${errorText}`);
  }

  const tokenData = await response.json();
  const signedUrl = tokenData?.signed_url || tokenData?.signedUrl || tokenData?.url;
  
  if (!signedUrl) {
    throw new Error('No signed URL returned from ElevenLabs API');
  }

  return {
    signed_url: signedUrl,
    signedUrl: signedUrl,
    url: signedUrl,
    preview: tokenData?.preview,
  };
}

/**
 * Fetches conversation details and transcript from ElevenLabs
 * @param conversationId The conversation ID
 * @returns Promise resolving to conversation details
 */
export async function getElevenLabsConversationDetails(
  conversationId: string
): Promise<ElevenLabsConversationDetails> {
  if (!conversationId) {
    throw new Error('Conversation ID is required');
  }

  // Get API key from connection service
  const connection = await getElevenLabsConnection();
  const apiKey = connection.apiKey;

  const response = await fetch(`https://api.elevenlabs.io/v1/convai/conversation/${conversationId}`, {
    method: 'GET',
    headers: {
      'xi-api-key': apiKey,
      'content-type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch conversation: ${response.status}`);
  }

  const data = await response.json() as ElevenLabsConversationDetails;
  return data;
}

