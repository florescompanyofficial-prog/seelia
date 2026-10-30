import { describe, expect, it } from '@jest/globals';

import type { LearningCardDatabase, SqlValue } from '@/database/databaseTypes';
import { getCaregiverDashboardData } from '@/database/caregiverDashboardRepository';

describe('caregiver dashboard repository', () => {
  it('builds insights from local card, collection, and session queries', async () => {
    const calls: Array<{ sql: string; params: SqlValue[] }> = [];
    const database: LearningCardDatabase = {
      async runAsync() { return { changes: 0 }; },
      async getAllAsync<T>(sql: string, ...params: SqlValue[]) {
        calls.push({ sql, params });
        return [] as T[];
      },
      async getFirstAsync<T>(sql: string, ...params: SqlValue[]) {
        calls.push({ sql, params });
        if (sql.includes('completed_activities')) {
          return { completed_activities: 4, total_sessions: 6, cards_explored: 8 } as T;
        }
        if (sql.includes('COUNT(DISTINCT category)')) return { count: 3 } as T;
        if (sql.includes('is_favorite')) return { count: 2 } as T;
        if (sql.includes('started_at >=')) return { count: 2 } as T;
        return { count: 5 } as T;
      },
      async withTransactionAsync(task) { await task(); },
    };

    const result = await getCaregiverDashboardData(database);

    expect(result).toMatchObject({
      cardCount: 5,
      categoryCount: 3,
      favoriteCount: 2,
      collections: [],
      recentCards: [],
      sessionsThisWeek: 2,
      activity: { completedActivities: 4, totalSessions: 6, cardsExplored: 8 },
    });
    const weeklyQuery = calls.find((call) => call.sql.includes('started_at >='));
    expect(weeklyQuery?.params).toHaveLength(1);
    expect(Date.parse(String(weeklyQuery?.params[0]))).not.toBeNaN();
  });

  it('surfaces a malformed activity count rather than returning a misleading dashboard', async () => {
    const database: LearningCardDatabase = {
      async runAsync() { return { changes: 0 }; },
      async getAllAsync<T>() { return [] as T[]; },
      async getFirstAsync<T>(sql: string) {
        if (sql.includes('completed_activities')) {
          return { completed_activities: 0, total_sessions: 0, cards_explored: 0 } as T;
        }
        if (sql.includes('started_at >=')) return { count: Number.NaN } as T;
        return { count: 0 } as T;
      },
      async withTransactionAsync(task) { await task(); },
    };

    await expect(getCaregiverDashboardData(database)).rejects.toThrow("Could not read this week's learning session count.");
  });
});
