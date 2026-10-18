import { describe, expect, it, jest } from '@jest/globals';

import { createLearningCardFromApproval, runApprovalOnce } from '@/ai/learningCardApproval';
import { acceptReviewedSuggestion } from '@/ai/recognition';
import type { LearningCardDatabase, SqlValue } from '@/database/databaseTypes';

jest.mock('expo-crypto', () => ({ randomUUID: () => 'approved-card-id' }));
jest.mock('@/services/learningCardImages', () => ({
  isLocalLearningCardImageAvailable: (uri: string) => uri.includes('/documents/'),
}));

describe('approved suggestion card creation', () => {
  it('prevents concurrent duplicate submissions and releases the lock afterward', async () => {
    const lock = { current: false };
    let releaseFirst: (() => void) | undefined;
    const submit = jest.fn(() => new Promise<string>((resolve) => {
      releaseFirst = () => resolve('saved');
    }));
    const first = runApprovalOnce(lock, submit);
    await expect(runApprovalOnce(lock, submit)).resolves.toBeUndefined();
    expect(submit).toHaveBeenCalledTimes(1);
    releaseFirst?.();
    await expect(first).resolves.toBe('saved');
    expect(lock.current).toBe(false);
    await expect(runApprovalOnce(lock, async () => 'retry')).resolves.toBe('retry');
  });

  it('uses the existing parameterized repository for approved fields and photo', async () => {
    const calls: Array<{ sql: string; params: SqlValue[] }> = [];
    const database: LearningCardDatabase = {
      async runAsync(sql, ...params) {
        calls.push({ sql, params });
        return { changes: 1 };
      },
      async getAllAsync<T>() { return [] as T[]; },
      async getFirstAsync<T>() { return null as T | null; },
      async withTransactionAsync(task) { await task(); },
    };
    const approved = acceptReviewedSuggestion({
      label: 'Cup',
      category: 'Kitchen',
      description: '',
    }, true);
    const card = await createLearningCardFromApproval(database, approved, {
      category: approved.category ?? '',
      description: null,
      learningPhrase: 'This is a cup.',
      imageUri: 'file:///documents/learning-card-images/cup.jpg',
    });

    expect(card).toMatchObject({
      id: 'approved-card-id',
      label: 'Cup',
      category: 'Kitchen',
      learning_phrase: 'This is a cup.',
      image_uri: 'file:///documents/learning-card-images/cup.jpg',
    });
    expect(calls[0]?.sql).toContain('INSERT INTO learning_cards');
    expect(calls[0]?.params).toContain('Cup');
    expect(calls[0]?.params).toContain('This is a cup.');
    expect(calls[0]?.params).toContain('file:///documents/learning-card-images/cup.jpg');
  });

  it('rejects forged unreviewed suggestions, invalid photos, and oversized phrases before writing', async () => {
    const runAsync = jest.fn<LearningCardDatabase['runAsync']>();
    const database: LearningCardDatabase = {
      runAsync,
      async getAllAsync<T>() { return [] as T[]; },
      async getFirstAsync<T>() { return null as T | null; },
      async withTransactionAsync(task) { await task(); },
    };
    const approved = acceptReviewedSuggestion({ label: 'Cup' }, true);

    await expect(createLearningCardFromApproval(database, {
      ...approved,
      caregiverReviewed: false,
    }, {
      category: '',
      description: null,
      learningPhrase: null,
      imageUri: 'file:///tmp/cup.jpg',
    })).rejects.toThrow('approval is required');
    await expect(createLearningCardFromApproval(database, approved, {
      category: '',
      description: null,
      learningPhrase: null,
      imageUri: 'file:///tmp/cup.jpg',
    })).rejects.toThrow('photo saved on this device');
    await expect(createLearningCardFromApproval(database, approved, {
      category: '',
      description: null,
      learningPhrase: 'x'.repeat(161),
      imageUri: 'file:///documents/cup.jpg',
    })).rejects.toThrow('160 characters or fewer');
    expect(runAsync).not.toHaveBeenCalled();
  });

  it('surfaces database write failures', async () => {
    const database: LearningCardDatabase = {
      async runAsync() { throw new Error('disk unavailable'); },
      async getAllAsync<T>() { return [] as T[]; },
      async getFirstAsync<T>() { return null as T | null; },
      async withTransactionAsync(task) { await task(); },
    };
    const approved = acceptReviewedSuggestion({ label: 'Cup' }, true);
    await expect(createLearningCardFromApproval(database, approved, {
      category: '',
      description: null,
      learningPhrase: null,
      imageUri: 'file:///documents/cup.jpg',
    })).rejects.toThrow('disk unavailable');
  });
});
