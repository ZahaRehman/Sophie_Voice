import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { validateClaimAccess, type ApiError } from '@/services/claimAccessApi';
import { storeClaimAccessData } from '@/utils/storage';
import { Loader2, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ClaimAccessModalProps {
  open: boolean;
  onValidationComplete: () => void;
}

export function ClaimAccessModal({
  open,
  onValidationComplete,
}: ClaimAccessModalProps) {
  const [searchParams] = useSearchParams();
  const [claimId, setClaimId] = useState('');
  const [firstName, setFirstName] = useState('');
  const [policyNumber, setPolicyNumber] = useState('');
  const [usePolicyNumber, setUsePolicyNumber] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const urlClaimId = searchParams.get('claimId');
  // Support both 'fname' and 'name' query parameters for backwards compatibility
  const urlFirstName = searchParams.get('fname') || searchParams.get('name');

  useEffect(() => {
    // Auto-populate claimId from URL if present
    if (urlClaimId) {
      setClaimId(urlClaimId);
    }
    
    // Auto-populate firstName from URL if present
    if (urlFirstName) {
      setFirstName(urlFirstName);
    }
    
    // Don't auto-validate - let user review and confirm
  }, [urlClaimId, urlFirstName]);

  const handleValidate = async () => {
    const idToValidate = claimId.trim();
    const nameToValidate = firstName.trim();
    const policyToValidate = policyNumber.trim();

    // Validate firstName is provided
    if (!nameToValidate) {
      setError('First name is required');
      return;
    }

    // Validate the required identifier based on mode
    if (usePolicyNumber) {
      if (!policyToValidate) {
        setError('Policy Number is required');
        return;
      }
    } else {
      if (!idToValidate) {
        setError('Claim ID is required');
        return;
      }
    }

    setLoading(true);
    setError(null);

    try {
      // Build request object - firstName is always included
      const requestData: {
        claimId?: string;
        firstName: string;
        policyNumber?: string;
      } = {
        firstName: nameToValidate,
      };

      if (usePolicyNumber) {
        requestData.policyNumber = policyToValidate;
      } else {
        requestData.claimId = idToValidate;
      }

      const result = await validateClaimAccess(requestData);
      // Store the submitted firstName to ensure parameter matching works
      storeClaimAccessData(result, nameToValidate);
      // If preview mode, don't show error - just proceed
      if (result.preview) {
        // Still complete validation, but user will see preview mode
        onValidationComplete();
      } else {
        onValidationComplete();
      }
    } catch (err) {
      const apiError = err as ApiError;
      // Only show error if it's not a "Demo link already used" case
      // The API should now return preview: true instead of error
      if (apiError.message === 'Demo link has already been used' || apiError.message === 'Demo link already used') {
        // This shouldn't happen now, but handle gracefully
        setError('This demo link has already been used. You can view the conversation in preview mode.');
      } else {
        setError(apiError.message || 'Failed to validate claim access');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleValidate();
  };

  const handleClaimIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setClaimId(e.target.value);
    setError(null);
  };

  const handleFirstNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFirstName(e.target.value);
    setError(null);
  };

  const handlePolicyNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPolicyNumber(e.target.value);
    setError(null);
  };

  const handleToggleChange = (checked: boolean) => {
    setUsePolicyNumber(checked);
    setError(null);
    // Clear the other field when switching
    if (checked) {
      setClaimId('');
    } else {
      setPolicyNumber('');
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md" onPointerDownOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Claim Access Validation</DialogTitle>
          <DialogDescription>
            {usePolicyNumber 
              ? 'Please enter your Policy Number and First Name'
              : 'Please enter your Claim ID and First Name'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center justify-between pb-2">
            <span className="text-sm text-muted-foreground">
              {usePolicyNumber ? 'Using Policy Number' : 'Using Claim ID'}
            </span>
            <div className="flex items-center space-x-2">
              <Label htmlFor="toggle-mode" className="text-sm cursor-pointer">
                Use Policy Number instead
              </Label>
              <Switch
                id="toggle-mode"
                checked={usePolicyNumber}
                onCheckedChange={handleToggleChange}
              disabled={loading}
            />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="first-name">First Name</Label>
            <Input
              id="first-name"
              type="text"
              placeholder="Enter your first name"
              value={firstName}
              onChange={handleFirstNameChange}
              disabled={loading}
              autoFocus
            />
          </div>

          {usePolicyNumber ? (
            <div className="space-y-2">
              <Label htmlFor="policy-number">Policy Number</Label>
              <Input
                id="policy-number"
                type="text"
                placeholder="e.g., POL-12345"
                value={policyNumber}
                onChange={handlePolicyNumberChange}
                disabled={loading}
              />
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="claim-id">Claim ID</Label>
              <Input
                id="claim-id"
                type="text"
                placeholder="e.g., PHX-2024-001"
                value={claimId}
                onChange={handleClaimIdChange}
                disabled={loading}
              />
            </div>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex justify-end">
            <Button 
              type="submit" 
              disabled={loading || !firstName.trim() || (usePolicyNumber ? !policyNumber.trim() : !claimId.trim())}
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Validate Access
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

