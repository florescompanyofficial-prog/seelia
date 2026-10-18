import { describe, expect, it, jest } from '@jest/globals';

import {
  acceptReviewedSuggestion,
  recognizeWithTimeout,
  requireLiveRecognitionConsent,
  validateRecognitionResponse,
  type AIRecognitionService,
} from '@/ai/recognition';
import {
  mockRecognitionService,
  unavailableLiveRecognitionService,
} from '@/ai/mockRecognitionService';
import { createMockAIRecognitionService } from '@/tests/fixtures/mockAIRecognitionService';

const request = { imageUri: 'file:///private/photo.jpg' };

describe('AI recognition boundaries', () => {
  it('returns a repeatable example marked simulated and never presents it as image analysis', async () => {
    const response = await createMockAIRecognitionService().recognize(request);
    await expect(mockRecognitionService.recognize(request)).resolves.toEqual(response);
    expect(response).toEqual({
      mode: 'mock',
      suggestion: { label: 'Example object' },
    });
  });

  it('rejects unsupported, empty, and malformed recognition input and output', async () => {
    await expect(mockRecognitionService.recognize({ imageUri: '' })).rejects.toMatchObject({ code: 'invalid_image' });
    await expect(mockRecognitionService.recognize({ imageUri: 'https://example.com/photo.jpg' }))
      .rejects.toMatchObject({ code: 'invalid_image' });
    expect(() => validateRecognitionResponse({ mode: 'mock', suggestion: { label: ' ' } }))
      .toThrow('usable object name');
    expect(() => validateRecognitionResponse({
      mode: 'live',
      suggestion: { label: 'cup' },
    }, 'mock')).toThrow('invalid result');
  });

  it('requires an affirmative review and validates every caregiver-edited field', () => {
    expect(() => acceptReviewedSuggestion({ label: 'cup' }, false))
      .toThrow('must review and approve');
    expect(() => acceptReviewedSuggestion({ label: ' ' }, true))
      .toThrow('cannot be empty');
    expect(acceptReviewedSuggestion({
      label: ' cup ',
      category: ' Kitchen ',
      description: ' A familiar cup. ',
    }, true)).toEqual({
      label: 'cup',
      category: 'Kitchen',
      description: 'A familiar cup.',
      caregiverReviewed: true,
    });
  });

  it('always disables live mode, including when a caller claims consent', async () => {
    expect(() => requireLiveRecognitionConsent(false)).toThrow('permission is required');
    expect(() => requireLiveRecognitionConsent(true)).toThrow('unavailable');
    await expect(unavailableLiveRecognitionService.recognize(request)).rejects.toMatchObject({
      code: 'unavailable',
    });
  });

  it('maps service errors without exposing internal error messages', async () => {
    const service: AIRecognitionService = {
      mode: 'mock',
      async recognize() {
        throw new Error('private implementation detail');
      },
    };
    await expect(recognizeWithTimeout(service, request)).rejects.toMatchObject({
      code: 'failed',
      message: expect.stringContaining('manually'),
    });
  });

  it('times out pending work and forwards cancellation to the service', async () => {
    let observedSignal: AbortSignal | undefined;
    const service: AIRecognitionService = {
      mode: 'mock',
      recognize(input) {
        observedSignal = input.signal;
        return new Promise(() => undefined);
      },
    };
    await expect(recognizeWithTimeout(service, request, 5)).rejects.toMatchObject({ code: 'timeout' });
    expect(observedSignal?.aborted).toBe(true);

    const controller = new AbortController();
    const hanging = recognizeWithTimeout(service, { ...request, signal: controller.signal }, 1000);
    controller.abort();
    await expect(hanging).rejects.toMatchObject({ code: 'cancelled' });
  });

  it('aborts before calling the service when already cancelled', async () => {
    const recognize = jest.fn<AIRecognitionService['recognize']>();
    const service: AIRecognitionService = { mode: 'mock', recognize };
    const controller = new AbortController();
    controller.abort();
    await expect(recognizeWithTimeout(service, { ...request, signal: controller.signal }))
      .rejects.toMatchObject({ code: 'cancelled' });
    expect(recognize).not.toHaveBeenCalled();
  });
});
