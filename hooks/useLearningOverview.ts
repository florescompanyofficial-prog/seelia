import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { countLearningCards, countLearningCategories, getRecentLearningCards } from '@/database/learningCardRepository';
import { useDatabase } from '@/database/DatabaseProvider';
import type { LearningCard } from '@/types/learningCard';

interface LearningOverview {
  cardCount: number | null;
  categoryCount: number | null;
  recentCards: LearningCard[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useLearningOverview(): LearningOverview {
  const database = useDatabase();
  const [cardCount, setCardCount] = useState<number | null>(null);
  const [categoryCount, setCategoryCount] = useState<number | null>(null);
  const [recentCards, setRecentCards] = useState<LearningCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextCardCount, nextCategoryCount, nextRecentCards] = await Promise.all([
        countLearningCards(database),
        countLearningCategories(database),
        getRecentLearningCards(database, 3),
      ]);
      setCardCount(nextCardCount);
      setCategoryCount(nextCategoryCount);
      setRecentCards(nextRecentCards);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your learning library could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return { cardCount, categoryCount, recentCards, loading, error, refresh };
}
