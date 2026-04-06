import { useState, useRef, useCallback, useEffect } from 'react';

export interface VADConfig {
  /** Energy threshold (0-1) for speech detection. Default: 0.015 */
  energyThreshold?: number;
  /** Duration of silence (ms) to consider speech ended. Default: 800 */
  silenceDuration?: number;
  /** Minimum speech duration (ms) to trigger detection. Default: 100 */
  minSpeechDuration?: number;
  /** Smoothing factor for energy calculation (0-1). Default: 0.95 */
  smoothingFactor?: number;
}

export interface VADState {
  isSpeaking: boolean;
  audioLevel: number;
  isActive: boolean;
}

export interface UseVADReturn {
  state: VADState;
  startVAD: (stream: MediaStream) => void;
  stopVAD: () => void;
  updateConfig: (config: Partial<VADConfig>) => void;
}

const DEFAULT_CONFIG: Required<VADConfig> = {
  energyThreshold: 0.035,      // Increased from 0.015 - requires louder audio to trigger
  silenceDuration: 800,
  minSpeechDuration: 200,      // Increased from 100ms - requires longer speech to trigger
  smoothingFactor: 0.96,       // Slightly more smoothing to filter noise spikes
};

/**
 * Custom Voice Activity Detection hook
 * Monitors audio input to detect speech vs silence/noise
 */
export function useVoiceActivityDetection(
  config?: VADConfig,
  onSpeechStart?: () => void,
  onSpeechEnd?: () => void
): UseVADReturn {
  const [state, setState] = useState<VADState>({
    isSpeaking: false,
    audioLevel: 0,
    isActive: false,
  });

  const configRef = useRef<Required<VADConfig>>({ ...DEFAULT_CONFIG, ...config });
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const silenceStartRef = useRef<number | null>(null);
  const speechStartRef = useRef<number | null>(null);
  const isSpeakingRef = useRef(false);
  const smoothedEnergyRef = useRef(0);

  // Callbacks refs to avoid stale closures
  const onSpeechStartRef = useRef(onSpeechStart);
  const onSpeechEndRef = useRef(onSpeechEnd);

  useEffect(() => {
    onSpeechStartRef.current = onSpeechStart;
    onSpeechEndRef.current = onSpeechEnd;
  }, [onSpeechStart, onSpeechEnd]);

  const calculateEnergy = useCallback((dataArray: Uint8Array): number => {
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      // Normalize to -1 to 1 range
      const normalized = (dataArray[i] - 128) / 128;
      sum += normalized * normalized;
    }
    return Math.sqrt(sum / dataArray.length);
  }, []);

  const processAudio = useCallback(() => {
    if (!analyserRef.current) return;

    const analyser = analyserRef.current;
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteTimeDomainData(dataArray);

    const energy = calculateEnergy(dataArray);
    const config = configRef.current;

    // Apply exponential smoothing to reduce noise spikes
    smoothedEnergyRef.current = 
      config.smoothingFactor * smoothedEnergyRef.current + 
      (1 - config.smoothingFactor) * energy;

    const smoothedEnergy = smoothedEnergyRef.current;
    const now = Date.now();
    const isAboveThreshold = smoothedEnergy > config.energyThreshold;

    if (isAboveThreshold) {
      // Potential speech detected
      silenceStartRef.current = null;

      if (!speechStartRef.current) {
        speechStartRef.current = now;
      }

      // Check if speech duration meets minimum
      const speechDuration = now - speechStartRef.current;
      if (speechDuration >= config.minSpeechDuration && !isSpeakingRef.current) {
        isSpeakingRef.current = true;
        setState(prev => ({ ...prev, isSpeaking: true }));
        console.log('[VAD] Speech started, energy:', smoothedEnergy.toFixed(4));
        onSpeechStartRef.current?.();
      }
    } else {
      // Below threshold - potential silence
      speechStartRef.current = null;

      if (isSpeakingRef.current) {
        if (!silenceStartRef.current) {
          silenceStartRef.current = now;
        }

        const silenceDuration = now - silenceStartRef.current;
        if (silenceDuration >= config.silenceDuration) {
          isSpeakingRef.current = false;
          setState(prev => ({ ...prev, isSpeaking: false }));
          console.log('[VAD] Speech ended after', silenceDuration, 'ms silence');
          onSpeechEndRef.current?.();
          silenceStartRef.current = null;
        }
      }
    }

    setState(prev => ({ ...prev, audioLevel: smoothedEnergy }));
    animationFrameRef.current = requestAnimationFrame(processAudio);
  }, [calculateEnergy]);

  const startVAD = useCallback((stream: MediaStream) => {
    try {
      // Clean up existing
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }

      const audioContext = new AudioContext({ sampleRate: 16000 });
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.3;

      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      sourceRef.current = source;

      // Reset state
      isSpeakingRef.current = false;
      smoothedEnergyRef.current = 0;
      silenceStartRef.current = null;
      speechStartRef.current = null;

      setState({
        isSpeaking: false,
        audioLevel: 0,
        isActive: true,
      });

      // Start processing
      processAudio();
      console.log('[VAD] Started with config:', configRef.current);
    } catch (error) {
      console.error('[VAD] Error starting:', error);
    }
  }, [processAudio]);

  const stopVAD = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    analyserRef.current = null;
    isSpeakingRef.current = false;

    setState({
      isSpeaking: false,
      audioLevel: 0,
      isActive: false,
    });

    console.log('[VAD] Stopped');
  }, []);

  const updateConfig = useCallback((newConfig: Partial<VADConfig>) => {
    configRef.current = { ...configRef.current, ...newConfig };
    console.log('[VAD] Config updated:', configRef.current);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopVAD();
    };
  }, [stopVAD]);

  return {
    state,
    startVAD,
    stopVAD,
    updateConfig,
  };
}
