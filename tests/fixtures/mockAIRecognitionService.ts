import { mockRecognitionService } from '@/ai/mockRecognitionService';
import type { AIRecognitionService } from '@/ai/recognition';

export function createMockAIRecognitionService(): AIRecognitionService {
  return mockRecognitionService;
}
