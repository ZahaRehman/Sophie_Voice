import React from 'react';
import { Button } from '@/components/ui/button';
import { Volume2, VolumeX, PhoneOff, MessageSquare, Mic } from 'lucide-react';

interface Message {
  id: string;
  type: 'assistant' | 'user';  // Changed from 'ai' to 'assistant' to match DB constraint
  content: string;
  timestamp: Date;
}

interface CallPanelProps {
  messages: Message[];
  isConnected?: boolean;
  muted?: boolean;
  stageCount?: number;
  activeStage?: number;
  onToggleMute?: () => void;
  onEndCall?: () => void;
  mode?: 'call' | 'chat';
  isActive?: boolean;
  isAgentSpeaking?: boolean;
  isUserSpeaking?: boolean;
  audioLevel?: number; // 0-1 audio level from VAD
  vadActive?: boolean; // Whether VAD is currently active
  onSwitchToChat?: () => void;
  onSwitchToCall?: () => void;
  onResumeCall?: () => void;
  hasEverStarted?: boolean;
}

const CallPanel: React.FC<CallPanelProps> = ({
  messages,
  isConnected = true,
  muted = false,
  stageCount = 0,
  activeStage = 0,
  onToggleMute,
  onEndCall,
  mode = 'call',
  isActive = true,
  isAgentSpeaking = false,
  isUserSpeaking = false,
  audioLevel = 0,
  vadActive = false,
  onSwitchToChat,
  onSwitchToCall,
  onResumeCall,
  hasEverStarted = false,
}) => {
  const recent = messages.slice(-4); // kept for potential future use

  return (
    <div className="h-full flex flex-col bg-white/30 backdrop-blur-sm">
      {/* Header moved to TopSummaryBar */}

      {/* Central orb + status */}
      <div className="flex-1 flex items-center justify-center">
        {isActive ? (
          <div className="relative w-56 h-56 md:w-64 md:h-64">
            <div className="absolute inset-0">
              <span className={`ripple-ring ${isAgentSpeaking ? 'ripple-fast' : 'ripple-slow'}`} />
              <span className={`ripple-ring ripple-delay-1 ${isAgentSpeaking ? 'ripple-fast' : 'ripple-slow'}`} />
              <span className={`ripple-ring ripple-delay-2 ${isAgentSpeaking ? 'ripple-fast' : 'ripple-slow'}`} />
            </div>
            <div className={`absolute inset-0 rounded-full bg-gradient-to-br from-[hsl(var(--phenix-gold))] to-[hsl(var(--phenix-gold-dark))] opacity-90 shadow-[0_0_40px_hsl(var(--phenix-gold)/0.4)] ${isAgentSpeaking ? 'scale-105 pulse' : isUserSpeaking ? 'scale-100' : ''}`} />
            <div className="absolute inset-2 rounded-full border-2 border-white/50" />
            <div className="absolute -inset-4 rounded-full border border-[hsl(var(--phenix-gold))]/30" />
            <div className="absolute inset-0 flex items-center justify-center text-center">
              <div>
                <div className="text-sm text-[hsl(var(--phenix-charcoal))]/80">Agent status</div>
                <div className="text-xl font-semibold text-[hsl(var(--phenix-charcoal))]">
                  {muted 
                    ? 'Muted' 
                    : isConnected 
                      ? (isAgentSpeaking 
                          ? 'Agent speaking' 
                          : isUserSpeaking 
                            ? 'Listening' 
                            : 'Ready to speak')
                      : 'Connecting…'}
                </div>
                <div className="text-xs mt-1 text-[hsl(var(--phenix-charcoal))]/70">
                  {muted 
                    ? 'Tap to unmute' 
                    : isConnected 
                      ? (isAgentSpeaking 
                          ? 'Please wait for agent to finish' 
                          : isUserSpeaking 
                            ? 'Speak now' 
                            : 'You can speak now')
                      : 'Please wait'}
                </div>
                {/* Audio level indicator from VAD */}
                {vadActive && isConnected && !isAgentSpeaking && (
                  <div className="mt-2 w-24 mx-auto">
                    <div className="h-1.5 bg-[hsl(var(--phenix-charcoal))]/20 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-75 ${
                          isUserSpeaking 
                            ? 'bg-green-500' 
                            : 'bg-[hsl(var(--phenix-charcoal))]/40'
                        }`}
                        style={{ width: `${Math.min(audioLevel * 500, 100)}%` }}
                      />
                    </div>
                    <div className="text-[10px] mt-0.5 text-[hsl(var(--phenix-charcoal))]/50">
                      {isUserSpeaking ? 'Voice detected' : 'Listening...'}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center">
            <div className="relative w-56 h-56 md:w-64 md:h-64">
              <button
                onClick={onResumeCall}
                className="absolute inset-0 rounded-full focus:outline-none focus:ring-2 focus:ring-[hsl(var(--phenix-gold))]/50"
                aria-label={hasEverStarted ? 'Resume call' : 'Start call'}
              >
                <span className="absolute inset-0 rounded-full bg-gradient-to-br from-[hsl(var(--phenix-gold))] to-[hsl(var(--phenix-gold-dark))] opacity-90 shadow-[0_0_40px_hsl(var(--phenix-gold)/0.4)]" />
                <span className="absolute inset-2 rounded-full border-2 border-white/50" />
                <span className="absolute -inset-4 rounded-full border border-[hsl(var(--phenix-gold))]/30" />
                <span className="absolute inset-0 flex items-center justify-center text-center">
                  <span className="text-xl font-semibold text-[hsl(var(--phenix-charcoal))]">{hasEverStarted ? 'Resume' : 'Start'}</span>
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="px-4 py-3 border-t border-[hsl(var(--phenix-sage))]">
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" onClick={onToggleMute} className="text-[hsl(var(--phenix-charcoal))]" disabled={!isActive}>
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </Button>
          <Button variant="destructive" size="lg" onClick={onEndCall} disabled={!isActive || !isConnected} aria-disabled={!isActive || !isConnected}>
            <PhoneOff className="w-5 h-5" />
          </Button>
          {mode === 'call' ? (
            <Button variant="ghost" size="sm" onClick={onSwitchToChat} className="text-[hsl(var(--phenix-charcoal))]">
              <MessageSquare className="w-4 h-4" />
            </Button>
          ) : (
            <Button variant="secondary" size="sm" onClick={onSwitchToCall}>
              <Mic className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CallPanel;
