import { describe, expect, it, jest } from '@jest/globals';

import type { LearningCardDatabase, SqlValue } from '@/database/databaseTypes';
import {
  countLearningCards,
  countLearningCategories,
  createLearningCard,
  deleteLearningCard,
  getLearningCardById,
  getLearningCards,
  getRecentLearningCards,
  markLearningCardPracticed,
  setLearningCardFavorite,
  updateLearningCard,
} from '@/database/learningCardRepository';
import type { LearningCard } from '@/types/learningCard';

jest.mock('expo-crypto', () => ({ randomUUID: () => 'test-card-id' }));

const card: LearningCard = {
  id: 'test-card-id',
  label: 'Cup',
  category: 'Kitchen',
  description: null,
  learning_phrase: null,
  image_uri: null,
  is_favorite: 0,
  last_practiced_at: null,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

function createDatabase() {
  const calls = {
    run: [] as Array<{ sql: string; params: SqlValue[] }>,
    all: [] as Array<{ sql: string; params: SqlValue[] }>,
    first: [] as Array<{ sql: string; params: SqlValue[] }>,
  };
  const database: LearningCardDatabase = {
    async runAsync(sql, ...params) {
      calls.run.push({ sql, params });
      return { changes: 1 };
    },
    async getAllAsync<T>(sql: string, ...params: SqlValue[]) {
      calls.all.push({ sql, params });
      return [card as T];
    },
    async getFirstAsync<T>(sql: string, ...params: SqlValue[]) {
      calls.first.push({ sql, params });
      return { count: 1 } as T;
    },
    async withTransactionAsync(task) {
      await task();
    },
  };
  return { database, calls };
}

describe('learning card repository', () => {
  it('creates a normalized card using bound values', async () => {
    const { database, calls } = createDatabase();
    const result = await createLearningCard(database, { label: ' Cup ', category: ' Kitchen ' });

    expect(result).toMatchObject({ id: 'test-card-id', label: 'Cup', category: 'Kitchen' });
    expect(calls.run[0]?.sql).toContain('VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    expect(calls.run[0]?.params).toEqual([
      'test-card-id',
      'Cup',
      'Kitchen',
      null,
      null,
      null,
      expect.any(String),
      expect.any(String),
    ]);
  });

  it('rejects blank labels and oversized fields before writing', async () => {
    const { database, calls } = createDatabase();

    await expect(createLearningCard(database, { label: '  ' })).rejects.toThrow('Label cannot be empty.');
    await expect(createLearningCard(database, { label: 'a'.repeat(81) })).rejects.toThrow('Label must be 80 characters or fewer.');
    await expect(createLearningCard(database, { label: 'Cup', learning_phrase: 'x'.repeat(161) }))
      .rejects.toThrow('Learning phrase must be 160 characters or fewer.');
    expect(calls.run).toHaveLength(0);
  });

  it('reads all cards and a single card with parameterized identifiers', async () => {
    const { database, calls } = createDatabase();

    await expect(getLearningCards(database)).resolves.toEqual([card]);
    await getLearningCardById(database, 'test-card-id');

    expect(calls.first[0]?.sql).toContain('WHERE id = ?');
    expect(calls.first[0]?.params).toEqual(['test-card-id']);
  });

  it('updates and deletes cards using bound IDs', async () => {
    const { database, calls } = createDatabase();
    const updated = await updateLearningCard(database, 'test-card-id', {
      label: 'Cup',
      category: 'Kitchen',
      description: 'A drinking cup.',
      learning_phrase: null,
      image_uri: null,
    });
    const deleted = await deleteLearningCard(database, 'test-card-id');

    expect(updated).toBe(true);
    expect(deleted).toBe(true);
    expect(calls.run[0]?.sql).toContain('WHERE id = ?');
    expect(calls.run[0]?.params).toEqual([
      'Cup',
      'Kitchen',
      'A drinking cup.',
      null,
      null,
      expect.any(String),
      'test-card-id',
    ]);
    expect(calls.run[1]).toEqual({
      sql: 'DELETE FROM learning_cards WHERE id = ?',
      params: ['test-card-id'],
    });
  });

  it('stores favorites and practice timestamps using bound card IDs', async () => {
    const { database, calls } = createDatabase();
    await expect(setLearningCardFavorite(database, 'test-card-id', true)).resolves.toBe(true);
    await expect(markLearningCardPracticed(database, 'test-card-id')).resolves.toBe(true);

    expect(calls.run[0]?.sql).toContain('SET is_favorite = ?, updated_at = ? WHERE id = ?');
    expect(calls.run[0]?.params).toEqual([1, expect.any(String), 'test-card-id']);
    expect(calls.run[1]?.sql).toContain('SET last_practiced_at = ? WHERE id = ?');
    expect(calls.run[1]?.params).toEqual([expect.any(String), 'test-card-id']);
    await expect(setLearningCardFavorite(database, '', true)).rejects.toThrow('Card ID cannot be empty.');
  });

  it('counts cards and distinct categories from the database', async () => {
    const { database, calls } = createDatabase();
    await countLearningCards(database);
    await countLearningCategories(database);

    expect(calls.first[0]?.sql).toContain('COUNT(*)');
    expect(calls.first[1]?.sql).toContain('COUNT(DISTINCT category)');
  });

  it('fetches a bounded number of recent cards', async () => {
    const { database, calls } = createDatabase();
    await getRecentLearningCards(database, 3);

    expect(calls.all[0]?.sql).toContain('LIMIT ?');
    expect(calls.all[0]?.params).toEqual([3]);
    await expect(getRecentLearningCards(database, 0)).rejects.toThrow('limit must be an integer');
    await expect(getRecentLearningCards(database, 101)).rejects.toThrow('limit must be an integer');
  });
});
