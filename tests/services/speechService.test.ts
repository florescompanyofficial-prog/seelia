import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(async () => undefined),
  getAvailableVoicesAsync: jest.fn(async () => [{ identifier: 'en-US', language: 'en-US', name: 'English' }]),
}));

import * as Speech from 'expo-speech';

import { getAvailableSpeechVoices, speakText, stopSpeech } from '@/services/speechService';

const flushSpeechQueue = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

describe('speech service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(async () => {
    await stopSpeech();
  });

  it('speaks using caregiver settings and reports completion', async () => {
    const states: string[] = [];
    speakText('Cup', { language: 'en-US', rate: 0.9 }, {
      onStateChange: (state) => states.push(state),
    });
    await flushSpeechQueue();

    expect(Speech.speak).toHaveBeenCalledWith('Cup', expect.objectContaining({ language: 'en-US', rate: 0.9 }));
    const options = jest.mocked(Speech.speak).mock.calls[0]?.[1];
    options?.onDone?.();
    expect(states).toEqual(['speaking', 'idle']);
  });

  it('cancels queued older speech so requests do not overlap', async () => {
    speakText('First', { language: 'en-US', rate: 0.9 }, { onStateChange: () => undefined });
    speakText('Second', { language: 'en-GB', rate: 1 }, { onStateChange: () => undefined });
    await flushSpeechQueue();

    expect(Speech.speak).toHaveBeenCalledTimes(1);
    expect(Speech.speak).toHaveBeenCalledWith('Second', expect.objectContaining({ language: 'en-GB', rate: 1 }));
  });

  it('stops active speech and exposes available device voices', async () => {
    const requestId = speakText('Book', { language: 'en-US', rate: 0.9 }, { onStateChange: () => undefined });
    await flushSpeechQueue();
    await stopSpeech(requestId);

    expect(Speech.stop).toHaveBeenCalled();
    await expect(getAvailableSpeechVoices()).resolves.toEqual([
      { identifier: 'en-US', language: 'en-US', name: 'English' },
    ]);
  });
});
