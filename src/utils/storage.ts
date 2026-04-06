import type { ValidateDemoAccessResponse } from '@/services/claimAccessApi';
import type { Conversation } from '@/services/conversationApi';
import type { ClaimResponse } from '@/services/claimsApi';
import type { ClaimDetails } from '@/types/claim-details';

const STORAGE_KEYS = {
  ACCESS_TOKEN: 'accessToken',
  REFRESH_TOKEN: 'refreshToken',
  USER: 'user',
  CLAIM_ID: 'claimId',
  VALIDATION_COMPLETE: 'claimValidationComplete',
  VALIDATED_FIRST_NAME: 'validatedFirstName',
  CONVERSATION: 'conversation',
  CLAIM_DATA: 'claimData',
  CLAIM_DETAILS: 'claimDetails',
  PREVIEW: 'preview',
  CALL_END: 'callend',
} as const;

export function storeClaimAccessData(data: ValidateDemoAccessResponse, submittedFirstName?: string): void {
  localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, data.accessToken);
  localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, data.refreshToken);
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(data.user));
  localStorage.setItem(STORAGE_KEYS.CLAIM_ID, data.claimId);
  localStorage.setItem(STORAGE_KEYS.VALIDATION_COMPLETE, 'true');
  
  // Store the firstName that was submitted for validation
  if (submittedFirstName) {
    localStorage.setItem(STORAGE_KEYS.VALIDATED_FIRST_NAME, submittedFirstName.trim());
  } else if (data.user.firstName) {
    localStorage.setItem(STORAGE_KEYS.VALIDATED_FIRST_NAME, data.user.firstName.trim());
  }
  
  if (data.preview !== undefined) {
    localStorage.setItem(STORAGE_KEYS.PREVIEW, data.preview ? 'true' : 'false');
  }
}

export function getAccessToken(): string | null {
  return localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
}

export function getUser(): ValidateDemoAccessResponse['user'] | null {
  const userStr = localStorage.getItem(STORAGE_KEYS.USER);
  if (!userStr) return null;
  try {
    return JSON.parse(userStr);
  } catch {
    return null;
  }
}

export function getClaimId(): string | null {
  return localStorage.getItem(STORAGE_KEYS.CLAIM_ID);
}

export function isValidationComplete(): boolean {
  return localStorage.getItem(STORAGE_KEYS.VALIDATION_COMPLETE) === 'true';
}

// Check if validation is complete AND matches the provided parameters
export function isValidationCompleteForParams(claimId?: string, firstName?: string): boolean {
  const validationComplete = isValidationComplete();
  if (!validationComplete) {
    console.log('[Validation] No validation found in storage');
    return false;
  }
  
  // If no params provided, just check if validation is complete
  if (!claimId && !firstName) {
    console.log('[Validation] No params to check, validation is complete');
    return validationComplete;
  }
  
  // Get stored validation data
  const storedClaimId = getClaimId();
  const storedFirstName = getValidatedFirstName();
  
  console.log('[Validation] Checking params:', {
    urlClaimId: claimId,
    urlFirstName: firstName,
    storedClaimId,
    storedFirstName,
  });
  
  // Check if parameters match stored data (case-insensitive comparison for firstName)
  const claimIdMatches = !claimId || storedClaimId === claimId;
  const firstNameMatches = !firstName || !storedFirstName ||
    (storedFirstName.toLowerCase().trim() === firstName.toLowerCase().trim());
  
  const matches = claimIdMatches && firstNameMatches;
  console.log('[Validation] Match result:', { claimIdMatches, firstNameMatches, matches });
  
  return matches;
}

export function getValidatedFirstName(): string | null {
  return localStorage.getItem(STORAGE_KEYS.VALIDATED_FIRST_NAME);
}

export function clearClaimAccessData(): void {
  localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.USER);
  localStorage.removeItem(STORAGE_KEYS.CLAIM_ID);
  localStorage.removeItem(STORAGE_KEYS.VALIDATION_COMPLETE);
  localStorage.removeItem(STORAGE_KEYS.VALIDATED_FIRST_NAME);
  localStorage.removeItem(STORAGE_KEYS.PREVIEW);
  localStorage.removeItem(STORAGE_KEYS.CALL_END);
}

export function getUserDisplayName(): string {
  const user = getUser();
  if (!user) return '';
  
  if (user.firstName && user.lastName) {
    return `${user.firstName} ${user.lastName}`;
  }
  if (user.firstName) {
    return user.firstName;
  }
  if (user.email) {
    return user.email.split('@')[0];
  }
  return '';
}

export function storeConversation(conversation: Conversation): void {
  localStorage.setItem(STORAGE_KEYS.CONVERSATION, JSON.stringify(conversation));
}

export function getConversation(): Conversation | null {
  const conversationStr = localStorage.getItem(STORAGE_KEYS.CONVERSATION);
  if (!conversationStr) return null;
  try {
    return JSON.parse(conversationStr) as Conversation;
  } catch {
    return null;
  }
}

export function clearConversation(): void {
  localStorage.removeItem(STORAGE_KEYS.CONVERSATION);
}

export function storeClaimData(claim: ClaimResponse): void {
  localStorage.setItem(STORAGE_KEYS.CLAIM_DATA, JSON.stringify(claim));
}

export function getClaimData(): ClaimResponse | null {
  const claimStr = localStorage.getItem(STORAGE_KEYS.CLAIM_DATA);
  if (!claimStr) return null;
  try {
    return JSON.parse(claimStr) as ClaimResponse;
  } catch {
    return null;
  }
}

export function clearClaimData(): void {
  localStorage.removeItem(STORAGE_KEYS.CLAIM_DATA);
}

export function storeClaimDetails(claimDetails: ClaimDetails): void {
  localStorage.setItem(STORAGE_KEYS.CLAIM_DETAILS, JSON.stringify(claimDetails));
}

export function getClaimDetails(): ClaimDetails | null {
  const claimDetailsStr = localStorage.getItem(STORAGE_KEYS.CLAIM_DETAILS);
  if (!claimDetailsStr) return null;
  try {
    return JSON.parse(claimDetailsStr) as ClaimDetails;
  } catch {
    return null;
  }
}

export function clearClaimDetails(): void {
  localStorage.removeItem(STORAGE_KEYS.CLAIM_DETAILS);
}

export function isPreviewMode(): boolean {
  return localStorage.getItem(STORAGE_KEYS.PREVIEW) === 'true';
}

export function clearPreviewMode(): void {
  localStorage.removeItem(STORAGE_KEYS.PREVIEW);
}

export function getCallEnd(): string | null {
  return localStorage.getItem(STORAGE_KEYS.CALL_END);
}

export function setCallEnd(value: string): void {
  localStorage.setItem(STORAGE_KEYS.CALL_END, value);
}

export function clearCallEnd(): void {
  localStorage.removeItem(STORAGE_KEYS.CALL_END);
}

export function clearSessionFlags(): void {
  localStorage.removeItem(STORAGE_KEYS.CALL_END);
  localStorage.removeItem(STORAGE_KEYS.PREVIEW);
}

export function isResumingSession(): boolean {
  const callendManual = localStorage.getItem(STORAGE_KEYS.CALL_END) === 'manual';
  const previewTrue = localStorage.getItem(STORAGE_KEYS.PREVIEW) === 'true';
  return callendManual || previewTrue;
}

