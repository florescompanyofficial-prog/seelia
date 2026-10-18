import { describe, expect, it, jest } from '@jest/globals';

import type { LearningCardDatabase, SqlValue } from '@/database/databaseTypes';
import {
  addCardToCollection,
  createCollection,
  deleteCollection,
  getCollectionCards,
  getCollections,
  removeCardFromCollection,
  renameCollection,
} from '@/database/collectionRepository';

jest.mock('expo-crypto', () => ({ randomUUID: () => 'test-collection-id' }));

function createDatabase(changes = 1) {
  const calls: Array<{ sql: string; params: SqlValue[] }> = [];
  let transactionCount = 0;
  const database: LearningCardDatabase = {
    async runAsync(sql, ...params) {
      calls.push({ sql, params });
      return { changes };
    },
    async getAllAsync<T>(sql: string, ...params: SqlValue[]) {
      calls.push({ sql, params });
      return [] as T[];
    },
    async getFirstAsync<T>(sql: string, ...params: SqlValue[]) {
      calls.push({ sql, params });
      return null as T | null;
    },
    async withTransactionAsync(task) {
      transactionCount += 1;
      await task();
    },
  };
  return { database, calls, transactionCount: () => transactionCount };
}

describe('learning collection repository', () => {
  it('validates and creates collection names with parameterized values', async () => {
    const { database, calls } = createDatabase();
    await expect(createCollection(database, '  Breakfast  ')).resolves.toBe('test-collection-id');

    expect(calls[0]?.sql).toContain('INSERT INTO learning_collections');
    expect(calls[0]?.params).toEqual(['test-collection-id', 'Breakfast', expect.any(String), expect.any(String)]);
    await expect(createCollection(database, '  ')).rejects.toThrow('Collection name cannot be empty.');
    await expect(createCollection(database, 'x'.repeat(61))).rejects.toThrow('60 characters or fewer.');
    expect(calls).toHaveLength(1);
  });

  it('renames and deletes only the selected collection', async () => {
    const { database, calls } = createDatabase();
    await renameCollection(database, 'collection-id', 'Morning');
    await deleteCollection(database, 'collection-id');

    expect(calls[0]?.params).toEqual(['Morning', expect.any(String), 'collection-id']);
    expect(calls[1]).toEqual({
      sql: 'DELETE FROM learning_collections WHERE id = ?',
      params: ['collection-id'],
    });
    await expect(renameCollection(database, '', 'Morning')).rejects.toThrow('Collection ID is invalid.');
  });

  it('keeps collection membership writes transactional and ignores duplicate membership', async () => {
    const { database, calls, transactionCount } = createDatabase(0);
    await expect(addCardToCollection(database, 'collection-id', 'card-id')).resolves.toBe(false);
    expect(transactionCount()).toBe(1);
    expect(calls[0]?.sql).toContain('INSERT OR IGNORE INTO collection_cards');
    expect(calls[0]?.params).toEqual(['collection-id', 'card-id', expect.any(String)]);
    expect(calls).toHaveLength(1);
  });

  it('updates collection freshness after adding or removing a membership', async () => {
    const { database, calls } = createDatabase(1);
    await expect(addCardToCollection(database, 'collection-id', 'card-id')).resolves.toBe(true);
    await expect(removeCardFromCollection(database, 'collection-id', 'card-id')).resolves.toBe(true);

    expect(calls).toHaveLength(4);
    expect(calls[1]?.sql).toContain('UPDATE learning_collections SET updated_at');
    expect(calls[2]?.sql).toContain('DELETE FROM collection_cards');
    expect(calls[3]?.sql).toContain('UPDATE learning_collections SET updated_at');
  });

  it('lists collections with local card/session aggregates and fetches cards with bound IDs', async () => {
    const { database, calls } = createDatabase();
    await getCollections(database);
    await getCollectionCards(database, 'collection-id');

    expect(calls[0]?.sql).toContain('COUNT(DISTINCT cc.card_id) AS card_count');
    expect(calls[0]?.sql).toContain('session.collection_id = c.id');
    expect(calls[1]?.sql).toContain('FROM collection_cards membership');
    expect(calls[1]?.params).toEqual(['collection-id']);
    expect(() => getCollectionCards(database, '')).toThrow('Collection ID is invalid.');
  });
});
