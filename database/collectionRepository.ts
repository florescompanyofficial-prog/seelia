import * as Crypto from 'expo-crypto';

import type { LearningCardDatabase } from '@/database/databaseTypes';
import type { LearningCard } from '@/types/learningCard';
import type { LearningCollection } from '@/types/collection';

const MAX_COLLECTION_NAME_LENGTH = 60;

function validateCollectionName(name: string): string {
  if (typeof name !== 'string') throw new Error('Collection name is required.');
  const normalized = name.trim();
  if (!normalized) throw new Error('Collection name cannot be empty.');
  if (normalized.length > MAX_COLLECTION_NAME_LENGTH) {
    throw new Error(`Collection name must be ${MAX_COLLECTION_NAME_LENGTH} characters or fewer.`);
  }
  return normalized;
}

function validateId(id: string, kind: string): string {
  if (typeof id !== 'string' || !id.trim() || id.length > 80) {
    throw new Error(`${kind} ID is invalid.`);
  }
  return id.trim();
}

export async function createCollection(database: LearningCardDatabase, name: string): Promise<string> {
  const normalized = validateCollectionName(name);
  const id = Crypto.randomUUID();
  const now = new Date().toISOString();
  await database.runAsync(
    'INSERT INTO learning_collections (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)',
    id,
    normalized,
    now,
    now,
  );
  return id;
}

export async function renameCollection(database: LearningCardDatabase, id: string, name: string): Promise<boolean> {
  const collectionId = validateId(id, 'Collection');
  const normalized = validateCollectionName(name);
  const result = await database.runAsync(
    'UPDATE learning_collections SET name = ?, updated_at = ? WHERE id = ?',
    normalized,
    new Date().toISOString(),
    collectionId,
  );
  return result.changes > 0;
}

export async function deleteCollection(database: LearningCardDatabase, id: string): Promise<boolean> {
  const collectionId = validateId(id, 'Collection');
  const result = await database.runAsync('DELETE FROM learning_collections WHERE id = ?', collectionId);
  return result.changes > 0;
}

export function getCollections(database: LearningCardDatabase): Promise<LearningCollection[]> {
  return database.getAllAsync<LearningCollection>(
    `SELECT c.id, c.name, c.created_at, c.updated_at,
            COUNT(DISTINCT cc.card_id) AS card_count,
            (SELECT card.image_uri
             FROM collection_cards preview_membership
             JOIN learning_cards card ON card.id = preview_membership.card_id
             WHERE preview_membership.collection_id = c.id
               AND card.image_uri IS NOT NULL
             ORDER BY preview_membership.added_at DESC, card.id
             LIMIT 1) AS preview_image_uri,
            (SELECT COUNT(*) FROM activity_sessions session
             WHERE session.collection_id = c.id) AS session_count
     FROM learning_collections c
     LEFT JOIN collection_cards cc ON cc.collection_id = c.id
     GROUP BY c.id
     ORDER BY c.updated_at DESC, c.name COLLATE NOCASE ASC`,
  );
}

export async function getCollectionById(
  database: LearningCardDatabase,
  id: string,
): Promise<LearningCollection | null> {
  const collectionId = validateId(id, 'Collection');
  return database.getFirstAsync<LearningCollection>(
    `SELECT c.id, c.name, c.created_at, c.updated_at,
            COUNT(DISTINCT cc.card_id) AS card_count,
            (SELECT card.image_uri
             FROM collection_cards preview_membership
             JOIN learning_cards card ON card.id = preview_membership.card_id
             WHERE preview_membership.collection_id = c.id
               AND card.image_uri IS NOT NULL
             ORDER BY preview_membership.added_at DESC, card.id
             LIMIT 1) AS preview_image_uri,
            (SELECT COUNT(*) FROM activity_sessions session
             WHERE session.collection_id = c.id) AS session_count
     FROM learning_collections c
     LEFT JOIN collection_cards cc ON cc.collection_id = c.id
     WHERE c.id = ?
     GROUP BY c.id`,
    collectionId,
  );
}

export function getCollectionCards(
  database: LearningCardDatabase,
  id: string,
): Promise<LearningCard[]> {
  const collectionId = validateId(id, 'Collection');
  return database.getAllAsync<LearningCard>(
    `SELECT card.id, card.label, card.category, card.description, card.learning_phrase,
            card.image_uri, card.is_favorite, card.last_practiced_at,
            card.created_at, card.updated_at
     FROM collection_cards membership
     JOIN learning_cards card ON card.id = membership.card_id
     WHERE membership.collection_id = ?
     ORDER BY membership.added_at DESC, card.label COLLATE NOCASE`,
    collectionId,
  );
}

export async function addCardToCollection(
  database: LearningCardDatabase,
  collectionId: string,
  cardId: string,
): Promise<boolean> {
  const validCollectionId = validateId(collectionId, 'Collection');
  const validCardId = validateId(cardId, 'Card');
  let added = false;
  await database.withTransactionAsync(async () => {
    const result = await database.runAsync(
      `INSERT OR IGNORE INTO collection_cards (collection_id, card_id, added_at)
       VALUES (?, ?, ?)`,
      validCollectionId,
      validCardId,
      new Date().toISOString(),
    );
    added = result.changes > 0;
    if (added) {
      await database.runAsync(
        'UPDATE learning_collections SET updated_at = ? WHERE id = ?',
        new Date().toISOString(),
        validCollectionId,
      );
    }
  });
  return added;
}

export async function removeCardFromCollection(
  database: LearningCardDatabase,
  collectionId: string,
  cardId: string,
): Promise<boolean> {
  const validCollectionId = validateId(collectionId, 'Collection');
  const validCardId = validateId(cardId, 'Card');
  const result = await database.runAsync(
    'DELETE FROM collection_cards WHERE collection_id = ? AND card_id = ?',
    validCollectionId,
    validCardId,
  );
  if (result.changes > 0) {
    await database.runAsync(
      'UPDATE learning_collections SET updated_at = ? WHERE id = ?',
      new Date().toISOString(),
      validCollectionId,
    );
  }
  return result.changes > 0;
}
