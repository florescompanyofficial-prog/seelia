export interface RecognitionRequest {
  imageUri: string;
  caregiverConfirmedUpload: boolean;
  languageTag?: string;
}

export interface RecognitionSuggestion {
  label: string;
  category?: string;
  description?: string;
}

export interface RecognitionResponse {
  suggestion: RecognitionSuggestion;
}

export type RecognitionState =
  | { status: 'idle' }
  | { status: 'processing' }
  | { status: 'success'; response: RecognitionResponse }
  | { status: 'failure'; message: string };

export interface AIRecognitionService {
  recognize(request: RecognitionRequest): Promise<RecognitionResponse>;
}

export interface CaregiverReviewedSuggestion extends RecognitionSuggestion {
  caregiverReviewed: true;
}

export function requireCaregiverConsent(request: RecognitionRequest): void {
  if (!request.caregiverConfirmedUpload) {
    throw new Error('Caregiver confirmation is required before an image can be sent for recognition.');
  }
  if (!request.imageUri.trim()) {
    throw new Error('An image must be selected before recognition.');
  }
}

export function acceptReviewedSuggestion(
  suggestion: RecognitionSuggestion,
  caregiverReviewedLabel: string,
  caregiverApproved: boolean,
): CaregiverReviewedSuggestion {
  if (!caregiverApproved) {
    throw new Error('A caregiver must review and approve an AI suggestion before it is accepted.');
  }
  const label = caregiverReviewedLabel.trim();
  if (!label) throw new Error('A reviewed label cannot be empty.');
  return { ...suggestion, label, caregiverReviewed: true };
}
