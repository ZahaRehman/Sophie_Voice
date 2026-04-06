import React from 'react';
import { Button } from '@/components/ui/button';
import { uploadEvidence } from '@/services/evidenceApi';
import { validateImageFile, isImageFile } from '@/utils/fileValidation';
import { getClaimId, getClaimDetails } from '@/utils/storage';

export type ActionType = 'button' | 'voice' | 'upload';

interface ActionDockProps {
  actionType: ActionType;
  buttonText?: string;
  onPrimary?: () => void;
  onVoiceContinue?: () => void;
  onUpload?: (files: FileList | null) => void;
  onEvidenceUploaded?: (evidenceData: Array<{ response: import('@/services/evidenceApi').EvidenceResponse; file: File }>) => void;
  onSkipUpload?: () => void;
  recordingTime?: number;
  alwaysShowUpload?: boolean;
  currentItemIndex?: number;
}

const ActionDock: React.FC<ActionDockProps> = ({
  actionType,
  buttonText = 'Continue',
  onPrimary,
  onVoiceContinue,
  onUpload,
  onEvidenceUploaded,
  onSkipUpload,
  recordingTime = 0,
  alwaysShowUpload = false,
  currentItemIndex = 0,
}) => {
  const fileInputId = 'action-dock-upload-input';
  const [dragActive, setDragActive] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);

  /**
   * Handles file upload to evidence API
   */
  const handleFileUpload = React.useCallback(async (files: FileList) => {
    console.log('[ActionDock] handleFileUpload called with', files.length, 'files');
    
    // Reset error state first
    setError(null);
    setProgress(0);

    // Validate files first
    const imageFiles = Array.from(files).filter(isImageFile);
    if (imageFiles.length === 0) {
      const errorMsg = 'No valid image files found. Please upload JPEG, PNG, or WebP images.';
      setError(errorMsg);
      throw new Error(errorMsg);
    }

    // Validate all files before uploading
    for (const file of imageFiles) {
      const validation = validateImageFile(file);
      if (!validation.valid) {
        const errorMsg = validation.error || 'File validation failed';
        setError(errorMsg);
        throw new Error(errorMsg);
      }
    }

    // Get claim details from localStorage
    let claimDetails = getClaimDetails();
    const claimId = getClaimId();

    console.log('[ActionDock] Initial state:', {
      hasClaimId: !!claimId,
      claimId,
      hasClaimDetails: !!claimDetails,
      claimDetailsKeys: claimDetails ? Object.keys(claimDetails) : null,
      hasItems: !!claimDetails?.items,
      itemsLength: claimDetails?.items?.length,
      currentItemIndex,
    });

    if (!claimId) {
      const errorMsg = 'Claim ID not found. Please refresh the page.';
      setError(errorMsg);
      throw new Error(errorMsg);
    }

    // If claimDetails not found, try to fetch it
    if (!claimDetails) {
      try {
        console.log('[ActionDock] Fetching claim details for claimId:', claimId);
        const { claimsApi } = await import('@/services/claimsApi');
        claimDetails = await claimsApi.getClaimDetails(claimId);
        console.log('[ActionDock] Fetched claim details:', {
          claimId: claimDetails?.claimId,
          hasItems: !!claimDetails?.items,
          itemsLength: claimDetails?.items?.length,
          items: claimDetails?.items,
        });
        // Store it for future use
        const { storeClaimDetails } = await import('@/utils/storage');
        storeClaimDetails(claimDetails);
      } catch (error) {
        console.error('[ActionDock] Failed to fetch claim details:', error);
        const errorMsg = `Failed to load claim details: ${error instanceof Error ? error.message : 'Unknown error'}. Please refresh the page.`;
        setError(errorMsg);
        throw new Error(errorMsg);
      }
    }

    console.log('[ActionDock] Final claim details check:', {
      hasClaimDetails: !!claimDetails,
      claimDetailsType: typeof claimDetails,
      isArray: Array.isArray(claimDetails),
      hasItems: !!claimDetails?.items,
      itemsType: typeof claimDetails?.items,
      itemsIsArray: Array.isArray(claimDetails?.items),
      itemsLength: claimDetails?.items?.length,
      items: claimDetails?.items,
      currentItemIndex,
    });

    if (!claimDetails) {
      const errorMsg = 'Claim details not found. Please refresh the page.';
      setError(errorMsg);
      throw new Error(errorMsg);
    }

    if (!claimDetails.items || !Array.isArray(claimDetails.items) || claimDetails.items.length === 0) {
      const errorMsg = `No claim items found. Claim has ${claimDetails.items ? (Array.isArray(claimDetails.items) ? claimDetails.items.length : 'non-array') : 'no items property'}. Please ensure your claim has items.`;
      setError(errorMsg);
      console.error('[ActionDock] Claim validation failed - full claimDetails:', JSON.stringify(claimDetails, null, 2));
      throw new Error(errorMsg);
    }

    // Get the current claim item ID based on currentItemIndex
    const claimItem = claimDetails.items[currentItemIndex];
    if (!claimItem || !claimItem.id) {
      const errorMsg = `No claim item found at index ${currentItemIndex}. Available items: ${claimDetails.items.length}. Please ensure your claim has items.`;
      setError(errorMsg);
      console.error('[ActionDock] Item index validation failed:', {
        items: claimDetails.items,
        currentItemIndex,
        claimItem,
        itemIds: claimDetails.items.map((item: any) => ({ id: item?.id, hasId: !!item?.id })),
      });
      throw new Error(errorMsg);
    }

    const claimItemId = claimItem.id;
    console.log('[ActionDock] Starting upload for claimItemId:', claimItemId);

    // Now start the upload process
    setUploading(true);

    try {
      // Upload files sequentially to avoid overwhelming the server
      const uploadPromises = imageFiles.map((file, index) => {
        return uploadEvidence(
          {
            file,
            claimId,
            claimItemId,
            evidenceType: 'photo',
          },
          (fileProgress) => {
            // Calculate overall progress across all files
            const baseProgress = (index / imageFiles.length) * 100;
            const fileProgressContribution = (1 / imageFiles.length) * 100;
            const overallProgress = Math.round(
              baseProgress + (fileProgress / 100) * fileProgressContribution
            );
            setProgress(overallProgress);
          }
        ).then((response) => ({
          response,
          file, // Keep reference to original file for name
        }));
      });

      const results = await Promise.all(uploadPromises);

      // Call the new onEvidenceUploaded callback with API response data
      if (onEvidenceUploaded) {
        try {
          onEvidenceUploaded(results);
        } catch (callbackError) {
          console.error('onEvidenceUploaded callback error:', callbackError);
        }
      }

      // Only call the old onUpload callback if onEvidenceUploaded is not provided (backward compatibility)
      // This prevents double-uploading and ensures evidence objects have proper names
      if (onUpload && !onEvidenceUploaded) {
        try {
          await Promise.resolve(onUpload(files));
        } catch (callbackError) {
          // If the callback fails, log but don't fail the upload
          console.warn('onUpload callback error (upload was successful):', callbackError);
        }
      }

      setProgress(100);
      
      // Reset after a brief delay to show completion
      setTimeout(() => {
        setUploading(false);
        setProgress(0);
      }, 500);

      return results;
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Upload failed. Please try again.';
      setError(errorMessage);
      setUploading(false);
      setProgress(0);
      throw err;
    }
  }, [onUpload, currentItemIndex]);
  return (
    <div className={`sticky bottom-0 p-4 md:p-6 ${actionType ? 'bg-white/80 backdrop-blur-md border-t border-white/50' : ''}`}>
      <div className="w-full max-w-2xl mx-auto flex items-center justify-center">
        {actionType === 'button' && !alwaysShowUpload && (
          <Button
            onClick={onPrimary}
            className="bg-[hsl(var(--phenix-gold))] hover:bg-[hsl(var(--phenix-gold-dark))] text-[hsl(var(--phenix-charcoal))] font-semibold px-8 py-3 text-lg"
          >
            {buttonText}
          </Button>
        )}

        {actionType === 'voice' && !alwaysShowUpload && (
          <div className="flex flex-col items-center gap-3 animate-fade-in">
            <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">Sophie is listening{recordingTime ? ` — ${Math.floor(recordingTime/60)}:${String(recordingTime%60).padStart(2,'0')}` : '…'}</div>
            <Button
              onClick={onVoiceContinue}
              className="bg-[hsl(var(--phenix-gold))] hover:bg-[hsl(var(--phenix-gold-dark))] text-[hsl(var(--phenix-charcoal))] font-semibold px-6 py-2"
            >
              Continue
            </Button>
            <p className="text-xs text-[hsl(var(--phenix-charcoal-light))]">Demo mode: click Continue to proceed</p>
          </div>
        )}

        {(actionType === 'upload' || alwaysShowUpload) && (
          <div
            className="flex flex-col items-center w-full"
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setDragActive(false);
            }}
            onDrop={async (e) => {
              e.preventDefault();
              setDragActive(false);
              const files = e.dataTransfer?.files;
              if (files && files.length) {
                console.log('[ActionDock] Files dropped:', files.length);
                try {
                  await handleFileUpload(files);
                } catch (err) {
                  console.error('[ActionDock] Upload failed:', err);
                  // Error state is already set in handleFileUpload
                }
              }
            }}
          >
            <input
              id={fileInputId}
              type="file"
              multiple
              accept="image/jpeg,image/jpg,image/png,image/webp"
              className="hidden"
              onChange={async (e) => {
                console.log('[ActionDock] INPUT CHANGE FIRED');
                const files = e.target.files;
                if (files && files.length) {
                  console.log('[ActionDock] Files selected:', files.length);
                  try {
                    await handleFileUpload(files);
                    // Only reset input if upload was successful
                    setTimeout(() => {
                      e.target.value = '';
                    }, 0);
                  } catch (err) {
                    console.error('[ActionDock] Upload failed:', err);
                    // Don't reset input on error - error state is already set
                  }
                } else {
                  console.log('[ActionDock] No files in selection');
                }
              }}
            />
            <label
              htmlFor={fileInputId}
              className={`w-full max-w-2xl flex flex-col items-center justify-center p-8 md:p-10 border-2 border-dashed rounded-2xl transition-colors min-h-[160px] cursor-pointer ${dragActive ? 'bg-[hsl(var(--phenix-gold))]/15 border-[hsl(var(--phenix-gold-dark))]' : 'bg-[hsl(var(--phenix-gold))]/5 border-[hsl(var(--phenix-gold))] hover:bg-[hsl(var(--phenix-gold))]/10'}`}
              style={{ cursor: 'pointer' }}
            >
              {uploading ? (
                <div className="w-full">
                  <div className="flex items-center justify-between w-full mb-2 text-[hsl(var(--phenix-charcoal))]">
                    <span className="text-sm font-medium">Uploading…</span>
                    <span className="text-sm">{progress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[hsl(var(--phenix-sage))]/30 overflow-hidden">
                    <div className="h-full bg-[hsl(var(--phenix-gold))] transition-[width] duration-200" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              ) : error ? (
                <div className="w-full flex flex-col items-center">
                  <span className="text-sm text-red-600 font-medium mb-2">Upload Error</span>
                  <span className="text-xs text-red-500 text-center">{error}</span>
                  <Button
                    onClick={() => setError(null)}
                    className="mt-3 bg-[hsl(var(--phenix-gold))] hover:bg-[hsl(var(--phenix-gold-dark))] text-[hsl(var(--phenix-charcoal))] text-sm px-4 py-1"
                  >
                    Try Again
                  </Button>
                </div>
              ) : (
                <>
                  <span className="text-[hsl(var(--phenix-charcoal))] font-semibold text-base md:text-lg">Drag and drop files here, or click to upload</span>
                  <span className="text-xs md:text-sm text-[hsl(var(--phenix-charcoal-light))] mt-1">Supports images (JPEG, PNG, WebP). Multiple files allowed.</span>
                </>
              )}
            </label>
          </div>
        )}

      </div>
    </div>
  );
};

export default ActionDock;
