import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { MicIcon, Square } from 'lucide-react';

interface VoiceInterfaceProps {
  isVoiceActive: boolean;
  recordingTime: number;
  onToggleVoice: () => void;
  shouldAnimate?: boolean;
  readOnly?: boolean;
}

const VoiceInterface: React.FC<VoiceInterfaceProps> = ({
  isVoiceActive,
  recordingTime,
  onToggleVoice,
  shouldAnimate = true,
  readOnly = false
}) => {
  const [animationTime, setAnimationTime] = useState(0);

  // Update animation time more frequently for smooth wave effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isVoiceActive) {
      interval = setInterval(() => {
        setAnimationTime(Date.now());
      }, 50); // Update every 50ms for smooth animation
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isVoiceActive]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (isVoiceActive) {
    return (
      <div className="text-center px-4">
        <h3 className="text-base sm:text-lg font-semibold text-[hsl(var(--phenix-charcoal))] mb-3 sm:mb-4">
          Speak with Sophie
        </h3>
        
        {/* Recording State - Horizontal Layout */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-lg border border-gray-100 max-w-2xl mx-auto">
          <div className="flex items-center justify-between gap-6">
            {/* Left: Timer */}
            <div className="text-lg sm:text-xl font-mono text-[hsl(var(--phenix-charcoal))] min-w-[60px]">
              {formatTime(recordingTime)}
            </div>

            {/* Center: Audio Waveform - Continuous flowing animation */}
            <div className="flex items-end space-x-1 flex-1 justify-center">
              {[...Array(16)].map((_, i) => (
                <div
                  key={i}
                  className="bg-gradient-to-t from-[hsl(var(--phenix-gold))] to-[hsl(var(--phenix-gold-dark))] rounded-full"
                  style={{
                    width: '3px',
                    height: `${15 + Math.sin(animationTime / 100 + i * 0.8) * 12}px`,
                    transition: 'height 0.1s ease-out',
                    animation: `wave-flow 2s ease-in-out infinite`,
                    animationDelay: `${i * 0.1}s`
                  }}
                />
              ))}
            </div>

            {/* Right: Stop Button */}
            {!readOnly && (
              <Button
                onClick={onToggleVoice}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gray-600 hover:bg-gray-700 text-white shadow-lg transition-all duration-200 flex items-center justify-center flex-shrink-0"
              >
                <Square className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
              </Button>
            )}
          </div>

          <p className="text-xs sm:text-sm text-[hsl(var(--phenix-charcoal-light))] mt-3 text-center">
            {readOnly ? 'Sophie is listening...' : 'Sophie is listening... Tap to stop'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="text-center px-4 mt-8">
      {/* Initial State */}
      <div className="bg-transparent rounded-2xl sm:rounded-3xl p-6 sm:p-12 max-w-sm sm:max-w-md mx-auto">
        {/* Title moved closer to button */}
        <h3 className="text-base sm:text-lg font-semibold text-[hsl(var(--phenix-charcoal))] mb-3 sm:mb-4">
          Speak with Sophie
        </h3>
        
        <div className="relative flex items-center justify-center">
          {/* Wave Animation Circles - only animate when shouldAnimate is true */}
          {shouldAnimate && (
            <>
              <div className="absolute w-24 h-24 sm:w-32 sm:h-32 rounded-full border-2 border-[hsl(var(--phenix-gold))]/40 animate-ping" style={{ animationDuration: '4s' }}></div>
              <div className="absolute w-28 h-28 sm:w-36 sm:h-36 rounded-full border-2 border-[hsl(var(--phenix-gold))]/30 animate-ping" style={{ animationDuration: '4s', animationDelay: '1.4s' }}></div>
              <div className="absolute w-32 h-32 sm:w-40 sm:h-40 rounded-full border-2 border-[hsl(var(--phenix-gold))]/20 animate-ping" style={{ animationDuration: '4s', animationDelay: '2.8s' }}></div>
            </>
          )}
          
          {readOnly ? (
            <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-gradient-to-br from-[hsl(var(--phenix-gold))] to-[hsl(var(--phenix-gold-dark))] text-white shadow-2xl border-4 border-white relative z-10 flex items-center justify-center">
              <MicIcon className="w-20 h-20 sm:w-24 sm:h-24" strokeWidth={1} />
            </div>
          ) : (
            <Button 
              onClick={onToggleVoice}
              className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-gradient-to-br from-[hsl(var(--phenix-gold))] to-[hsl(var(--phenix-gold-dark))] hover:from-[hsl(var(--phenix-gold-dark))] hover:to-[hsl(var(--phenix-gold))] text-white shadow-2xl transition-all duration-300 hover:scale-105 border-4 border-white relative z-10 flex items-center justify-center"
            >
              {/* Much much larger mic icon - 5x bigger */}
              <MicIcon className="w-20 h-20 sm:w-24 sm:h-24" strokeWidth={1} />
            </Button>
          )}
        </div>
        
        <p className="text-xs sm:text-sm text-[hsl(var(--phenix-charcoal-light))] mt-4 sm:mt-6">
          Click to start voice conversation with Sophie
        </p>
      </div>
    </div>
  );
};

export default VoiceInterface;