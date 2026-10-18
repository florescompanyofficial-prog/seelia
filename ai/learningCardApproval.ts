import type { LearningCardDatabase } from '@/database/databaseTypes';
import { createLearningCard } from '@/database/learningCardRepository';
import { isLocalLearningCardImageAvailable } from '@/services/learningCardImages';
import type { LearningCard } from '@/types/learningCard';
import type { RecognitionSuggestion } from '@/ai/recognition';

export interface ApprovedLearningCardFields {
  category: string;
  description: string | null;
  learningPhrase: string | null;
  imageUri: string;
}

export async function runApprovalOnce<T>(
  lock: { current: boolean },
  submit: () => Promise<T>,
): Promise<T | undefined> {
  if (lock.current) return undefined;
  lock.current = true;
  try {
    return await submit();
  } finally {
    lock.current = false;
  }
}

export async function createLearningCardFromApproval(
  database: LearningCardDatabase,
  suggestion: RecognitionSuggestion & { caregiverReviewed?: boolean },
  fields: ApprovedLearningCardFields,
): Promise<LearningCard> {
  if (suggestion.caregiverReviewed !== true) {
    throw new Error('Caregiver approval is required before a learning card can be saved.');
  }
  const phrase = fields.learningPhrase?.trim() ?? '';
  if (phrase.length > 160) throw new Error('Learning phrase must be 160 characters or fewer.');
  const photoUri = fields.imageUri.trim();
  if (!isLocalLearningCardImageAvailable(photoUri)) {
    throw new Error('A photo saved on this device is required to create this learning card.');
  }

  return createLearningCard(database, {
    label: suggestion.label,
    category: fields.category,
    description: fields.description,
    learning_phrase: phrase || null,
    image_uri: photoUri,
  });
}
