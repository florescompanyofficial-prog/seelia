import type { LearningCardDatabase } from '@/database/databaseTypes';
import { deleteLearningCardImage } from '@/services/learningCardImages';

export async function deleteAllLocalLearningData(
  database: LearningCardDatabase,
): Promise<{ deletedCards: number; photoCleanupFailures: number }> {
  const cards = await database.getAllAsync<{ image_uri: string | null }>(
    'SELECT image_uri FROM learning_cards',
  );
  await database.withTransactionAsync(async () => {
    await database.runAsync('DELETE FROM activity_sessions');
    await database.runAsync('DELETE FROM collection_cards');
    await database.runAsync('DELETE FROM learning_collections');
    await database.runAsync('DELETE FROM learning_cards');
  });

  let photoCleanupFailures = 0;
  for (const card of cards) {
    try {
      deleteLearningCardImage(card.image_uri);
    } catch {
      photoCleanupFailures += 1;
      console.error('Could not remove a saved learning photo after deleting local learning data.');
    }
  }
  return { deletedCards: cards.length, photoCleanupFailures };
}
