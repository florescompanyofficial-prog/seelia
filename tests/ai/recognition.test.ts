import { describe, expect, it } from '@jest/globals';

import {
  acceptReviewedSuggestion,
  requireCaregiverConsent,
  type RecognitionRequest,
} from '@/ai/recognition';
import { createMockAIRecognitionService } from '@/tests/fixtures/mockAIRecognitionService';

const request: RecognitionRequest = {
  imageUri: 'file:///private/photo.jpg',
  caregiverConfirmedUpload: true,
};

describe('AI recognition boundaries', () => {
  it('requires caregiver confirmation before an image can be recognized', () => {
    expect(() => requireCaregiverConsent({ ...request, caregiverConfirmedUpload: false }))
      .toThrow('Caregiver confirmation is required');
  });

  it('requires caregiver review before accepting a suggested label', () => {
    expect(() => acceptReviewedSuggestion({ label: 'cup' }, 'cup', false))
      .toThrow('must review and approve');

    expect(acceptReviewedSuggestion({ label: 'drinking vessel' }, ' cup ', true)).toEqual({
      label: 'cup',
      caregiverReviewed: true,
    });
  });

  it('returns a deterministic mock response only when explicitly confirmed', async () => {
    const mock = createMockAIRecognitionService();

    await expect(mock.recognize(request)).resolves.toEqual({
      suggestion: { label: 'cup', category: 'Kitchen', description: 'A cup for drinking.' },
    });
    await expect(mock.recognize({ ...request, caregiverConfirmedUpload: false }))
      .rejects.toThrow('Caregiver confirmation is required');
  });
});
