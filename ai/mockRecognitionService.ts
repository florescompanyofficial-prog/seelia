import {
  RecognitionError,
  validateRecognitionImageUri,
  type AIRecognitionService,
  type RecognitionRequest,
  type RecognitionResponse,
} from '@/ai/recognition';

export const mockRecognitionExample: RecognitionResponse = {
  mode: 'mock',
  suggestion: { label: 'Example object' },
};

export const mockRecognitionService: AIRecognitionService = {
  mode: 'mock',
  async recognize(request: RecognitionRequest): Promise<RecognitionResponse> {
    validateRecognitionImageUri(request.imageUri);
    if (request.signal?.aborted) throw new RecognitionError('cancelled', 'The request was cancelled.');
    return {
      mode: 'mock',
      suggestion: { ...mockRecognitionExample.suggestion },
    };
  },
};

export const unavailableLiveRecognitionService: AIRecognitionService = {
  mode: 'live',
  async recognize(): Promise<RecognitionResponse> {
    throw new RecognitionError(
      'unavailable',
      'Live recognition is unavailable until Seelia has a secured and tested backend.',
    );
  },
};
