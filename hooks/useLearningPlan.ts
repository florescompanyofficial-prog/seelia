import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useDatabase } from '@/database/DatabaseProvider';
import { getActivityInsights } from '@/database/activityHistoryRepository';
import { getLearningCards } from '@/database/learningCardRepository';
import { getLearningRecommendations, type LearningPlan } from '@/services/learningCardRecommendations';

interface LearningPlanState {
  plan: LearningPlan | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useLearningPlan(): LearningPlanState {
  const database = useDatabase();
  const [plan, setPlan] = useState<LearningPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cards, activityHistory] = await Promise.all([
        getLearningCards(database),
        getActivityInsights(database),
      ]);
      setPlan(getLearningRecommendations(cards, activityHistory));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Learning recommendations could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useFocusEffect(useCallback(() => {
    void refresh();
  }, [refresh]));

  return { plan, loading, error, refresh };
}
