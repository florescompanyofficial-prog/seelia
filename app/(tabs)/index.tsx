import { Link, router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { InfoNotice } from '@/components/ui/InfoNotice';
import { LearningCardPreview } from '@/components/ui/LearningCardPreview';
import { RecommendedLearning } from '@/components/ui/RecommendedLearning';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StateView } from '@/components/ui/StateView';
import { useLearningOverview } from '@/hooks/useLearningOverview';
import { useLearningPlan } from '@/hooks/useLearningPlan';
import { colors } from '@/theme/colors';

export default function HomeScreen() {
  const { cardCount, categoryCount, recentCards, loading, error, refresh } = useLearningOverview();
  const learningPlan = useLearningPlan();

  return (
    <Screen>
      <View style={styles.brandRow} accessible accessibilityLabel="Seelia, learning together">
        <View style={styles.brandMark}>
          <Text style={styles.brandMarkText}>s</Text>
        </View>
        <Text style={styles.brand}>seelia</Text>
      </View>

      <ScreenHeader
        eyebrow="A little learning, every day"
        title="Hello, caregiver."
        subtitle="Turn familiar moments into gentle opportunities to learn and communicate."
      />

      <View style={styles.hero}>
        <View style={styles.heroText}>
          <Text style={styles.heroEyebrow}>LEARN THROUGH EVERYDAY LIFE</Text>
          <Text style={styles.heroTitle}>Little words.{'\n'}Big connections.</Text>
          <Text style={styles.heroBody}>
            Build a personal collection of the things your child knows and loves.
          </Text>
        </View>
        <View style={styles.heroArt} accessible accessibilityLabel="Illustration of a cup, leaf, and sun">
          <Text style={styles.heroEmoji}>☕</Text>
          <View style={styles.heroSun} />
          <Text style={styles.heroLeaf}>✦</Text>
        </View>
      </View>

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Your learning library</Text>
        <Text style={styles.sectionCaption}>Saved on this device</Text>
      </View>

      {error ? (
        <StateView
          kind="error"
          title="We couldn't load your library"
          description={error}
          actionLabel="Try again"
          onAction={() => void refresh()}
        />
      ) : loading && cardCount === null ? (
        <StateView kind="loading" title="Opening your library" description="Your saved cards stay on this device." />
      ) : (
        <>
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{cardCount ?? 0}</Text>
              <Text style={styles.statLabel}>learning cards</Text>
            </View>
            <View style={[styles.statCard, styles.statCardTeal]}>
              <Text style={styles.statNumber}>{categoryCount ?? 0}</Text>
              <Text style={styles.statLabel}>categories</Text>
            </View>
          </View>

          {recentCards.length > 0 ? (
            <View style={styles.recentList}>
              <View style={styles.sectionHeading}>
                <Text style={styles.sectionTitle}>Recently added</Text>
                <Link href="/library" asChild>
                  <AppButton label="See all" variant="text" accessibilityHint="Opens your learning library" />
                </Link>
              </View>
              {recentCards.map((card) => (
                <LearningCardPreview
                  key={card.id}
                  card={card}
                  onPress={() => router.push({ pathname: '/card/[id]', params: { id: card.id } })}
                />
              ))}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Your first card starts here</Text>
              <Text style={styles.emptyText}>
                Add a photo and a word for a familiar object to start your collection.
              </Text>
              <Link href="/library" asChild>
                <AppButton label="Explore the library" accessibilityHint="Opens the learning library" />
              </Link>
            </View>
          )}
        </>
      )}

      <RecommendedLearning
        plan={learningPlan.plan}
        loading={learningPlan.loading}
        error={learningPlan.error}
        onRetry={() => void learningPlan.refresh()}
      />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Getting started</Text>
        <View style={styles.stepRow}>
          <Text style={styles.stepNumber}>1</Text>
          <Text style={styles.stepText}>Notice the familiar things in your child’s day.</Text>
        </View>
        <View style={styles.stepRow}>
          <Text style={styles.stepNumber}>2</Text>
          <Text style={styles.stepText}>Create a picture card from a familiar thing.</Text>
        </View>
        <View style={styles.stepRow}>
          <Text style={styles.stepNumber}>3</Text>
          <Text style={styles.stepText}>Explore words at your child’s pace.</Text>
        </View>
      </View>

      <InfoNotice
        title="AI with caregiver choice"
        body="Optional simulated examples are available for caregiver review. They do not analyze photos or upload images. Live recognition remains unavailable."
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  brandRow: { alignItems: 'center', flexDirection: 'row', gap: 9, marginBottom: 24 },
  brandMark: {
    alignItems: 'center',
    backgroundColor: colors.lavender,
    borderRadius: 12,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  brandMarkText: { color: colors.white, fontSize: 21, fontWeight: '700', lineHeight: 24 },
  brand: { color: colors.ink, fontSize: 20, fontWeight: '700', letterSpacing: 0.2 },
  hero: {
    backgroundColor: colors.lavenderPale,
    borderRadius: 24,
    flexDirection: 'row',
    marginBottom: 28,
    minHeight: 188,
    overflow: 'hidden',
    padding: 20,
  },
  heroText: { flex: 1, justifyContent: 'center', zIndex: 1 },
  heroEyebrow: { color: colors.lavenderDark, fontSize: 10, fontWeight: '700', letterSpacing: 1.1, marginBottom: 10 },
  heroTitle: { color: colors.ink, fontSize: 26, fontWeight: '700', lineHeight: 31, marginBottom: 8 },
  heroBody: { color: colors.secondaryInk, fontSize: 13, lineHeight: 19, maxWidth: 225 },
  heroArt: { alignItems: 'center', justifyContent: 'center', width: 82 },
  heroEmoji: { fontSize: 46, zIndex: 1 },
  heroSun: { backgroundColor: colors.sun, borderRadius: 40, height: 64, position: 'absolute', right: -6, top: 16, width: 64 },
  heroLeaf: { color: colors.teal, fontSize: 24, position: 'absolute', bottom: 19, left: 5 },
  sectionHeading: { alignItems: 'baseline', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 13 },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  sectionCaption: { color: colors.muted, fontSize: 12 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  statCard: { backgroundColor: colors.peachPale, borderRadius: 18, flex: 1, minHeight: 94, padding: 16 },
  statCardTeal: { backgroundColor: colors.tealPale },
  statNumber: { color: colors.ink, fontSize: 27, fontWeight: '700' },
  statLabel: { color: colors.secondaryInk, fontSize: 13, marginTop: 2 },
  recentList: { marginBottom: 24 },
  emptyCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 20, borderWidth: 1, marginBottom: 26, padding: 20 },
  emptyTitle: { color: colors.ink, fontSize: 16, fontWeight: '700', marginBottom: 7 },
  emptyText: { color: colors.secondaryInk, fontSize: 14, lineHeight: 21, marginBottom: 16 },
  section: { marginBottom: 24 },
  stepRow: { alignItems: 'center', flexDirection: 'row', gap: 12, marginTop: 14 },
  stepNumber: { alignItems: 'center', backgroundColor: colors.skyPale, borderRadius: 14, color: colors.skyDark, fontSize: 14, fontWeight: '700', overflow: 'hidden', paddingTop: 5, textAlign: 'center', width: 28, height: 28 },
  stepText: { color: colors.secondaryInk, flex: 1, fontSize: 14, lineHeight: 21 },
});
