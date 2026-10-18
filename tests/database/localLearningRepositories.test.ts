import { describe, expect, it, jest } from '@jest/globals';

import type { LearningCardDatabase, SqlValue } from '@/database/databaseTypes';
import { clearActivityHistory, finishActivitySession, getActivityInsights, startActivitySession } from '@/database/activityHistoryRepository';
import { getCaregiverPreferences, saveCaregiverPreferences } from '@/database/caregiverPreferencesRepository';
import { defaultCaregiverPreferences } from '@/types/learningPreferences';

jest.mock('expo-crypto', () => ({ randomUUID: () => 'test-session-id' }));

function createDatabase() {
  const calls: Array<{ sql: string; params: SqlValue[] }> = [];
  const database: LearningCardDatabase = {
    async runAsync(sql, ...params) {
      calls.push({ sql, params });
      return { changes: 1 };
    },
    async getAllAsync<T>(sql: string, ...params: SqlValue[]) {
      calls.push({ sql, params });
      return [] as T[];
    },
    async getFirstAsync<T>(sql: string, ...params: SqlValue[]) {
      calls.push({ sql, params });
      if (sql.includes('FROM caregiver_preferences')) return null;
      return { completed_activities: 2, total_sessions: 3, cards_explored: 5 } as T;
    },
    async withTransactionAsync(task) {
      await task();
    },
  };
  return { database, calls };
}

describe('local preference and activity repositories', () => {
  it('reads default preferences and writes validated values with bound parameters', async () => {
    const { database, calls } = createDatabase();
    await expect(getCaregiverPreferences(database)).resolves.toEqual(defaultCaregiverPreferences);
    await saveCaregiverPreferences(database, { ...defaultCaregiverPreferences, speechRate: 1.1 });

    expect(calls[0]?.sql).toContain('FROM caregiver_preferences WHERE id = 1');
    expect(calls[1]?.sql).toContain('ON CONFLICT(id) DO UPDATE');
    expect(calls[1]?.params).toEqual(['en-US', 1.1, 0, 1, 0, 1, 3, 0, 0, 0, 0]);
    await expect(saveCaregiverPreferences(database, {
      ...defaultCaregiverPreferences,
      choiceCount: 5 as 2 | 3 | 4,
    })).rejects.toThrow();
  });

  it('records activity sessions and validates their summary before updating', async () => {
    const { database, calls } = createDatabase();
    const id = await startActivitySession(database, 'listen_find');

    expect(id).toBeTruthy();
    expect(calls[0]?.sql).toContain('INSERT INTO activity_sessions');
    expect(calls[0]?.params[1]).toBe('listen_find');
    const collectionId = await startActivitySession(database, 'listen_find', 'test-collection-id');
    expect(calls[1]?.params).toEqual(['test-session-id', 'listen_find', expect.any(String), 'test-collection-id']);
    await finishActivitySession(database, id, { promptsCompleted: 3, correctAnswers: 3, completed: true });
    expect(calls[2]?.sql).toContain('WHERE id = ? AND ended_at IS NULL');
    expect(calls[2]?.params).toEqual([expect.any(String), 3, 3, 1, id]);
    expect(collectionId).toBe('test-session-id');
    await expect(finishActivitySession(database, id, { promptsCompleted: 1, correctAnswers: 2, completed: true })).rejects.toThrow();
  });

  it('returns local summary counts and clears only the activity table', async () => {
    const { database, calls } = createDatabase();
    const insights = await getActivityInsights(database);
    await clearActivityHistory(database);

    expect(insights).toMatchObject({ completedActivities: 2, totalSessions: 3, cardsExplored: 5, recentSessions: [] });
    expect(calls[1]?.sql).toContain('LEFT JOIN learning_collections');
    expect(calls.at(-1)).toEqual({ sql: 'DELETE FROM activity_sessions', params: [] });
    expect(calls.some((call) => call.sql.includes('DELETE FROM learning_cards'))).toBe(false);
  });
});
