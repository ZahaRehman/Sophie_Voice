import React from 'react';
import { Button } from '@/components/ui/button';

interface DemoStepperProps {
  onNext: () => void;
  onBack: () => void;
  label?: string;
}

const DemoStepper: React.FC<DemoStepperProps> = ({ onNext, onBack, label = 'Demo Controls' }) => {
  return (
    <div className="fixed bottom-4 left-4 z-50 bg-white/80 backdrop-blur-md border border-[hsl(var(--phenix-sage))] rounded-lg shadow-sm px-3 py-2 flex items-center gap-2">
      <span className="text-xs text-[hsl(var(--phenix-charcoal-light))]">{label}</span>
      <Button size="sm" variant="outline" className="h-7" onClick={onBack}>Back</Button>
      <Button size="sm" className="h-7 bg-[hsl(var(--phenix-gold))] hover:bg-[hsl(var(--phenix-gold-dark))] text-[hsl(var(--phenix-charcoal))]" onClick={onNext}>Next</Button>
    </div>
  );
};

export default DemoStepper;
