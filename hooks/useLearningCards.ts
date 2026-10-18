import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useDatabase } from '@/database/DatabaseProvider';
import { getLearningCards } from '@/database/learningCardRepository';
import type { LearningCard } from '@/types/learningCard';

interface LearningCardsState {
  cards: LearningCard[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useLearningCards(): LearningCardsState {
  const database = useDatabase();
  const [cards, setCards] = useState<LearningCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setCards(await getLearningCards(database));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your learning cards could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return { cards, loading, error, refresh };
}
