import React, { useState } from 'react';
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

interface IdentityVerificationModalProps {
  open: boolean;
  onContinue: () => void;
}

export function IdentityVerificationModal({
  open,
  onContinue,
}: IdentityVerificationModalProps) {
  const [claimIdInput, setClaimIdInput] = useState('');
  const [userNameInput, setUserNameInput] = useState('');

  const handleContinue = () => {
    localStorage.setItem('claim_verification_done', 'true');
    onContinue();
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md bg-white border border-[hsl(var(--phenix-sage))] [&>button]:hidden">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-[hsl(var(--phenix-charcoal))]">
            Verify Your Identity
          </DialogTitle>
          <DialogDescription className="text-[hsl(var(--phenix-charcoal-light))]">
            Please enter your claim details to continue.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="claim-id" className="text-[hsl(var(--phenix-charcoal))]">
              Claim ID
            </Label>
            <Input
              id="claim-id"
              value={claimIdInput}
              onChange={(e) => setClaimIdInput(e.target.value)}
              placeholder="Enter your claim ID"
              className="border-[hsl(var(--phenix-sage))] focus:border-[hsl(var(--phenix-gold))]"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="user-name" className="text-[hsl(var(--phenix-charcoal))]">
              User Name
            </Label>
            <Input
              id="user-name"
              value={userNameInput}
              onChange={(e) => setUserNameInput(e.target.value)}
              placeholder="Enter your name"
              className="border-[hsl(var(--phenix-sage))] focus:border-[hsl(var(--phenix-gold))]"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <Button
            onClick={handleContinue}
            className="bg-gradient-to-r from-[hsl(var(--phenix-gold))] to-[hsl(var(--phenix-gold-dark))] hover:from-[hsl(var(--phenix-gold-dark))] hover:to-[hsl(var(--phenix-gold))] text-[hsl(var(--phenix-charcoal))] font-semibold"
          >
            Continue
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

