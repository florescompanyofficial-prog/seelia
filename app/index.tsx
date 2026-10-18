import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { StateView } from '@/components/ui/StateView';
import { useDatabase } from '@/database/DatabaseProvider';
import { getActivityInsights } from '@/database/activityHistoryRepository';
import { getCaregiverPreferences, saveCaregiverPreferences } from '@/database/caregiverPreferencesRepository';
import { countLearningCards } from '@/database/learningCardRepository';
import { defaultCaregiverPreferences } from '@/types/learningPreferences';

export default function EntryRoute() {
  const database = useDatabase();
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function chooseInitialRoute() {
      try {
        const [preferences, cardCount, activity] = await Promise.all([
          getCaregiverPreferences(database),
          countLearningCards(database),
          getActivityInsights(database),
        ]);
        if (cancelled) return;
        const hasExistingPreferences = JSON.stringify(preferences) !== JSON.stringify(defaultCaregiverPreferences);
        if (preferences.onboardingCompleted || cardCount > 0 || activity.totalSessions > 0 || hasExistingPreferences) {
          if (!preferences.onboardingCompleted) {
            await saveCaregiverPreferences(database, { ...preferences, onboardingCompleted: true });
          }
          router.replace('/(tabs)');
        } else {
          router.replace('/onboarding');
        }
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : 'Seelia could not prepare your app.');
        }
      }
    }
    void chooseInitialRoute();
    return () => { cancelled = true; };
  }, [attempt, database]);

  return (
    <StateView
      kind={error ? 'error' : 'loading'}
      title={error ? 'Seelia could not start' : 'Getting Seelia ready'}
      description={error ?? 'Checking your private learning library on this device.'}
      actionLabel={error ? 'Try again' : undefined}
      onAction={error ? () => {
        setError(null);
        setAttempt((value) => value + 1);
      } : undefined}
    />
  );
}
