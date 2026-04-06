import { useRef, useCallback, useEffect } from 'react';

export type QueuedEvent = {
  id: string;
  message: string;
  timestamp: number;
  type: 'evidence_upload' | 'analysis_result' | 'other';
  metadata?: Record<string, any>;
};

interface UseEventQueueOptions {
  isAgentSpeaking: boolean;
  isUserSpeaking?: boolean;
  isConnected: boolean;
  sendMessage: (message: string) => Promise<boolean>;
  onEventProcessed?: (event: QueuedEvent) => void;
  onEventQueued?: (event: QueuedEvent) => void;
}

interface UseEventQueueReturn {
  queueEvent: (message: string, type?: QueuedEvent['type'], metadata?: Record<string, any>) => void;
  processQueue: () => Promise<void>;
  clearQueue: () => void;
  getQueueLength: () => number;
  isProcessing: boolean;
  combineWithUserMessage: (userMessage: string) => string;
  stopProcessingAndRequeue: () => void;
  shouldCombineWithUser: () => boolean;
}

/**
 * Custom hook that manages a queue of events to be sent to the AI agent.
 * Events are queued when the AI is speaking and processed when it stops.
 * 
 * @param options Configuration options for the event queue
 * @returns Queue management functions
 */
export function useEventQueue({
  isAgentSpeaking,
  isUserSpeaking = false,
  isConnected,
  sendMessage,
  onEventProcessed,
  onEventQueued,
}: UseEventQueueOptions): UseEventQueueReturn {
  const queueRef = useRef<QueuedEvent[]>([]);
  const isProcessingRef = useRef(false);
  const currentProcessingEventRef = useRef<QueuedEvent | null>(null);
  // Use ref for isUserSpeaking to get immediate updates (state updates are async)
  const isUserSpeakingRef = useRef(isUserSpeaking);
  // Flag to indicate we should combine queue with user message when user finishes
  const shouldCombineWithUserRef = useRef(false);

  // Update ref when isUserSpeaking changes
  useEffect(() => {
    isUserSpeakingRef.current = isUserSpeaking;
  }, [isUserSpeaking]);

  /**
   * Add an event to the queue
   */
  const queueEvent = useCallback(
    (message: string, type: QueuedEvent['type'] = 'other', metadata?: Record<string, any>) => {
      const event: QueuedEvent = {
        id: `event-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        message,
        timestamp: Date.now(),
        type,
        metadata,
      };

      queueRef.current.push(event);
      console.log(`[EventQueue] 📥 Event queued (${type}):`, {
        eventId: event.id,
        message: message.substring(0, 100) + (message.length > 100 ? '...' : ''),
        queueLength: queueRef.current.length,
        isAgentSpeaking,
        isUserSpeaking: isUserSpeakingRef.current,
        isConnected,
      });

      onEventQueued?.(event);
    },
    [isAgentSpeaking, isConnected, onEventQueued],
  );

  /**
   * Process all queued events
   */
  const processQueue = useCallback(async () => {
    // Don't process if already processing or queue is empty
    if (isProcessingRef.current || queueRef.current.length === 0) {
      return;
    }

    // Don't process if agent is still speaking
    if (isAgentSpeaking) {
      console.log('[EventQueue] ⏸️ Queue processing paused - agent is speaking');
      return;
    }

    // Don't process if user is speaking (use ref for immediate check)
    if (isUserSpeakingRef.current) {
      console.log('[EventQueue] ⏸️ Queue processing paused - user is speaking');
      return;
    }

    // Don't process if not connected
    if (!isConnected) {
      console.log('[EventQueue] ⏸️ Queue processing paused - not connected');
      return;
    }

    isProcessingRef.current = true;
    console.log(`[EventQueue] 🚀 Processing queue with ${queueRef.current.length} event(s)`);

    // Process events one by one to avoid overwhelming the agent
    const eventsToProcess = [...queueRef.current];
    queueRef.current = []; // Clear queue immediately to prevent duplicates

    for (const event of eventsToProcess) {
      try {
        // Check BEFORE sending if agent or user started speaking during processing (use ref for immediate check)
        if (isAgentSpeaking || isUserSpeakingRef.current) {
          console.log('[EventQueue] ⏸️ Agent or user started speaking, re-queuing remaining events');
          // Re-queue this event and all remaining events
          queueRef.current = [event, ...queueRef.current];
          break;
        }

        // Store current event being processed so we can re-queue it if user starts speaking
        currentProcessingEventRef.current = event;

        // Final check RIGHT BEFORE sending - if user started speaking, stop immediately (use ref)
        if (isUserSpeakingRef.current) {
          console.log('[EventQueue] ⏸️ User started speaking right before send - re-queuing event');
          queueRef.current = [event, ...queueRef.current];
          currentProcessingEventRef.current = null;
          break;
        }

        console.log(`[EventQueue] 📤 Sending event (${event.type}):`, {
          eventId: event.id,
          message: event.message.substring(0, 100) + (event.message.length > 100 ? '...' : ''),
        });

        const success = await sendMessage(event.message);
        
        // Clear current processing event after send completes
        currentProcessingEventRef.current = null;
        
        // Check again AFTER sending - if user started speaking during send, stop processing (use ref)
        if (isUserSpeakingRef.current) {
          console.log('[EventQueue] ⏸️ User started speaking during send - stopping processing');
          // Re-queue any remaining events
          const remainingEvents = eventsToProcess.slice(eventsToProcess.indexOf(event) + 1);
          if (remainingEvents.length > 0) {
            queueRef.current = [...remainingEvents, ...queueRef.current];
          }
          break;
        }

        if (success) {
          console.log(`[EventQueue] ✅ Event sent successfully (${event.type}):`, event.id);
          onEventProcessed?.(event);
        } else {
          console.log(`[EventQueue] ⚠️ Event send failed, re-queuing (${event.type}):`, event.id);
          // Re-queue if send failed
          queueRef.current.push(event);
        }

        // Small delay between events to avoid overwhelming the agent
        await new Promise((resolve) => setTimeout(resolve, 300));
      } catch (error) {
        console.error(`[EventQueue] ❌ Error processing event (${event.type}):`, error);
        // Re-queue on error
        queueRef.current.push(event);
      }
    }

    isProcessingRef.current = false;
    currentProcessingEventRef.current = null;

    if (queueRef.current.length > 0) {
      console.log(`[EventQueue] 📋 ${queueRef.current.length} event(s) remaining in queue`);
    } else {
      console.log('[EventQueue] ✅ Queue processing complete');
    }
  }, [isAgentSpeaking, isUserSpeaking, isConnected, sendMessage, onEventProcessed]);

  /**
   * Stop processing immediately and re-queue current event (called when user starts speaking)
   */
  const stopProcessingAndRequeue = useCallback(() => {
    if (isProcessingRef.current && currentProcessingEventRef.current) {
      console.log('[EventQueue] 🛑 User started speaking - stopping processing and re-queuing current event');
      // Re-queue the event that was being processed
      queueRef.current = [currentProcessingEventRef.current, ...queueRef.current];
      currentProcessingEventRef.current = null;
      isProcessingRef.current = false;
    }
  }, []);

  /**
   * Clear all queued events
   */
  const clearQueue = useCallback(() => {
    const clearedCount = queueRef.current.length;
    queueRef.current = [];
    console.log(`[EventQueue] 🗑️ Cleared ${clearedCount} event(s) from queue`);
  }, []);

  /**
   * Get current queue length
   */
  const getQueueLength = useCallback(() => {
    return queueRef.current.length;
  }, []);

  /**
   * Combine user message with all queued events
   * Returns combined message with context so agent responds to everything in ONE response
   * Format: "[Context: events] User's actual message"
   */
  const combineWithUserMessage = useCallback((userMessage: string): string => {
    if (queueRef.current.length === 0) {
      shouldCombineWithUserRef.current = false;
      return userMessage; // No queue events, return original user message
    }

    const eventsToCombine = [...queueRef.current];
    queueRef.current = []; // Clear queue after combining
    shouldCombineWithUserRef.current = false; // Clear flag after combining

    // Build context from queue events
    const notifications = eventsToCombine.map((event) => event.message);
    const eventsContext = notifications.join(' ');
    
    // Combine events as context WITH user message so agent addresses BOTH in one response
    // This prevents the disconnected feeling of separate responses
    let combinedMessage: string;
    if (userMessage && userMessage.trim()) {
      // Format: Context first, then user's message - agent should address both
      combinedMessage = `[System context: ${eventsContext}] The customer is now saying: "${userMessage}"`;
    } else {
      // No user speech, just send events
      combinedMessage = eventsContext;
    }

    console.log('[EventQueue] 🔗 Combined queue events with user message:', {
      hasUserMessage: userMessage.trim().length > 0,
      eventsCount: eventsToCombine.length,
      combinedLength: combinedMessage.length,
      eventTypes: eventsToCombine.map(e => e.type),
      preview: combinedMessage.substring(0, 200),
    });

    // Mark events as processed
    eventsToCombine.forEach((event) => {
      onEventProcessed?.(event);
    });

    return combinedMessage;
  }, [onEventProcessed]);

  /**
   * Check if we should combine queue with user message when user finishes speaking
   */
  const shouldCombineWithUser = useCallback((): boolean => {
    return shouldCombineWithUserRef.current && queueRef.current.length > 0;
  }, []);

  // Monitor user speaking state - set flag to combine queue with user message when they speak
  useEffect(() => {
    // If user starts speaking, set flag to combine queue with their message when they finish
    if (isUserSpeaking) {
      console.log('[EventQueue] 🗣️ User started speaking - will combine queue with user message when they finish');
      shouldCombineWithUserRef.current = true;
    }
  }, [isUserSpeaking]);

  // Store processQueue in a ref to avoid dependency issues
  const processQueueRef = useRef(processQueue);
  useEffect(() => {
    processQueueRef.current = processQueue;
  }, [processQueue]);

  // AUTO-PROCESS DISABLED: Events should ONLY be sent combined with user input
  // The queue will be processed when:
  // 1. User finishes speaking (via combineWithUserMessage called from PhenixChatNew)
  // This ensures actions are sent AFTER user input, not before
  useEffect(() => {
    if (!isAgentSpeaking && !isUserSpeaking && isConnected && queueRef.current.length > 0) {
      console.log('[EventQueue] 📋 Queue has pending events - waiting for user input to combine');
      // Do NOT auto-process - wait for user input
      // The combineWithUserMessage function will be called when user finishes speaking
    }
  }, [isAgentSpeaking, isUserSpeaking, isConnected]);

  return {
    queueEvent,
    processQueue,
    clearQueue,
    getQueueLength,
    isProcessing: isProcessingRef.current,
    combineWithUserMessage,
    stopProcessingAndRequeue,
    shouldCombineWithUser,
  };
}

