import { ClaimDetails } from '../types/claim-details';
import { getAccessToken } from '@/utils/storage';

// Claim Response type for basic claim information
export interface ClaimResponse {
  claimId: string;
  [key: string]: any; // Allow additional properties
}

const getApiBaseUrl = (): string => {
  const url = import.meta.env.VITE_API_BASE_URL;
  if (!url) {
    throw new Error('VITE_API_BASE_URL environment variable is required');
  }
  return url;
};

const getTenantId = (): string => {
  return import.meta.env.VITE_TENANT_ID || 'test-tenant';
};

export const claimsApi = {
  async getById(claimId: string): Promise<ClaimResponse> {
    try {
      const baseUrl = getApiBaseUrl();
      const tenantId = getTenantId();
      const accessToken = getAccessToken();
      
      const headers: HeadersInit = {
        'X-Tenant-Id': tenantId,
        'Content-Type': 'application/json',
      };
      
      if (accessToken) {
        headers['Authorization'] = `Bearer ${accessToken}`;
      }
      
      const response = await fetch(
        `${baseUrl}/api/claims/${claimId}`,
        {
          method: 'GET',
          headers,
        }
      );

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(`Claim ${claimId} not found`);
        }
        if (response.status === 400) {
          throw new Error('Invalid request. Please check the claim ID and tenant.');
        }
        
        let errorMessage = `Failed to fetch claim: ${response.statusText}`;
        try {
          const errorData = await response.json();
          if (errorData && typeof errorData === 'object' && 'message' in errorData) {
            errorMessage = errorData.message as string;
          }
        } catch {
          // Use default error message
        }
        
        throw new Error(errorMessage);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Failed to fetch claim');
    }
  },


  async getClaimDetails(
    claimId: string, 
    tenantSlug?: string
  ): Promise<ClaimDetails> {
    try {
      const baseUrl = getApiBaseUrl();
      const tenantId = tenantSlug || getTenantId();
      const accessToken = getAccessToken();
      
      const headers: HeadersInit = {
        'X-Tenant-Id': tenantId,
        'Content-Type': 'application/json',
      };
      
      if (accessToken) {
        headers['Authorization'] = `Bearer ${accessToken}`;
      }
      
      const response = await fetch(
        `${baseUrl}/api/claims/${claimId}/details`,
        {
          method: 'GET',
          headers,
        }
      );

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(`Claim ${claimId} not found`);
        }
        if (response.status === 400) {
          throw new Error('Invalid request. Please check the claim ID and tenant.');
        }
        
        let errorMessage = `Failed to fetch claim details: ${response.statusText}`;
        try {
          const errorData = await response.json();
          if (errorData && typeof errorData === 'object' && 'message' in errorData) {
            errorMessage = errorData.message as string;
          }
        } catch {
          // Use default error message
        }
        
        throw new Error(errorMessage);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Failed to fetch claim details');
    }
  },

  async summarizeClaim(
    claimId: string,
    conversationId?: string
  ): Promise<{ summary: string; model?: string; usage?: Record<string, any> }> {
    try {
      const baseUrl = getApiBaseUrl();
      const tenantId = getTenantId();
      const accessToken = getAccessToken();
      
      if (!accessToken) {
        throw new Error('Access token is required. Please validate your claim access first.');
      }

      const headers: HeadersInit = {
        'Authorization': `Bearer ${accessToken}`,
        'X-Tenant-Id': tenantId,
        'Content-Type': 'application/json',
      };
      
      const body: { claimId: string; conversationId?: string } = {
        claimId,
      };

      if (conversationId) {
        body.conversationId = conversationId;
      }

      const response = await fetch(
        `${baseUrl}/api/claims/summarize`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
        }
      );

      if (!response.ok) {
        if (response.status === 400) {
          let errorMessage = 'Failed to summarize claim';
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
        if (response.status === 404) {
          throw new Error(`Claim ${claimId} not found`);
        }
        if (response.status === 401) {
          throw new Error('Unauthorized - please validate your claim access');
        }
        
        let errorMessage = `Failed to summarize claim: ${response.statusText}`;
        try {
          const errorData = await response.json();
          if (errorData && typeof errorData === 'object' && 'message' in errorData) {
            errorMessage = errorData.message as string;
          }
        } catch {
          // Use default error message
        }
        
        throw new Error(errorMessage);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Failed to summarize claim');
    }
  },

  async updateClaimStatus(
    claimId: string,
    status: 'ongoing' | 'approved' | 'rejected' | 'pending' | 'closed',
    reason?: string
  ): Promise<ClaimDetails> {
    try {
      const baseUrl = getApiBaseUrl();
      const tenantId = getTenantId();
      const accessToken = getAccessToken();

      if (!accessToken) {
        throw new Error('Access token is required. Please validate your claim access first.');
      }

      const headers: HeadersInit = {
        'Authorization': `Bearer ${accessToken}`,
        'X-Tenant-Id': tenantId,
        'Content-Type': 'application/json',
      };

      const body: { status: string; reason?: string } = {
        status,
      };

      if (reason) {
        body.reason = reason;
      }

      const response = await fetch(
        `${baseUrl}/api/claims/${claimId}/status`,
        {
          method: 'PATCH',
          headers,
          body: JSON.stringify(body),
        }
      );

      if (!response.ok) {
        if (response.status === 400) {
          let errorMessage = 'Invalid status value or validation error';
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
        if (response.status === 401) {
          throw new Error('Unauthorized - please validate your claim access');
        }
        if (response.status === 404) {
          throw new Error(`Claim ${claimId} not found`);
        }

        let errorMessage = `Failed to update claim status: ${response.statusText}`;
        try {
          const errorData = await response.json();
          if (errorData && typeof errorData === 'object' && 'message' in errorData) {
            errorMessage = errorData.message as string;
          }
        } catch {
          // Use default error message
        }

        throw new Error(errorMessage);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Failed to update claim status');
    }
  },
};
