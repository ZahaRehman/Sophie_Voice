export interface ValidateDemoAccessRequest {
  claimId?: string;
  firstName?: string;
  policyNumber?: string;
}

export interface ValidateDemoAccessResponse {
  accessToken: string;
  refreshToken: string;
  claimId: string;
  preview?: boolean;
  user: {
    id: string;
    email: string;
    keycloakId: string | null;
    firstName?: string | null;
    lastName?: string | null;
  };
}

export interface ApiError {
  message: string;
  status: number;
}

const getApiBaseUrl = (): string => {
  return import.meta.env.VITE_API_BASE_URL;
};

const getTenantId = (): string => {
  return import.meta.env.VITE_TENANT_ID || 'insurance-claims';
};

export async function validateClaimAccess(
  data: ValidateDemoAccessRequest
): Promise<ValidateDemoAccessResponse> {
  const apiBaseUrl = getApiBaseUrl();
  const tenantId = getTenantId();

  // Validate firstName is provided
  if (!data.firstName || data.firstName.trim() === '') {
    throw new Error('First name is required');
  }

  // Validate at least one identifier is provided
  const hasClaimId = data.claimId && data.claimId.trim() !== '';
  const hasPolicyNumber = data.policyNumber && data.policyNumber.trim() !== '';

  if (!hasClaimId && !hasPolicyNumber) {
    throw new Error('Either claimId or policyNumber must be provided');
  }

  // Build request body - firstName is always included
  const requestBody: ValidateDemoAccessRequest = {
    firstName: data.firstName.trim(),
  };
  
  if (hasClaimId) {
    requestBody.claimId = data.claimId!.trim();
  }
  
  if (hasPolicyNumber) {
    requestBody.policyNumber = data.policyNumber!.trim();
  }

  const response = await fetch(
    `${apiBaseUrl}/api/claims/access/validate`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Tenant-Id': tenantId,
      },
      body: JSON.stringify(requestBody),
    }
  );

  if (!response.ok) {
    let errorMessage = 'Failed to validate claim access';
    
    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorMessage;
    } catch {
      switch (response.status) {
        case 400:
          errorMessage = 'Demo link already used';
          break;
        case 401:
          errorMessage = 'Demo link expired';
          break;
        case 404:
          errorMessage = 'Claim or demo link not found';
          break;
        default:
          errorMessage = `Validation failed: ${response.statusText}`;
      }
    }

    const error: ApiError = {
      message: errorMessage,
      status: response.status,
    };
    throw error;
  }

  return await response.json();
}

