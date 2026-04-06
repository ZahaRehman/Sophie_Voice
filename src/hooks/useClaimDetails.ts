import { useState, useEffect, useCallback } from 'react';
import { claimsApi } from '../services/claimsApi';
import { ClaimDetails } from '../types/claim-details';

interface UseClaimDetailsResult {
  claimDetails: ClaimDetails | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useClaimDetails(
  claimId: string | null,
  tenantSlug?: string,
  enabled: boolean = true
): UseClaimDetailsResult {
  const [claimDetails, setClaimDetails] = useState<ClaimDetails | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchClaimDetails = useCallback(async () => {
    if (!claimId || !enabled) {
      setError(null);
      setClaimDetails(null);
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      const data = await claimsApi.getClaimDetails(claimId, tenantSlug);
      setClaimDetails(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load claim details');
      setClaimDetails(null);
    } finally {
      setLoading(false);
    }
  }, [claimId, tenantSlug, enabled]);

  useEffect(() => {
    if (claimId && enabled) {
      fetchClaimDetails();
    }
  }, [claimId, enabled, fetchClaimDetails]);

  return {
    claimDetails,
    loading,
    error,
    refetch: fetchClaimDetails,
  };
}

