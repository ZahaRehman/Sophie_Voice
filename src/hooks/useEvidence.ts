import { useState, useCallback } from 'react';
import { analyzeEvidence, uploadEvidence, type EvidenceResponse, type EvidenceAnalysisResponse } from '@/services/evidenceApi';

export interface UploadEvidenceParams {
  file: File;
  claimId: string;
  claimItemId: number;
  evidenceType?: 'photo';
  metadata?: Record<string, any>;
  onProgress?: (progress: number) => void;
}

export interface UseEvidenceReturn {
  upload: (params: UploadEvidenceParams) => Promise<EvidenceResponse>;
  analyze: (evidenceId: number) => Promise<EvidenceAnalysisResponse>;
  isUploading: boolean;
  isAnalyzing: boolean;
  uploadError: Error | null;
  analysisError: Error | null;
}

/**
 * Hook for managing evidence upload and analysis operations
 * Provides a clean interface for uploading files and analyzing evidence
 */
export function useEvidence(): UseEvidenceReturn {
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadError, setUploadError] = useState<Error | null>(null);
  const [analysisError, setAnalysisError] = useState<Error | null>(null);

  const upload = useCallback(
    async (params: UploadEvidenceParams): Promise<EvidenceResponse> => {
      setIsUploading(true);
      setUploadError(null);

      try {
        const result = await uploadEvidence(
          {
            file: params.file,
            claimId: params.claimId,
            claimItemId: params.claimItemId,
            evidenceType: params.evidenceType || 'photo',
            metadata: params.metadata,
          },
          params.onProgress
        );

        console.log('[Evidence Hook] ✅ File uploaded successfully:', {
          evidenceId: result.id,
          fileName: params.file.name,
          auditStatus: result.auditStatus,
        });

        return result;
      } catch (err) {
        const error = err instanceof Error 
          ? err 
          : new Error('Failed to upload evidence');
        setUploadError(error);
        console.error('[Evidence Hook] ❌ Upload failed:', error);
        throw error;
      } finally {
        setIsUploading(false);
      }
    },
    []
  );

  const analyze = useCallback(
    async (evidenceId: number): Promise<EvidenceAnalysisResponse> => {
      setIsAnalyzing(true);
      setAnalysisError(null);

      try {
        const result = await analyzeEvidence(evidenceId);

        console.log('[Evidence Hook] ✅ Evidence analyzed successfully:', {
          evidenceId,
          auditStatus: result.evidence?.auditStatus,
          hasAnalysis: !!result.analysis,
        });

        return result;
      } catch (err) {
        const error = err instanceof Error 
          ? err 
          : new Error('Failed to analyze evidence');
        setAnalysisError(error);
        console.error('[Evidence Hook] ❌ Analysis failed:', error);
        throw error;
      } finally {
        setIsAnalyzing(false);
      }
    },
    []
  );

  return {
    upload,
    analyze,
    isUploading,
    isAnalyzing,
    uploadError,
    analysisError,
  };
}

