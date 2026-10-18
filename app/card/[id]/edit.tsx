import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { CardEditor } from '@/components/ui/CardEditor';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { useDatabase } from '@/database/DatabaseProvider';
import { getLearningCardById } from '@/database/learningCardRepository';
import type { LearningCard } from '@/types/learningCard';

export default function EditLearningCardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const database = useDatabase();
  const [card, setCard] = useState<LearningCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getLearningCardById(database, id);
      if (!result) {
        setError('This learning card may have been deleted.');
        setCard(null);
      } else {
        setCard(result);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'This learning card could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [database, id]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return (
    <>
      <Stack.Screen options={{ title: 'Edit learning card', presentation: 'modal' }} />
      {loading ? (
        <Screen>
          <StateView kind="loading" title="Opening card" description="Loading this card from your device." />
        </Screen>
      ) : error || !card ? (
        <Screen>
          <StateView
            kind="error"
            title="Card unavailable"
            description={error ?? 'This learning card could not be loaded.'}
            actionLabel="Back to library"
            onAction={() => router.replace('/library')}
          />
        </Screen>
      ) : (
        <CardEditor existingCard={card} />
      )}
    </>
  );
}
