
import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Mic, MicOff, Upload, Send, Paperclip } from 'lucide-react';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  onFileUpload: (files: FileList) => void;
  isVoiceActive: boolean;
  onToggleVoice: () => void;
  onVoiceDisrupt?: () => void;
}

const ChatInput = ({ onSendMessage, onFileUpload, isVoiceActive, onToggleVoice, onVoiceDisrupt }: ChatInputProps) => {
  const [message, setMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim()) {
      // If voice is active, disrupt it first
      if (isVoiceActive && onVoiceDisrupt) {
        onVoiceDisrupt();
      }
      onSendMessage(message.trim());
      setMessage('');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileUpload(e.target.files);
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="p-6 bg-white/80 backdrop-blur-sm border-t border-[hsl(var(--phenix-sage))]">
      {/* Input Form - Simplified */}
      <form onSubmit={handleSubmit} className="flex items-end gap-4">
        {/* Text Input - Larger */}
        <div className="flex-1">
          <Input
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              // If user starts typing while voice is active, disrupt voice
              if (isVoiceActive && e.target.value && onVoiceDisrupt) {
                onVoiceDisrupt();
              }
            }}
            onKeyPress={handleKeyPress}
            placeholder={isVoiceActive ? "Voice recording active - typing will stop recording" : "Tell Sophie what happened, or ask any questions..."}
            className={`h-16 text-xl rounded-2xl border-2 ${isVoiceActive ? 'border-red-400 bg-red-50' : 'border-[hsl(var(--phenix-sage))] bg-white/90'} focus:border-[hsl(var(--phenix-gold))] px-6`}
          />
        </div>

        {/* Send Button */}
        <Button
          type="submit"
          size="lg"
          disabled={!message.trim()}
          className="h-16 w-16 rounded-2xl bg-gradient-to-r from-[hsl(var(--phenix-gold))] to-[hsl(var(--phenix-gold-dark))] hover:from-[hsl(var(--phenix-gold-dark))] hover:to-[hsl(var(--phenix-gold))] text-[hsl(var(--phenix-charcoal))] disabled:opacity-50"
        >
          <Send className="w-7 h-7" />
        </Button>
      </form>

      {/* Helper Text */}
      <div className="mt-4 text-center text-sm text-[hsl(var(--phenix-charcoal-light))]">
        💾 Your conversation is automatically saved
      </div>
    </div>
  );
};

export default ChatInput;
