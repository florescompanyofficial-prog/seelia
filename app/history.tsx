import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StateView } from '@/components/ui/StateView';
import { useDatabase } from '@/database/DatabaseProvider';
import { clearActivityHistory, getActivityInsights } from '@/database/activityHistoryRepository';
import { colors } from '@/theme/colors';
import type { ActivityInsights, ActivitySession } from '@/types/activity';

export default function ActivityHistoryScreen() {
  const database = useDatabase();
  const [insights, setInsights] = useState<ActivityInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setInsights(await getActivityInsights(database));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Activity history could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

  function confirmClear() {
    Alert.alert(
      'Clear activity history?',
      'Only local activity summaries will be removed. Your learning cards and photos will stay on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear history',
          style: 'destructive',
          onPress: () => {
            void clearActivityHistory(database).then(refresh).catch((cause: unknown) => {
              setError(cause instanceof Error ? cause.message : 'Activity history could not be cleared.');
            });
          },
        },
      ],
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Activity history' }} />
      <Screen>
        <AppButton label="Back to settings" variant="text" onPress={() => router.back()} />
        <ScreenHeader
          eyebrow="Stored only on this device"
          title="Activity history"
          subtitle="A simple summary of recent sessions. This is not a measure of learning or development."
        />
        {loading ? <StateView kind="loading" title="Loading activity history" description="Reading local session summaries." /> : null}
        {error ? <StateView kind="error" title="History unavailable" description={error} actionLabel="Try again" onAction={() => void refresh()} /> : null}
        {!loading && !error && insights ? (
          <>
            <View style={styles.summary}>
              <View style={styles.stat}>
                <Text style={styles.statNumber}>{insights.completedActivities}</Text>
                <Text style={styles.statLabel}>Completed activities</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statNumber}>{insights.cardsExplored}</Text>
                <Text style={styles.statLabel}>Card views</Text>
              </View>
            </View>
            <Text style={styles.sectionTitle}>Recent sessions</Text>
            {insights.recentSessions.length === 0 ? (
              <StateView kind="empty" title="No activity yet" description="Completed and interrupted activities will appear here." />
            ) : (
              <View style={styles.sessionList}>
                {insights.recentSessions.map((session) => <SessionRow key={session.id} session={session} />)}
              </View>
            )}
            {insights.totalSessions > 0 ? (
              <View style={styles.clearButton}>
                <AppButton label="Clear activity history" variant="secondary" onPress={confirmClear} />
              </View>
            ) : null}
          </>
        ) : null}
      </Screen>
    </>
  );
}

function SessionRow({ session }: { session: ActivitySession }) {
  const title = session.activity_type === 'card_explorer' ? 'Card Explorer' : 'Listen & Find';
  const date = new Date(session.started_at);
  const dateText = Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  const detail = session.activity_type === 'card_explorer'
    ? `${session.prompts_completed} ${session.prompts_completed === 1 ? 'card' : 'cards'} viewed`
    : `${session.prompts_completed} ${session.prompts_completed === 1 ? 'question' : 'questions'} completed`;
  const collection = session.collection_name ?? (session.collection_id ? 'a collection' : null);

  return (
    <View style={styles.session}>
      <View style={styles.sessionCopy}>
        <Text style={styles.sessionTitle}>{title}</Text>
        <Text style={styles.sessionDetail}>{detail}{collection ? ` · ${collection}` : ''}{session.completed ? ' · Completed' : ' · Paused'}</Text>
        <Text style={styles.sessionDate}>{dateText}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', gap: 12 },
  stat: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, flex: 1, padding: 16 },
  statNumber: { color: colors.lavenderDark, fontSize: 25, fontWeight: '700' },
  statLabel: { color: colors.secondaryInk, fontSize: 13, lineHeight: 19, marginTop: 4 },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '700', marginBottom: 10, marginTop: 24 },
  sessionList: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  session: { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, padding: 15 },
  sessionCopy: { gap: 4 },
  sessionTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  sessionDetail: { color: colors.secondaryInk, fontSize: 13, lineHeight: 19 },
  sessionDate: { color: colors.muted, fontSize: 12 },
  clearButton: { marginTop: 18 },
});
