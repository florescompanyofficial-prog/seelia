export type ActivityType = 'card_explorer' | 'listen_find';

export interface ActivitySession {
  id: string;
  activity_type: ActivityType;
  started_at: string;
  ended_at: string | null;
  prompts_completed: number;
  correct_answers: number | null;
  completed: number;
}

export interface ActivityInsights {
  completedActivities: number;
  totalSessions: number;
  cardsExplored: number;
  recentSessions: ActivitySession[];
}
