import React from 'react';
import { Check } from 'lucide-react';

interface ClaimItem {
  id: number;
  name: string;
  completed: boolean;
  icon: string;
}

interface FlowBoardProps {
  items: ClaimItem[];
  currentItemIndex: number;
  customerName: string;
  currentContent: string;
  isPureText: boolean;
  isTyping: boolean;
}

const FlowBoard: React.FC<FlowBoardProps> = ({
  items,
  currentItemIndex,
  customerName,
  currentContent,
  isPureText,
  isTyping,
}) => {
  return (
    <div className="h-full flex flex-col">
      {/* Overview header */}
      <div className="px-6 pt-6 pb-2">
        <div className="flex items-center justify-between">
          <div className="text-sm text-[hsl(var(--phenix-charcoal-light))]">
            {customerName}'s Claim · {items.filter(i => i.completed).length}/{items.length} items verified
          </div>
          <div className="flex items-center gap-1">
            {items.map((it, idx) => (
              <span
                key={it.id}
                title={it.name}
                className={`w-2.5 h-2.5 rounded-full ${
                  it.completed
                    ? 'bg-[hsl(var(--phenix-gold))]'
                    : idx === currentItemIndex
                      ? 'bg-[hsl(var(--phenix-charcoal))]'
                      : 'bg-[hsl(var(--phenix-sage))]'
                }`}
              />
            ))}
          </div>
        </div>
        {/* Mini item list */}
        <div className="mt-3 flex flex-wrap gap-2">
          {items.map((it, idx) => (
            <div
              key={it.id}
              className={`text-xs px-2 py-1 rounded-full border ${
                it.completed
                  ? 'border-[hsl(var(--phenix-gold))] text-[hsl(var(--phenix-charcoal))] bg-[hsl(var(--phenix-gold))]/15'
                  : idx === currentItemIndex
                    ? 'border-[hsl(var(--phenix-charcoal))] text-[hsl(var(--phenix-charcoal))] bg-white/60'
                    : 'border-[hsl(var(--phenix-sage))] text-[hsl(var(--phenix-charcoal-light))] bg-white/40'
              }`}
            >
              <span className="inline-flex items-center gap-1">
                {it.completed && <Check className="w-3 h-3" />}
                {it.name}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-4 flex items-center gap-2">
          <div className="w-8 h-8 bg-[hsl(var(--phenix-gold))] rounded-full flex items-center justify-center">
            <span className="text-sm font-bold text-[hsl(var(--phenix-charcoal))]">S</span>
          </div>
          <span className="text-sm text-[hsl(var(--phenix-charcoal-light))]">Sophie:</span>
        </div>

        {isPureText ? (
          <div className="flex items-center justify-center h-full">
            <div className="max-w-4xl px-8 text-[hsl(var(--phenix-charcoal))] leading-relaxed whitespace-pre-wrap text-3xl font-medium text-center">
              {!isTyping && currentContent}
              {isTyping && (
                <div className="flex items-center justify-center gap-3 text-3xl font-medium text-[hsl(var(--phenix-charcoal-light))]">
                  <div className="w-3 h-3 bg-[hsl(var(--phenix-gold))] rounded-full animate-bounce" />
                  <div className="w-3 h-3 bg-[hsl(var(--phenix-gold))] rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                  <div className="w-3 h-3 bg-[hsl(var(--phenix-gold))] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                  <span className="ml-3">Sophie is thinking...</span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="ml-2 md:ml-8">
            <div className="text-[hsl(var(--phenix-charcoal))] leading-relaxed whitespace-pre-wrap text-3xl font-medium text-left">
              {!isTyping && currentContent}
              {isTyping && (
                <div className="flex items-center gap-3 text-3xl font-medium text-[hsl(var(--phenix-charcoal-light))]">
                  <div className="w-3 h-3 bg-[hsl(var(--phenix-gold))] rounded-full animate-bounce" />
                  <div className="w-3 h-3 bg-[hsl(var(--phenix-gold))] rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                  <div className="w-3 h-3 bg-[hsl(var(--phenix-gold))] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                  <span className="ml-3">Sophie is thinking...</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FlowBoard;
