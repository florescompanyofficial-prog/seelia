import {
  requireCaregiverConsent,
  type AIRecognitionService,
  type RecognitionRequest,
  type RecognitionResponse,
} from '@/ai/recognition';

export function createMockAIRecognitionService(
  response: RecognitionResponse = {
    suggestion: { label: 'cup', category: 'Kitchen', description: 'A cup for drinking.' },
  },
): AIRecognitionService {
  return {
    async recognize(request: RecognitionRequest): Promise<RecognitionResponse> {
      requireCaregiverConsent(request);
      return response;
    },
  };
}
