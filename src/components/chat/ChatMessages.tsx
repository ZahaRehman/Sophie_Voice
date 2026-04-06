
import React, { useEffect, useRef } from 'react';
import { User, Bot } from 'lucide-react';

interface Message {
  id: string;
  type: 'assistant' | 'user';
  content: string;
  timestamp: Date;
}

interface ChatMessagesProps {
  messages: Message[];
  isTyping: boolean;
  customerName: string;
}

/**
 * Extract the original user message from a combined message format.
 * Combined messages look like: 'The customer said: "actual message". Additionally, ...'
 * This function returns just "actual message" for display purposes.
 */
const extractDisplayMessage = (content: string, type: 'assistant' | 'user'): string => {
  if (type !== 'user') {
    return content;
  }
  
  // Check if this is a combined message format: 'The customer said: "..."'
  // Use greedy match for the quoted content, then look for ". Additionally" or end of quote
  const customerSaidMatch = content.match(/^The customer said:\s*"(.+?)"\.\s*(?:Additionally|$)/s);
  if (customerSaidMatch && customerSaidMatch[1]) {
    return customerSaidMatch[1].trim();
  }
  
  // Also try matching without the period after quote (edge case)
  const altMatch = content.match(/^The customer said:\s*"(.+?)"\s*(?:Additionally|$)/s);
  if (altMatch && altMatch[1]) {
    return altMatch[1].trim();
  }
  
  return content;
};

const ChatMessages = ({ messages, isTyping, customerName }: ChatMessagesProps) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      {messages.map((message) => (
        <div
          key={message.id}
          className={`flex flex-col w-full ${message.type === 'user' ? 'items-end' : 'items-start'}`}
        >
          {/* Avatar above message */}
          <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 mb-2 ${
            message.type === 'assistant'   // Changed from 'ai' to 'assistant'
              ? 'bg-gradient-to-br from-[hsl(var(--phenix-gold))] to-[hsl(var(--phenix-gold-dark))]' 
              : 'bg-[hsl(var(--phenix-sage))]'
          }`}>
            {message.type === 'assistant' ? (  // Changed from 'ai' to 'assistant'
              <User className="w-6 h-6 text-[hsl(var(--phenix-charcoal))]" />
            ) : (
              <div className="w-6 h-6 bg-[hsl(var(--phenix-charcoal))] rounded-full flex items-center justify-center">
                <span className="text-white text-xs font-bold">
                  {customerName.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
          </div>

          {/* Message Bubble */}
          <div className={`w-full flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex flex-col ${message.type === 'user' ? 'items-end' : 'items-start'} max-w-[80%]`}>
              <div className={`inline-block px-6 py-4 rounded-3xl ${
                message.type === 'assistant'
                  ? 'bg-white shadow-lg border border-[hsl(var(--phenix-sage))]'
                  : 'bg-[hsl(var(--phenix-charcoal))] text-white'
              }`}>
                <p className={`text-lg leading-relaxed break-words ${
                  message.type === 'assistant'
                    ? 'text-[hsl(var(--phenix-charcoal))]' 
                    : 'text-white'
                }`}>
                  {extractDisplayMessage(message.content, message.type)}
                </p>
              </div>
              <p className={`text-sm text-[hsl(var(--phenix-charcoal-light))] mt-2 ${
                message.type === 'user' ? 'text-right' : 'text-left'
              }`}>
                {message.type === 'assistant' ? 'Sophie' : (customerName || 'You')} • {formatTime(message.timestamp)}
              </p>
            </div>
          </div>
        </div>
      ))}

      {/* Typing Indicator */}
      {isTyping && (
        <div className="flex flex-col items-start w-full">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[hsl(var(--phenix-gold))] to-[hsl(var(--phenix-gold-dark))] flex items-center justify-center mb-2">
            <User className="w-6 h-6 text-[hsl(var(--phenix-charcoal))]" />
          </div>
          <div className="bg-white shadow-lg border border-[hsl(var(--phenix-sage))] px-6 py-4 rounded-3xl">
            <div className="flex space-x-2">
              <div className="w-2 h-2 bg-[hsl(var(--phenix-charcoal-light))] rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-[hsl(var(--phenix-charcoal-light))] rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
              <div className="w-2 h-2 bg-[hsl(var(--phenix-charcoal-light))] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            </div>
          </div>
        </div>
      )}

      <div ref={messagesEndRef} />
    </div>
  );
};

export default ChatMessages;
