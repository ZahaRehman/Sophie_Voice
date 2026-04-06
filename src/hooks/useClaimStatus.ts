import { useState, useCallback, useRef } from 'react';
import { claimsApi } from '@/services/claimsApi';
import { storeClaimDetails } from '@/utils/storage';

type ClaimStatus = 'ongoing' | 'approved' | 'rejected' | 'pending' | 'closed';

interface UseClaimStatusOptions {
  claimId: string;
  onSuccess?: (status: ClaimStatus) => void;
  onError?: (error: Error) => void;
  silent?: boolean; // If true, errors won't be logged
}

interface UseClaimStatusReturn {
  updateStatus: (status: ClaimStatus, reason?: string) => Promise<void>;
  isUpdating: boolean;
  error: Error | null;
  lastStatus: ClaimStatus | null;
}

export function useClaimStatus({
  claimId,
  onSuccess,
  onError,
  silent = false,
}: UseClaimStatusOptions): UseClaimStatusReturn {
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [lastStatus, setLastStatus] = useState<ClaimStatus | null>(null);
  const updateInProgressRef = useRef(false);

  const updateStatus = useCallback(
    async (status: ClaimStatus, reason?: string): Promise<void> => {
      // Prevent duplicate updates
      if (updateInProgressRef.current) {
        if (!silent) {
          console.log('[ClaimStatus] Update already in progress, skipping duplicate request');
        }
        return;
      }

      // Skip if status hasn't changed
      if (lastStatus === status) {
        if (!silent) {
          console.log(`[ClaimStatus] Status already set to "${status}", skipping update`);
        }
        return;
      }

      updateInProgressRef.current = true;
      setIsUpdating(true);
      setError(null);

      try {
        if (!silent) {
          console.log(`[ClaimStatus] 📤 Updating claim ${claimId} status to "${status}"`, {
            claimId,
            status,
            reason: reason || 'No reason provided',
            timestamp: new Date().toISOString(),
          });
        }

        await claimsApi.updateClaimStatus(claimId, status, reason);

        setLastStatus(status);

        // Fetch full claim details after status update to ensure we have complete data including items
        // The status update endpoint might not return full claim details
        const fullClaimDetails = await claimsApi.getClaimDetails(claimId);
        
        // Store the complete claim details with items array
        storeClaimDetails(fullClaimDetails);

        if (!silent) {
          console.log(`[ClaimStatus] ✅ Successfully updated claim status to "${status}"`, {
            claimId,
            newStatus: fullClaimDetails.status,
            itemsCount: fullClaimDetails.items?.length || 0,
            timestamp: new Date().toISOString(),
          });
        }

        onSuccess?.(status);
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Failed to update claim status');
        setError(error);

        if (!silent) {
          console.error(`[ClaimStatus] ❌ Failed to update claim status:`, {
            claimId,
            status,
            error: error.message,
            timestamp: new Date().toISOString(),
          });
        }

        onError?.(error);
      } finally {
        setIsUpdating(false);
        // Reset the lock after a short delay to allow retries
        setTimeout(() => {
          updateInProgressRef.current = false;
        }, 1000);
      }
    },
    [claimId, lastStatus, onSuccess, onError, silent]
  );

  return {
    updateStatus,
    isUpdating,
    error,
    lastStatus,
  };
}

