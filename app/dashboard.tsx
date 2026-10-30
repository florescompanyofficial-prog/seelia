import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StateView } from '@/components/ui/StateView';
import { useDatabase } from '@/database/DatabaseProvider';
import { getCaregiverDashboardData, type CaregiverDashboardData } from '@/database/caregiverDashboardRepository';
import { colors } from '@/theme/colors';
import type { ActivitySession } from '@/types/activity';

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
}

function describeSession(session: ActivitySession): string {
  const title = session.activity_type === 'listen_find' ? 'Listen & Find' : 'Card Explorer';
  const detail = session.activity_type === 'listen_find'
    ? `${session.correct_answers ?? 0} of ${session.prompts_completed} correct`
    : `${session.prompts_completed} cards viewed`;
  const collection = session.collection_name ?? (session.collection_id ? 'a collection' : null);
  return `${title} · ${formatDate(session.started_at)} · ${detail}${collection ? ` · ${collection}` : ''}`;
}

export default function CaregiverDashboardScreen() {
  const database = useDatabase();
  const [data, setData] = useState<CaregiverDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await getCaregiverDashboardData(database));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Caregiver insights could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  return (
    <>
      <Stack.Screen options={{ title: 'Caregiver dashboard' }} />
      <Screen>
        <AppButton label="Back to Settings" variant="text" onPress={() => router.back()} />
        <ScreenHeader
          eyebrow="Caregiver view · this device"
          title="Learning at a glance"
          subtitle="A simple summary of saved cards and activity sessions. No scores or child profiles are created."
        />
        {loading ? (
          <StateView kind="loading" title="Loading your insights" description="Reading saved cards and session totals from this device." />
        ) : error ? (
          <StateView kind="error" title="Insights unavailable" description={error} actionLabel="Try again" onAction={() => void load()} />
        ) : data ? (
          <>
            <View style={styles.statsGrid}>
              <StatCard value={data.cardCount} label="Learning cards" />
              <StatCard value={data.favoriteCount} label="Favorite cards" />
              <StatCard value={data.categoryCount} label="Categories" />
              <StatCard value={data.collections.length} label="Collections" />
              <StatCard value={data.sessionsThisWeek} label="Sessions · last 7 days" />
            </View>
            <View style={styles.insightPanel}>
              <Text style={styles.sectionTitle}>Activity summary</Text>
              <Text style={styles.summary}>{data.activity.completedActivities} completed of {data.activity.totalSessions} saved sessions.</Text>
              <Text style={styles.detail}>{data.activity.cardsExplored} card views in Card Explorer.</Text>
              {data.activity.totalSessions === 0 ? (
                <Text style={styles.detail}>Session totals will appear here after an activity is played.</Text>
              ) : null}
            </View>
            <View style={styles.insightPanel}>
              <Text style={styles.sectionTitle}>Recent learning cards</Text>
              {data.recentCards.length === 0 ? (
                <Text style={styles.detail}>Your first card will appear here after it is added.</Text>
              ) : data.recentCards.map((card) => (
                <Pressable
                  key={card.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${card.label}, ${card.category}, added ${formatDate(card.created_at)}`}
                  onPress={() => router.push({ pathname: '/card/[id]', params: { id: card.id } })}
                  style={styles.listRow}
                >
                  <View style={styles.rowCopy}>
                    <Text style={styles.rowTitle}>{card.label}</Text>
                    <Text style={styles.detail}>{card.category} · {formatDate(card.created_at)}</Text>
                  </View>
                  <Text style={styles.chevron} accessible={false}>›</Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.insightPanel}>
              <Text style={styles.sectionTitle}>Recent activity</Text>
              {data.activity.recentSessions.length === 0 ? (
                <Text style={styles.detail}>No sessions yet. Activities are always optional and untimed.</Text>
              ) : data.activity.recentSessions.slice(0, 5).map((session) => (
                <Text key={session.id} style={styles.sessionLine}>{describeSession(session)}</Text>
              ))}
            </View>
            <AppButton label="Manage collections" variant="secondary" onPress={() => router.push('/collections')} />
            <AppButton label="Caregiver settings" variant="text" onPress={() => router.push('/settings')} />
            <Text style={styles.note}>These are local totals, not a measure of a child’s ability, progress, or development.</Text>
          </>
        ) : null}
      </Screen>
    </>
  );
}

function StatCard({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 17, borderWidth: 1, flexBasis: '47%', flexGrow: 1, minHeight: 94, justifyContent: 'center', padding: 14 },
  statValue: { color: colors.lavenderDark, fontSize: 27, fontWeight: '800' },
  statLabel: { color: colors.secondaryInk, fontSize: 13, lineHeight: 19, marginTop: 3 },
  insightPanel: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, gap: 9, marginTop: 15, padding: 16 },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  summary: { color: colors.ink, fontSize: 15, lineHeight: 22 },
  detail: { color: colors.secondaryInk, fontSize: 13, lineHeight: 19 },
  listRow: { alignItems: 'center', borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: 'row', justifyContent: 'space-between', minHeight: 57, paddingTop: 8 },
  rowCopy: { flex: 1 },
  rowTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  chevron: { color: colors.lavenderDark, fontSize: 27, paddingLeft: 12 },
  sessionLine: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, color: colors.secondaryInk, fontSize: 13, lineHeight: 20, paddingTop: 8 },
  note: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 14, textAlign: 'center' },
});
