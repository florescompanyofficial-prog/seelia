import { describe, expect, it } from '@jest/globals';

import type { MigrationDatabase } from '@/database/databaseTypes';
import { currentSchemaVersion, migrateDatabase } from '@/database/migrations';

function createMigrationDatabase(initialVersion: number, failOnSql?: string) {
  let version = initialVersion;
  const statements: string[] = [];
  const database: MigrationDatabase = {
    async execAsync(sql) {
      statements.push(sql);
      if (failOnSql && sql.includes(failOnSql)) throw new Error('simulated migration failure');
      const versionMatch = sql.match(/PRAGMA user_version = (\d+)/);
      if (versionMatch?.[1]) version = Number(versionMatch[1]);
    },
    async getFirstAsync<T>() {
      return { user_version: version } as T;
    },
    async withTransactionAsync(task) {
      await task();
    },
  };

  return { database, statements };
}

describe('database migrations', () => {
  it('applies the schema in a transaction and records its version', async () => {
    const { database, statements } = createMigrationDatabase(0);
    await migrateDatabase(database);

    expect(statements[0]).toContain('CREATE TABLE IF NOT EXISTS learning_cards');
    expect(statements[0]).toContain('CREATE INDEX IF NOT EXISTS learning_cards_created_at_idx');
    expect(statements[2]).toContain('CREATE TABLE IF NOT EXISTS caregiver_preferences');
    expect(statements[2]).toContain('CREATE TABLE IF NOT EXISTS activity_sessions');
    expect(statements[2]).not.toContain('CREATE TABLE IF NOT EXISTS learning_cards');
    expect(statements[3]).toBe('PRAGMA user_version = 2;');
    expect(statements[4]).toContain('ALTER TABLE learning_cards ADD COLUMN learning_phrase TEXT');
    expect(statements[6]).toContain('ALTER TABLE caregiver_preferences ADD COLUMN onboarding_completed');
    expect(statements[8]).toContain('CREATE TABLE IF NOT EXISTS learning_collections');
    expect(statements[8]).toContain('CREATE TABLE IF NOT EXISTS collection_cards');
    expect(statements[8]).toContain('REFERENCES learning_collections(id) ON DELETE CASCADE');
    expect(statements[8]).toContain('REFERENCES learning_cards(id) ON DELETE CASCADE');
    expect(statements[8]).toContain('PRIMARY KEY (collection_id, card_id)');
    expect(statements[8]).toContain('ALTER TABLE activity_sessions ADD COLUMN collection_id TEXT');
    expect(statements[10]).toContain('ADD COLUMN is_favorite INTEGER NOT NULL DEFAULT 0');
    expect(statements[10]).toContain('ADD COLUMN last_practiced_at TEXT');
    expect(statements[11]).toBe(`PRAGMA user_version = ${currentSchemaVersion};`);
  });

  it('does not rerun a migration already recorded by the database', async () => {
    const { database, statements } = createMigrationDatabase(currentSchemaVersion);
    await migrateDatabase(database);

    expect(statements).toHaveLength(0);
  });

  it('upgrades v1 with additive tables and does not rewrite learning cards', async () => {
    const { database, statements } = createMigrationDatabase(1);
    await migrateDatabase(database);

    expect(statements[0]).toContain('CREATE TABLE IF NOT EXISTS caregiver_preferences');
    expect(statements[0]).toContain('CREATE TABLE IF NOT EXISTS activity_sessions');
    expect(statements[0]).not.toMatch(/DROP TABLE|CREATE TABLE IF NOT EXISTS learning_cards/i);
    expect(statements[1]).toBe('PRAGMA user_version = 2;');
    expect(statements[2]).toContain('ALTER TABLE learning_cards ADD COLUMN learning_phrase TEXT');
    expect(statements[4]).toContain('ALTER TABLE caregiver_preferences ADD COLUMN onboarding_completed');
    expect(statements[6]).toContain('CREATE TABLE IF NOT EXISTS learning_collections');
    expect(statements[8]).toContain('ADD COLUMN is_favorite INTEGER NOT NULL DEFAULT 0');
    expect(statements[9]).toBe(`PRAGMA user_version = ${currentSchemaVersion};`);
  });

  it('upgrades v2 by adding the optional learning phrase without rewriting card data', async () => {
    const { database, statements } = createMigrationDatabase(2);
    await migrateDatabase(database);

    expect(statements[0]).toContain('ALTER TABLE learning_cards ADD COLUMN learning_phrase TEXT');
    expect(statements[0]).not.toMatch(/DROP TABLE|UPDATE learning_cards/i);
    expect(statements[2]).toContain('ALTER TABLE caregiver_preferences ADD COLUMN onboarding_completed');
    expect(statements[4]).toContain('CREATE TABLE IF NOT EXISTS learning_collections');
    expect(statements[6]).toContain('ADD COLUMN is_favorite INTEGER NOT NULL DEFAULT 0');
    expect(statements[7]).toBe(`PRAGMA user_version = ${currentSchemaVersion};`);
  });

  it('rejects a database created by a newer app version', async () => {
    const { database } = createMigrationDatabase(currentSchemaVersion + 1);

    await expect(migrateDatabase(database)).rejects.toThrow('cannot open a newer Seelia database');
  });

  it('does not record a migration version when its schema statement fails', async () => {
    const { database, statements } = createMigrationDatabase(4, 'CREATE TABLE IF NOT EXISTS learning_collections');

    await expect(migrateDatabase(database)).rejects.toThrow('simulated migration failure');

    expect(statements.at(-1)).toContain('CREATE TABLE IF NOT EXISTS learning_collections');
    expect(statements).not.toContain('PRAGMA user_version = 5;');
    await expect(database.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))
      .resolves.toEqual({ user_version: 4 });
  });
});
