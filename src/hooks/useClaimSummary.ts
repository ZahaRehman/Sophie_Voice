import { useState, useCallback } from 'react';
import { claimsApi } from '@/services/claimsApi';
import { storeClaimDetails } from '@/utils/storage';

export interface UseClaimSummaryReturn {
  generateSummary: (claimId: string, conversationId?: string) => Promise<{ summary: string; model?: string }>;
  isGenerating: boolean;
  error: Error | null;
}

/**
 * Hook for generating claim summaries
 * Handles summary generation and automatically refreshes claim details
 */
export function useClaimSummary(): UseClaimSummaryReturn {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const generateSummary = useCallback(
    async (claimId: string, conversationId?: string): Promise<{ summary: string; model?: string }> => {
      if (!claimId) {
        throw new Error('Claim ID is required');
      }

      setIsGenerating(true);
      setError(null);

      try {
        console.log('[Claim Summary] 📝 Generating claim summary:', {
          claimId,
          conversationId,
        });

        // Generate summary
        const summaryData = await claimsApi.summarizeClaim(claimId, conversationId);

        console.log('[Claim Summary] ✅ Summary generated successfully:', {
          summaryLength: summaryData.summary?.length || 0,
          model: summaryData.model,
        });

        // Refetch claim details to get updated summary
        const updatedClaimDetails = await claimsApi.getClaimDetails(claimId);

        // Save updated claim details with summary to local storage
        storeClaimDetails(updatedClaimDetails);

        console.log('[Claim Summary] ✅ Claim details updated with summary');

        return {
          summary: summaryData.summary || '',
          model: summaryData.model,
        };
      } catch (err) {
        const error = err instanceof Error 
          ? err 
          : new Error('Failed to generate claim summary');
        setError(error);
        console.error('[Claim Summary] ❌ Failed to generate summary:', error);
        throw error;
      } finally {
        setIsGenerating(false);
      }
    },
    []
  );

  return {
    generateSummary,
    isGenerating,
    error,
  };
}

