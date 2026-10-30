import { describe, expect, it, jest } from '@jest/globals';

import type { LearningCardDatabase, SqlValue } from '@/database/databaseTypes';
import { deleteAllLocalLearningData } from '@/database/caregiverDataRepository';
import { deleteLearningCardImage } from '@/services/learningCardImages';

jest.mock('@/services/learningCardImages', () => ({
  deleteLearningCardImage: jest.fn(),
}));

describe('caregiver data repository', () => {
  it('deletes session, collection, and card records transactionally before cleaning saved photos', async () => {
    jest.mocked(deleteLearningCardImage).mockClear();
    const calls: Array<{ sql: string; params: SqlValue[] }> = [];
    let transactionCount = 0;
    const database: LearningCardDatabase = {
      async runAsync(sql, ...params) {
        calls.push({ sql, params });
        return { changes: 1 };
      },
      async getAllAsync<T>() {
        return [{ image_uri: 'file:///learning-card-images/photo.jpg' }] as T[];
      },
      async getFirstAsync<T>() { return null as T | null; },
      async withTransactionAsync(task) {
        transactionCount += 1;
        await task();
      },
    };

    await expect(deleteAllLocalLearningData(database)).resolves.toEqual({
      deletedCards: 1,
      photoCleanupFailures: 0,
    });
    expect(transactionCount).toBe(1);
    expect(calls.map(({ sql }) => sql)).toEqual([
      'DELETE FROM activity_sessions',
      'DELETE FROM collection_cards',
      'DELETE FROM learning_collections',
      'DELETE FROM learning_cards',
    ]);
    expect(deleteLearningCardImage).toHaveBeenCalledWith('file:///learning-card-images/photo.jpg');
  });

  it('keeps saved photos when the database transaction fails', async () => {
    jest.mocked(deleteLearningCardImage).mockClear();
    const database: LearningCardDatabase = {
      async runAsync(sql) {
        if (sql === 'DELETE FROM learning_cards') throw new Error('simulated database failure');
        return { changes: 1 };
      },
      async getAllAsync<T>() {
        return [{ image_uri: 'file:///learning-card-images/photo.jpg' }] as T[];
      },
      async getFirstAsync<T>() { return null as T | null; },
      async withTransactionAsync(task) { await task(); },
    };

    await expect(deleteAllLocalLearningData(database)).rejects.toThrow('simulated database failure');
    expect(deleteLearningCardImage).not.toHaveBeenCalled();
  });
});
