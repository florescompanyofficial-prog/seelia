import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useState, type PropsWithChildren } from 'react';

import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { migrateDatabase } from '@/database/migrations';
import { colors } from '@/theme/colors';

type DatabaseState =
  | { status: 'loading' }
  | { status: 'ready'; database: SQLiteDatabase }
  | { status: 'error'; message: string };

const DatabaseContext = createContext<SQLiteDatabase | null>(null);

export function DatabaseProvider({ children }: PropsWithChildren) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<DatabaseState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });

    async function openAndMigrate() {
      let database: SQLiteDatabase | null = null;
      try {
        database = await openDatabaseAsync('seelia.db');
        await database.execAsync('PRAGMA foreign_keys = ON;');
        await migrateDatabase(database);
        if (cancelled) {
          await database.closeAsync();
          return;
        }
        setState({ status: 'ready', database });
      } catch (cause) {
        if (!cancelled) {
          setState({
            status: 'error',
            message: cause instanceof Error ? cause.message : 'The local database could not be opened.',
          });
        }
      }
    }

    void openAndMigrate();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((current) => current + 1), []);

  if (state.status === 'loading') {
    return (
      <Screen>
        <StateView kind="loading" title="Opening Seelia" description="Preparing your private learning library on this device." />
      </Screen>
    );
  }
  if (state.status === 'error') {
    return (
      <Screen>
        <StateView
          kind="error"
          title="Seelia couldn't open its library"
          description={state.message}
          actionLabel="Try again"
          onAction={retry}
        />
      </Screen>
    );
  }

  return <DatabaseContext.Provider value={state.database}>{children}</DatabaseContext.Provider>;
}

export function useDatabase(): SQLiteDatabase {
  const database = useContext(DatabaseContext);
  if (!database) throw new Error('useDatabase must be used inside DatabaseProvider.');
  return database;
}
