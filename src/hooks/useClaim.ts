import { useState, useCallback, useEffect } from 'react';
import { claimsApi, type ClaimResponse } from '@/services/claimsApi';
import { storeClaimData, getClaimData, clearClaimData } from '@/utils/storage';
import type { ApiError } from '@/services/apiClient';

interface UseClaimReturn {
  claim: ClaimResponse | null;
  isLoading: boolean;
  error: string | null;
  fetchClaim: (claimId: string) => Promise<ClaimResponse | null>;
  loadStoredClaim: (claimId: string) => ClaimResponse | null;
  clearStoredClaim: () => void;
}

export function useClaim(claimId?: string): UseClaimReturn {
  const [claim, setClaim] = useState<ClaimResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchClaim = useCallback(
    async (claimIdToFetch: string): Promise<ClaimResponse | null> => {
      setIsLoading(true);
      setError(null);

      try {
        const result = await claimsApi.getById(claimIdToFetch);
        setClaim(result);
        storeClaimData(result);
        return result;
      } catch (err) {
        const apiError = err as ApiError;
        const errorMessage = apiError.message || 'Failed to fetch claim';
        setError(errorMessage);
        console.error('Failed to fetch claim:', err);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const loadStoredClaim = useCallback(
    (claimIdToCheck: string): ClaimResponse | null => {
      const stored = getClaimData();
      if (stored && stored.claimId === claimIdToCheck) {
        setClaim(stored);
        return stored;
      }
      return null;
    },
    []
  );

  const clearStoredClaim = useCallback(() => {
    clearClaimData();
    setClaim(null);
  }, []);

  useEffect(() => {
    if (claimId) {
      const stored = loadStoredClaim(claimId);
      if (!stored) {
        fetchClaim(claimId).catch(() => {
          // Error already handled in fetchClaim
        });
      }
    }
  }, [claimId, fetchClaim, loadStoredClaim]);

  return {
    claim,
    isLoading,
    error,
    fetchClaim,
    loadStoredClaim,
    clearStoredClaim,
  };
}

