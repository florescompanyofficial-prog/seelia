import type { MigrationDatabase } from '@/database/databaseTypes';

interface Migration {
  version: number;
  sql: string;
}

export const migrations: readonly Migration[] = [
  {
    version: 1,
    sql: `
      CREATE TABLE IF NOT EXISTS learning_cards (
        id TEXT PRIMARY KEY NOT NULL,
        label TEXT NOT NULL CHECK (length(trim(label)) > 0),
        category TEXT NOT NULL DEFAULT 'Uncategorized',
        description TEXT,
        image_uri TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS learning_cards_created_at_idx ON learning_cards (created_at DESC);
      CREATE INDEX IF NOT EXISTS learning_cards_category_idx ON learning_cards (category);
    `,
  },
  {
    version: 2,
    sql: `
      CREATE TABLE IF NOT EXISTS caregiver_preferences (
        id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
        speech_language TEXT NOT NULL DEFAULT 'en-US',
        speech_rate REAL NOT NULL DEFAULT 0.9 CHECK (speech_rate BETWEEN 0.7 AND 1.2),
        auto_play_audio INTEGER NOT NULL DEFAULT 0 CHECK (auto_play_audio IN (0, 1)),
        auto_replay_prompts INTEGER NOT NULL DEFAULT 1 CHECK (auto_replay_prompts IN (0, 1)),
        reduced_motion INTEGER NOT NULL DEFAULT 0 CHECK (reduced_motion IN (0, 1)),
        show_card_text INTEGER NOT NULL DEFAULT 1 CHECK (show_card_text IN (0, 1)),
        choice_count INTEGER NOT NULL DEFAULT 3 CHECK (choice_count BETWEEN 2 AND 4)
      );
      INSERT OR IGNORE INTO caregiver_preferences (id) VALUES (1);

      CREATE TABLE IF NOT EXISTS activity_sessions (
        id TEXT PRIMARY KEY NOT NULL,
        activity_type TEXT NOT NULL CHECK (activity_type IN ('card_explorer', 'listen_find')),
        started_at TEXT NOT NULL,
        ended_at TEXT,
        prompts_completed INTEGER NOT NULL DEFAULT 0 CHECK (prompts_completed >= 0),
        correct_answers INTEGER CHECK (correct_answers IS NULL OR correct_answers >= 0),
        completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1))
      );
      CREATE INDEX IF NOT EXISTS activity_sessions_started_at_idx
        ON activity_sessions (started_at DESC);
    `,
  },
  {
    version: 3,
    sql: `
      ALTER TABLE learning_cards ADD COLUMN learning_phrase TEXT;
    `,
  },
  {
    version: 4,
    sql: `
      ALTER TABLE caregiver_preferences ADD COLUMN onboarding_completed INTEGER NOT NULL DEFAULT 0
        CHECK (onboarding_completed IN (0, 1));
      ALTER TABLE caregiver_preferences ADD COLUMN simplified_learning_mode INTEGER NOT NULL DEFAULT 0
        CHECK (simplified_learning_mode IN (0, 1));
      ALTER TABLE caregiver_preferences ADD COLUMN large_learning_text INTEGER NOT NULL DEFAULT 0
        CHECK (large_learning_text IN (0, 1));
      ALTER TABLE caregiver_preferences ADD COLUMN play_learning_phrase INTEGER NOT NULL DEFAULT 0
        CHECK (play_learning_phrase IN (0, 1));
    `,
  },
  {
    version: 5,
    sql: `
      CREATE TABLE IF NOT EXISTS learning_collections (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 60),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS learning_collections_updated_at_idx
        ON learning_collections (updated_at DESC, name COLLATE NOCASE);

      CREATE TABLE IF NOT EXISTS collection_cards (
        collection_id TEXT NOT NULL REFERENCES learning_collections(id) ON DELETE CASCADE,
        card_id TEXT NOT NULL REFERENCES learning_cards(id) ON DELETE CASCADE,
        added_at TEXT NOT NULL,
        PRIMARY KEY (collection_id, card_id)
      );
      CREATE INDEX IF NOT EXISTS collection_cards_card_id_idx ON collection_cards (card_id);

      ALTER TABLE activity_sessions ADD COLUMN collection_id TEXT;
      CREATE INDEX IF NOT EXISTS activity_sessions_collection_id_idx
        ON activity_sessions (collection_id, started_at DESC);
    `,
  },
  {
    version: 6,
    sql: `
      ALTER TABLE learning_cards ADD COLUMN is_favorite INTEGER NOT NULL DEFAULT 0
        CHECK (is_favorite IN (0, 1));
      ALTER TABLE learning_cards ADD COLUMN last_practiced_at TEXT;
      CREATE INDEX IF NOT EXISTS learning_cards_last_practiced_idx
        ON learning_cards (last_practiced_at DESC);
      CREATE INDEX IF NOT EXISTS learning_cards_favorites_idx
        ON learning_cards (is_favorite, created_at DESC);
    `,
  },
];

export const currentSchemaVersion = migrations[migrations.length - 1]?.version ?? 0;

export async function migrateDatabase(database: MigrationDatabase): Promise<void> {
  const row = await database.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;

  if (!Number.isSafeInteger(version) || version < 0) {
    throw new Error('The local database has an invalid schema version.');
  }
  if (version > currentSchemaVersion) {
    throw new Error('This app version cannot open a newer Seelia database.');
  }

  for (const migration of migrations) {
    if (migration.version <= version) continue;
    if (migration.version !== version + 1) {
      throw new Error(`Missing database migration after version ${version}.`);
    }

    await database.withTransactionAsync(async () => {
      await database.execAsync(migration.sql);
      await database.execAsync(`PRAGMA user_version = ${migration.version};`);
    });
    version = migration.version;
  }
}
