import type { ActivityInsights } from '@/types/activity';
import type { LearningCard } from '@/types/learningCard';

export type RecommendationReason = 'Recently added' | 'Ready to explore' | 'Try another category';

export interface LearningRecommendation {
  card: LearningCard;
  reason: RecommendationReason;
}

export interface LearningPlan {
  recommendations: LearningRecommendation[];
  suggestedActivity: 'card_explorer' | 'listen_find' | null;
}

export function getLearningRecommendations(
  cards: LearningCard[],
  activityHistory: ActivityInsights | null,
  now = Date.now(),
  limit = 3,
): LearningPlan {
  if (!Number.isSafeInteger(limit) || limit < 0 || limit > 20) {
    throw new Error('Recommendation limit must be an integer between zero and 20.');
  }
  const ordered = [...cards].sort((left, right) => {
    const dateDifference = Date.parse(right.created_at) - Date.parse(left.created_at);
    return (Number.isFinite(dateDifference) ? dateDifference : 0) || left.id.localeCompare(right.id);
  });
  const firstCategory = ordered[0]?.category;
  const recommendations = ordered.slice(0, limit).map((card, index): LearningRecommendation => {
    const age = now - Date.parse(card.created_at);
    if (Number.isFinite(age) && age >= 0 && age <= 7 * 24 * 60 * 60 * 1000) {
      return { card, reason: 'Recently added' };
    }
    if (index > 0 && card.category !== firstCategory) {
      return { card, reason: 'Try another category' };
    }
    return { card, reason: 'Ready to explore' };
  });

  return {
    recommendations,
    suggestedActivity: ordered.length === 0
      ? null
      : (activityHistory?.totalSessions ?? 0) === 0
        ? 'card_explorer'
        : ordered.length >= 2
          ? 'listen_find'
          : 'card_explorer',
  };
}
