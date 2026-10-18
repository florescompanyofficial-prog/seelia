import * as Crypto from 'expo-crypto';

import type { LearningCardDatabase } from '@/database/databaseTypes';
import type { ActivityInsights, ActivitySession, ActivityType } from '@/types/activity';

export async function startActivitySession(
  database: LearningCardDatabase,
  activityType: ActivityType,
  collectionId: string | null = null,
): Promise<string> {
  if (activityType !== 'card_explorer' && activityType !== 'listen_find') {
    throw new Error('Activity type is invalid.');
  }
  if (collectionId !== null && (typeof collectionId !== 'string' || !collectionId.trim() || collectionId.length > 80)) {
    throw new Error('Collection ID is invalid.');
  }
  const id = Crypto.randomUUID();
  await database.runAsync(
    'INSERT INTO activity_sessions (id, activity_type, started_at, collection_id) VALUES (?, ?, ?, ?)',
    id,
    activityType,
    new Date().toISOString(),
    collectionId,
  );
  return id;
}

export async function finishActivitySession(
  database: LearningCardDatabase,
  id: string,
  summary: { promptsCompleted: number; correctAnswers: number | null; completed: boolean },
): Promise<boolean> {
  if (!Number.isSafeInteger(summary.promptsCompleted) || summary.promptsCompleted < 0) {
    throw new Error('Completed prompt count must be a non-negative integer.');
  }
  if (
    summary.correctAnswers !== null
    && (!Number.isSafeInteger(summary.correctAnswers)
      || summary.correctAnswers < 0
      || summary.correctAnswers > summary.promptsCompleted)
  ) {
    throw new Error('Correct answer count must be between zero and the completed prompt count.');
  }

  const result = await database.runAsync(
    `UPDATE activity_sessions
     SET ended_at = ?, prompts_completed = ?, correct_answers = ?, completed = ?
     WHERE id = ? AND ended_at IS NULL`,
    new Date().toISOString(),
    summary.promptsCompleted,
    summary.correctAnswers,
    Number(summary.completed),
    id,
  );
  return result.changes > 0;
}

export async function getActivityInsights(database: LearningCardDatabase): Promise<ActivityInsights> {
  const [counts, recentSessions] = await Promise.all([
    database.getFirstAsync<{
      completed_activities: number;
      total_sessions: number;
      cards_explored: number;
    }>(
      `SELECT
         COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS completed_activities,
         COUNT(*) AS total_sessions,
         COALESCE(SUM(CASE
           WHEN activity_type = 'card_explorer' THEN prompts_completed
           ELSE 0
         END), 0) AS cards_explored
       FROM activity_sessions`,
    ),
    database.getAllAsync<ActivitySession>(
      `SELECT session.id, session.activity_type, session.collection_id,
              collection.name AS collection_name, session.started_at, session.ended_at,
              session.prompts_completed, session.correct_answers, session.completed
       FROM activity_sessions session
       LEFT JOIN learning_collections collection ON collection.id = session.collection_id
       ORDER BY session.started_at DESC, session.id DESC
       LIMIT 20`,
    ),
  ]);
  if (
    !counts
    || !Number.isSafeInteger(counts.completed_activities)
    || !Number.isSafeInteger(counts.total_sessions)
    || !Number.isSafeInteger(counts.cards_explored)
  ) {
    throw new Error('Could not read activity history from the local database.');
  }
  return {
    completedActivities: counts.completed_activities,
    totalSessions: counts.total_sessions,
    cardsExplored: counts.cards_explored,
    recentSessions,
  };
}

export async function clearActivityHistory(database: LearningCardDatabase): Promise<void> {
  await database.runAsync('DELETE FROM activity_sessions');
}
