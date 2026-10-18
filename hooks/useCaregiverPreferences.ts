import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useDatabase } from '@/database/DatabaseProvider';
import { getCaregiverPreferences } from '@/database/caregiverPreferencesRepository';
import { defaultCaregiverPreferences, type CaregiverPreferences } from '@/types/learningPreferences';

export function useCaregiverPreferences() {
  const database = useDatabase();
  const [preferences, setPreferences] = useState<CaregiverPreferences>(defaultCaregiverPreferences);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPreferences(await getCaregiverPreferences(database));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Caregiver preferences could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return { preferences, setPreferences, loading, error, refresh };
}
