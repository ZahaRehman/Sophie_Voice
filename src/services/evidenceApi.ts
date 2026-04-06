import { getAccessToken } from '@/utils/storage';

export interface EvidenceResponse {
  id: number;
  claimItemId: number;
  evidenceType: string;
  filePath: string | null;
  gcsUrl: string | null;
  auditStatus: 'pending' | 'approved' | 'rejected' | 'manual_review' | 'error';
  signedUrl: string | null;
  signedUrlExpiresAt: Date | null;
  metadata: any;
  createdAt: Date;
}

export interface UploadEvidenceParams {
  file: File;
  claimId: string;
  claimItemId: number;
  evidenceType: 'photo';
  metadata?: Record<string, any>;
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

/**
 * Uploads evidence (image) to the API
 * @param params Upload parameters including file, claimId, claimItemId, etc.
 * @param onProgress Optional progress callback (0-100)
 * @returns Promise resolving to EvidenceResponse
 */
export async function uploadEvidence(
  params: UploadEvidenceParams,
  onProgress?: (progress: number) => void
): Promise<EvidenceResponse> {
  const { file, claimId, claimItemId, evidenceType, metadata } = params;

  // Validate file type
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.');
  }

  // Validate file size (50MB max)
  const maxSize = 50 * 1024 * 1024; // 50MB
  if (file.size > maxSize) {
    throw new Error(
      `File size (${(file.size / 1024 / 1024).toFixed(2)}MB) exceeds 50MB limit.`
    );
  }

  const accessToken = getAccessToken();
  if (!accessToken) {
    throw new Error('Access token is required. Please validate your claim access first.');
  }

  const tenantId = getTenantId();
  const baseUrl = getApiBaseUrl();

  // Create FormData
  const formData = new FormData();
  formData.append('file', file);
  formData.append('claimId', claimId);
  formData.append('claimItemId', claimItemId.toString());
  formData.append('evidenceType', evidenceType);

  if (metadata) {
    formData.append('metadata', JSON.stringify(metadata));
  }

  // Use XMLHttpRequest for progress tracking
  return new Promise<EvidenceResponse>((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    // Track upload progress
    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable && onProgress) {
        const percentCompleted = Math.round((e.loaded * 100) / e.total);
        onProgress(percentCompleted);
      }
    });

    // Handle completion
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText) as EvidenceResponse;
          resolve(response);
        } catch (error) {
          reject(new Error('Failed to parse response'));
        }
      } else {
        let errorMessage = 'Upload failed';
        try {
          const errorData = JSON.parse(xhr.responseText);
          if (errorData?.message) {
            errorMessage = errorData.message;
          }
        } catch {
          // Use default error message
        }
        reject(new Error(errorMessage));
      }
    });

    // Handle errors
    xhr.addEventListener('error', () => {
      reject(new Error('Network error during upload'));
    });

    xhr.addEventListener('abort', () => {
      reject(new Error('Upload was aborted'));
    });

    // Open and send request
    xhr.open('POST', `${baseUrl}/api/evidence`);
    xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    xhr.setRequestHeader('X-Tenant-Id', tenantId);
    // Don't set Content-Type header - browser will set it automatically with boundary for FormData

    xhr.send(formData);
  });
}

export interface EvidenceAnalysisResponse {
  evidence: EvidenceResponse;
  analysis: {
    evidence_type?: string;
    description?: string;
    products?: Array<{
      name?: string;
      material?: string;
      quality?: string;
    }>;
    people_present?: {
      count: number;
      is_likely_claimant_visible: boolean;
    };
    document?: {
      is_document: boolean;
      document_type?: string;
      merchant_or_issuer?: string;
      document_date?: string;
      currency?: string;
      total_amount?: number;
      line_items?: Array<{
        description?: string;
        quantity?: number;
        price?: number;
      }>;
    };
    relevance: {
      is_relevant_to_claim: boolean;
      reason?: string;
    };
    ownership_assessment: {
      status: 'accepted' | 'rejected' | 'manual_review' | 'not_applicable';
      reason?: string;
      missing?: string[];
    };
    valuation_assessment: {
      status: 'accepted' | 'rejected' | 'manual_review' | 'not_applicable';
      reason?: string;
      missing?: string[];
    };
    ai_signals: {
      ai_or_fake_likely: boolean;
      reasons?: string[];
    };
  };
}

/**
 * Analyzes uploaded evidence using AI service
 * @param evidenceId The ID of the evidence to analyze
 * @returns Promise resolving to EvidenceAnalysisResponse
 */
export async function analyzeEvidence(evidenceId: number): Promise<EvidenceAnalysisResponse> {
  const accessToken = getAccessToken();
  if (!accessToken) {
    throw new Error('Access token is required. Please validate your claim access first.');
  }

  const tenantId = getTenantId();
  const baseUrl = getApiBaseUrl();

  const response = await fetch(`${baseUrl}/api/evidence/${evidenceId}/analyze`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'X-Tenant-Id': tenantId,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    let errorMessage = 'Failed to analyze evidence';
    try {
      const errorData = await response.json();
      if (errorData?.message) {
        errorMessage = errorData.message;
      }
    } catch {
      // Use default error message
    }

    if (response.status === 404) {
      throw new Error(`Evidence with ID ${evidenceId} not found`);
    }
    if (response.status === 400) {
      throw new Error(errorMessage);
    }
    if (response.status === 401) {
      throw new Error('Unauthorized - please validate your claim access');
    }

    throw new Error(`${errorMessage} (${response.status})`);
  }

  try {
    const data = await response.json();
    
    // Validate response structure
    if (!data || typeof data !== "object") {
      throw new Error("Invalid response format from analysis API");
    }
    
    if (!data.evidence || !data.analysis) {
      console.warn("[evidenceApi] Analysis response missing expected fields:", {
        hasEvidence: !!data.evidence,
        hasAnalysis: !!data.analysis,
        keys: Object.keys(data),
      });
    }
    
    return data;
  } catch (parseError) {
    console.error("[evidenceApi] Failed to parse analysis response:", parseError);
    throw new Error("Failed to parse analysis response");
  }
}

