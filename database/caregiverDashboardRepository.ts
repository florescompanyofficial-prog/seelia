import type { LearningCardDatabase } from '@/database/databaseTypes';
import { getActivityInsights } from '@/database/activityHistoryRepository';
import { countLearningCards, countLearningCategories, getRecentLearningCards } from '@/database/learningCardRepository';
import { getCollections } from '@/database/collectionRepository';
import type { ActivityInsights } from '@/types/activity';
import type { LearningCard } from '@/types/learningCard';
import type { LearningCollection } from '@/types/collection';

export interface CaregiverDashboardData {
  cardCount: number;
  categoryCount: number;
  collections: LearningCollection[];
  recentCards: LearningCard[];
  activity: ActivityInsights;
  sessionsThisWeek: number;
}

export async function getCaregiverDashboardData(
  database: LearningCardDatabase,
): Promise<CaregiverDashboardData> {
  const weekStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const [cardCount, categoryCount, collections, recentCards, activity, weeklyCount] = await Promise.all([
    countLearningCards(database),
    countLearningCategories(database),
    getCollections(database),
    getRecentLearningCards(database, 6),
    getActivityInsights(database),
    database.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM activity_sessions WHERE started_at >= ?',
      weekStart,
    ),
  ]);
  if (!weeklyCount || !Number.isSafeInteger(weeklyCount.count) || weeklyCount.count < 0) {
    throw new Error("Could not read this week's learning session count.");
  }
  return { cardCount, categoryCount, collections, recentCards, activity, sessionsThisWeek: weeklyCount.count };
}
