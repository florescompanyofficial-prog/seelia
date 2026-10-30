import * as Crypto from 'expo-crypto';

import type { LearningCardDatabase } from '@/database/databaseTypes';
import type { CreateLearningCardInput, LearningCard, UpdateLearningCardInput } from '@/types/learningCard';

const MAX_LABEL_LENGTH = 80;
const MAX_CATEGORY_LENGTH = 50;
const MAX_DESCRIPTION_LENGTH = 280;
const MAX_LEARNING_PHRASE_LENGTH = 160;
const MAX_IMAGE_URI_LENGTH = 2048;

function validateText(value: string, name: string, maxLength: number): string {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`${name} cannot be empty.`);
  if (trimmed.length > maxLength) throw new Error(`${name} must be ${maxLength} characters or fewer.`);
  return trimmed;
}

function validateOptionalText(value: string | null | undefined, name: string, maxLength: number): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  if (trimmed.length > maxLength) throw new Error(`${name} must be ${maxLength} characters or fewer.`);
  return trimmed || null;
}

function normalizeCreateInput(input: CreateLearningCardInput): UpdateLearningCardInput {
  return {
    label: validateText(input.label, 'Label', MAX_LABEL_LENGTH),
    category: input.category?.trim()
      ? validateText(input.category, 'Category', MAX_CATEGORY_LENGTH)
      : 'Uncategorized',
    description: validateOptionalText(input.description, 'Description', MAX_DESCRIPTION_LENGTH),
    learning_phrase: validateOptionalText(input.learning_phrase, 'Learning phrase', MAX_LEARNING_PHRASE_LENGTH),
    image_uri: validateOptionalText(input.image_uri, 'Image URI', MAX_IMAGE_URI_LENGTH),
  };
}

function readCount(row: { count: number } | null, name: string): number {
  if (!row || !Number.isSafeInteger(row.count) || row.count < 0) {
    throw new Error(`Could not read the ${name} count from the local database.`);
  }
  return row.count;
}

export async function createLearningCard(
  database: LearningCardDatabase,
  input: CreateLearningCardInput,
): Promise<LearningCard> {
  const normalized = normalizeCreateInput(input);
  const now = new Date().toISOString();
  const card: LearningCard = {
    id: Crypto.randomUUID(),
    ...normalized,
    is_favorite: 0,
    last_practiced_at: null,
    created_at: now,
    updated_at: now,
  };

  await database.runAsync(
    `INSERT INTO learning_cards (id, label, category, description, learning_phrase, image_uri, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    card.id,
    card.label,
    card.category,
    card.description,
    card.learning_phrase,
    card.image_uri,
    card.created_at,
    card.updated_at,
  );
  return card;
}

export function getLearningCards(database: LearningCardDatabase): Promise<LearningCard[]> {
  return database.getAllAsync<LearningCard>(
    `SELECT id, label, category, description, learning_phrase, image_uri,
            is_favorite, last_practiced_at, created_at, updated_at
     FROM learning_cards ORDER BY created_at DESC, id DESC`,
  );
}

export async function getLearningCardById(
  database: LearningCardDatabase,
  id: string,
): Promise<LearningCard | null> {
  const validatedId = validateText(id, 'Card ID', MAX_IMAGE_URI_LENGTH);
  return database.getFirstAsync<LearningCard>(
    `SELECT id, label, category, description, learning_phrase, image_uri,
            is_favorite, last_practiced_at, created_at, updated_at
     FROM learning_cards WHERE id = ?`,
    validatedId,
  );
}

export async function updateLearningCard(
  database: LearningCardDatabase,
  id: string,
  input: UpdateLearningCardInput,
): Promise<boolean> {
  const validatedId = validateText(id, 'Card ID', MAX_IMAGE_URI_LENGTH);
  const normalized = normalizeCreateInput(input);
  const result = await database.runAsync(
    `UPDATE learning_cards
     SET label = ?, category = ?, description = ?, learning_phrase = ?, image_uri = ?, updated_at = ?
     WHERE id = ?`,
    normalized.label,
    normalized.category,
    normalized.description,
    normalized.learning_phrase,
    normalized.image_uri,
    new Date().toISOString(),
    validatedId,
  );
  return result.changes > 0;
}

export async function deleteLearningCard(database: LearningCardDatabase, id: string): Promise<boolean> {
  const validatedId = validateText(id, 'Card ID', MAX_IMAGE_URI_LENGTH);
  const result = await database.runAsync('DELETE FROM learning_cards WHERE id = ?', validatedId);
  return result.changes > 0;
}

export async function setLearningCardFavorite(
  database: LearningCardDatabase,
  id: string,
  favorite: boolean,
): Promise<boolean> {
  const validatedId = validateText(id, 'Card ID', MAX_IMAGE_URI_LENGTH);
  if (typeof favorite !== 'boolean') throw new Error('Favorite state is invalid.');
  const result = await database.runAsync(
    'UPDATE learning_cards SET is_favorite = ?, updated_at = ? WHERE id = ?',
    Number(favorite),
    new Date().toISOString(),
    validatedId,
  );
  return result.changes > 0;
}

export async function markLearningCardPracticed(
  database: LearningCardDatabase,
  id: string,
): Promise<boolean> {
  const validatedId = validateText(id, 'Card ID', MAX_IMAGE_URI_LENGTH);
  const result = await database.runAsync(
    'UPDATE learning_cards SET last_practiced_at = ? WHERE id = ?',
    new Date().toISOString(),
    validatedId,
  );
  return result.changes > 0;
}

export async function countLearningCards(database: LearningCardDatabase): Promise<number> {
  const row = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM learning_cards',
  );
  return readCount(row, 'learning card');
}

export async function countLearningCategories(database: LearningCardDatabase): Promise<number> {
  const row = await database.getFirstAsync<{ count: number }>(
    `SELECT COUNT(DISTINCT category) AS count
     FROM learning_cards
     WHERE category IS NOT NULL AND length(trim(category)) > 0`,
  );
  return readCount(row, 'category');
}

export async function getRecentLearningCards(
  database: LearningCardDatabase,
  limit = 4,
): Promise<LearningCard[]> {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new Error('Recent card limit must be an integer between 1 and 100.');
  }

  return database.getAllAsync<LearningCard>(
    `SELECT id, label, category, description, learning_phrase, image_uri,
            is_favorite, last_practiced_at, created_at, updated_at
     FROM learning_cards ORDER BY created_at DESC, id DESC LIMIT ?`,
    limit,
  );
}
