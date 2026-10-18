import { useCallback, useEffect, useRef, useState } from 'react';

import { speakText, stopSpeech, type SpeechState } from '@/services/speechService';

interface SpeechOptions {
  language: string;
  rate: number;
}

export function useSpeech(settings: SpeechOptions) {
  const [state, setState] = useState<SpeechState>('idle');
  const [error, setError] = useState<string | null>(null);
  const activeId = useRef<number | null>(null);

  const speak = useCallback((text: string) => {
    setError(null);
    activeId.current = speakText(text, settings, {
      onStateChange(nextState, message) {
        setState(nextState);
        setError(message ?? null);
      },
    });
  }, [settings.language, settings.rate]);

  const stop = useCallback(async () => {
    const requestId = activeId.current;
    activeId.current = null;
    try {
      await stopSpeech(requestId ?? undefined);
      setState('idle');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Speech could not be stopped.';
      setError(message);
      setState('error');
    }
  }, []);

  useEffect(() => {
    return () => {
      const requestId = activeId.current;
      if (requestId !== null) {
        void stopSpeech(requestId).catch((cause: unknown) => {
          console.error('Could not stop speech after leaving the screen.', cause);
        });
      }
    };
  }, []);

  return { speak, stop, state, error };
}
