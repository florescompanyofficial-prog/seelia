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
