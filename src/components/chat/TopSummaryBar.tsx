import React from 'react';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

interface TopSummaryBarProps {
  claimId: string;
  customerName: string;
  insurer: string;
  completedCount: number;
  totalItems: number;
  progress: number;
  agentStatus: string;
  onExit: () => void;
}

const TopSummaryBar: React.FC<TopSummaryBarProps> = ({
  claimId,
  customerName,
  insurer,
  completedCount,
  totalItems,
  progress,
  agentStatus,
  onExit,
}) => {
  return (
    <header className="sticky top-0 z-20 w-full border-b border-[hsl(var(--phenix-sage))] bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      <div className="max-w-screen-2xl mx-auto px-4 md:px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[hsl(var(--phenix-gold))] to-[hsl(var(--phenix-gold-dark))] shadow-[0_0_20px_hsl(var(--phenix-gold)/0.3)] flex items-center justify-center">
            <span className="text-[hsl(var(--phenix-charcoal))] text-xs font-bold">PX</span>
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold text-[hsl(var(--phenix-charcoal))]">PHENIX Claims</div>
            <div className="text-xs text-[hsl(var(--phenix-charcoal-light))]">{insurer} · Claim {claimId} · {customerName}</div>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-6">
          <div className="text-sm text-[hsl(var(--phenix-charcoal))]">{agentStatus}</div>
          <div className="w-48 h-2 rounded-full bg-[hsl(var(--phenix-sage))]/40 overflow-hidden">
            <div className="h-full bg-[hsl(var(--phenix-gold))] transition-[width] duration-500" style={{ width: `${progress}%` }} />
          </div>
          <div className="text-xs text-[hsl(var(--phenix-charcoal-light))]">{completedCount}/{totalItems}</div>
          <Button variant="ghost" size="sm" onClick={onExit} aria-label="Exit to home">
            <X className="w-4 h-4" />
          </Button>
        </div>
        <div className="md:hidden">
          <Button variant="ghost" size="sm" onClick={onExit} aria-label="Exit to home">
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </header>
  );
};

export default TopSummaryBar;
