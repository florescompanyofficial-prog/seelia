export type RecognitionMode = 'mock' | 'live';

export interface RecognitionRequest {
  imageUri: string;
  signal?: AbortSignal;
}

export interface RecognitionSuggestion {
  label: string;
  category?: string;
  description?: string;
  confidence?: number;
}

export interface RecognitionResponse {
  suggestion: RecognitionSuggestion;
  mode: RecognitionMode;
}

export type RecognitionState =
  | { status: 'idle' }
  | { status: 'processing' }
  | { status: 'success'; response: RecognitionResponse }
  | { status: 'failure'; message: string };

export type RecognitionErrorCode =
  | 'invalid_image'
  | 'unavailable'
  | 'timeout'
  | 'cancelled'
  | 'invalid_response'
  | 'failed';

export class RecognitionError extends Error {
  constructor(readonly code: RecognitionErrorCode, message: string) {
    super(message);
    this.name = 'RecognitionError';
  }
}

export interface AIRecognitionService {
  readonly mode: RecognitionMode;
  recognize(request: RecognitionRequest): Promise<RecognitionResponse>;
}

export interface CaregiverReviewedSuggestion extends RecognitionSuggestion {
  caregiverReviewed: true;
}

export function validateRecognitionImageUri(imageUri: string): void {
  if (!imageUri.trim() || !/^(file|content):\/\//i.test(imageUri)) {
    throw new RecognitionError('invalid_image', 'Choose an image saved on this device before requesting a suggestion.');
  }
}

export function validateRecognitionResponse(value: unknown, expectedMode?: RecognitionMode): RecognitionResponse {
  if (!value || typeof value !== 'object') {
    throw new RecognitionError('invalid_response', 'The recognition service returned an invalid result.');
  }
  const response = value as Record<string, unknown>;
  const suggestion = response.suggestion;
  if (
    (response.mode !== 'mock' && response.mode !== 'live')
    || (expectedMode && response.mode !== expectedMode)
    || !suggestion
    || typeof suggestion !== 'object'
  ) {
    throw new RecognitionError('invalid_response', 'The recognition service returned an invalid result.');
  }

  const fields = suggestion as Record<string, unknown>;
  const label = typeof fields.label === 'string' ? fields.label.trim() : '';
  if (label.length === 0 || label.length > 80) {
    throw new RecognitionError('invalid_response', 'The recognition result did not contain a usable object name.');
  }
  if (
    fields.category !== undefined
    && (typeof fields.category !== 'string' || fields.category.trim().length > 50)
  ) {
    throw new RecognitionError('invalid_response', 'The recognition service returned an invalid category.');
  }
  if (
    fields.description !== undefined
    && (typeof fields.description !== 'string' || fields.description.trim().length > 280)
  ) {
    throw new RecognitionError('invalid_response', 'The recognition service returned an invalid description.');
  }
  if (
    fields.confidence !== undefined
    && (typeof fields.confidence !== 'number'
      || !Number.isFinite(fields.confidence)
      || fields.confidence < 0
      || fields.confidence > 1)
  ) {
    throw new RecognitionError('invalid_response', 'The recognition service returned an invalid uncertainty indicator.');
  }
  return {
    mode: response.mode,
    suggestion: {
      label,
      ...(typeof fields.category === 'string' && fields.category.trim()
        ? { category: fields.category.trim() }
        : {}),
      ...(typeof fields.description === 'string' && fields.description.trim()
        ? { description: fields.description.trim() }
        : {}),
      ...(typeof fields.confidence === 'number' ? { confidence: fields.confidence } : {}),
    },
  };
}

export function acceptReviewedSuggestion(
  reviewedFields: RecognitionSuggestion,
  caregiverApproved: boolean,
): CaregiverReviewedSuggestion {
  if (!caregiverApproved) {
    throw new Error('A caregiver must review and approve a suggestion before it is accepted.');
  }
  const label = reviewedFields.label.trim();
  const category = reviewedFields.category?.trim() ?? '';
  const description = reviewedFields.description?.trim() ?? '';
  if (!label) throw new Error('A reviewed label cannot be empty.');
  if (label.length > 80) throw new Error('A reviewed label must be 80 characters or fewer.');
  if (category.length > 50) throw new Error('A reviewed category must be 50 characters or fewer.');
  if (description.length > 280) throw new Error('A reviewed description must be 280 characters or fewer.');
  return {
    label,
    ...(category ? { category } : {}),
    ...(description ? { description } : {}),
    caregiverReviewed: true,
  };
}

export function requireLiveRecognitionConsent(consentGivenForThisRequest: boolean): void {
  if (!consentGivenForThisRequest) {
    throw new RecognitionError('unavailable', 'Caregiver permission is required before any image could be shared.');
  }
  throw new RecognitionError(
    'unavailable',
    'Live recognition is unavailable until Seelia has a secured and tested backend.',
  );
}

export async function recognizeWithTimeout(
  service: AIRecognitionService,
  request: RecognitionRequest,
  timeoutMs = 10_000,
): Promise<RecognitionResponse> {
  validateRecognitionImageUri(request.imageUri);
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1) {
    throw new Error('Recognition timeout must be a positive integer.');
  }
  if (request.signal?.aborted) throw new RecognitionError('cancelled', 'The request was cancelled.');

  let timeout: ReturnType<typeof setTimeout> | undefined;
  const controller = new AbortController();
  let removeAbortListener: (() => void) | undefined;
  const abortPromise = new Promise<never>((_, reject) => {
    const signal = request.signal;
    if (!signal) return;
    const onAbort = () => {
      controller.abort();
      reject(new RecognitionError('cancelled', 'The request was cancelled.'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
    removeAbortListener = () => signal.removeEventListener('abort', onAbort);
  });
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeout = setTimeout(() => {
      reject(new RecognitionError('timeout', 'The suggestion took too long. Please try again.'));
      controller.abort();
    }, timeoutMs);
  });

  try {
    const response = await Promise.race([
      service.recognize({ ...request, signal: controller.signal }),
      abortPromise,
      timeoutPromise,
    ]);
    return validateRecognitionResponse(response, service.mode);
  } catch (cause) {
    if (cause instanceof RecognitionError) throw cause;
    throw new RecognitionError('failed', 'A suggestion could not be prepared. You can still create a card manually.');
  } finally {
    if (timeout) clearTimeout(timeout);
    removeAbortListener?.();
    controller.abort();
  }
}
