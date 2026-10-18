import * as Speech from 'expo-speech';

export interface SpeechSettings {
  language: string;
  rate: number;
}

export type SpeechState = 'idle' | 'speaking' | 'error';

interface SpeechCallbacks {
  onStateChange: (state: SpeechState, message?: string) => void;
}

let requestSequence = 0;
let activeRequest: number | null = null;
let stopQueue: Promise<void> = Promise.resolve();

export function speakText(
  text: string,
  settings: SpeechSettings,
  callbacks: SpeechCallbacks,
): number {
  const requestId = ++requestSequence;
  activeRequest = requestId;
  callbacks.onStateChange('speaking');

  stopQueue = stopQueue
    .then(async () => {
      await Speech.stop();
      if (activeRequest !== requestId) return;

      Speech.speak(text, {
        language: settings.language,
        rate: settings.rate,
        onDone: () => finishRequest(requestId, callbacks),
        onStopped: () => finishRequest(requestId, callbacks),
        onError: (error) => {
          if (activeRequest !== requestId) return;
          activeRequest = null;
          callbacks.onStateChange('error', error.message || 'Speech is unavailable. Check the device voice settings.');
        },
      });
    })
    .catch((error: unknown) => {
      if (activeRequest !== requestId) return;
      activeRequest = null;
      callbacks.onStateChange(
        'error',
        error instanceof Error ? error.message : 'Speech is unavailable. Check the device voice settings.',
      );
    });

  return requestId;
}

function finishRequest(requestId: number, callbacks: SpeechCallbacks): void {
  if (activeRequest !== requestId) return;
  activeRequest = null;
  callbacks.onStateChange('idle');
}

export async function stopSpeech(requestId?: number): Promise<void> {
  if (requestId !== undefined && activeRequest !== requestId) return;
  const stoppingRequest = activeRequest;
  activeRequest = null;
  requestSequence += 1;

  stopQueue = stopQueue
    .then(() => Speech.stop())
    .catch((error: unknown) => {
      if (activeRequest === null && (stoppingRequest === null || requestId === stoppingRequest)) {
        throw error instanceof Error ? error : new Error('Speech could not be stopped.');
      }
    });
  await stopQueue;
}

export async function getAvailableSpeechVoices(): Promise<Speech.Voice[]> {
  return Speech.getAvailableVoicesAsync();
}
