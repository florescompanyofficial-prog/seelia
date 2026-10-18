import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { StateView } from '@/components/ui/StateView';
import type { LearningPlan } from '@/services/learningCardRecommendations';
import { colors } from '@/theme/colors';

interface RecommendedLearningProps {
  plan: LearningPlan | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function RecommendedLearning({ plan, loading, error, onRetry }: RecommendedLearningProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>A little learning to explore</Text>
      <Text style={styles.caption}>Optional ideas from your cards, kept on this device.</Text>
      {error ? (
        <StateView kind="error" title="Suggestions unavailable" description={error} actionLabel="Try again" onAction={onRetry} />
      ) : loading && !plan ? (
        <StateView kind="loading" title="Finding a few ideas" description="Looking at saved cards and local activity summaries." />
      ) : plan && plan.recommendations.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Your recommendations will appear here</Text>
          <Text style={styles.emptyText}>Create a learning card to get an optional idea from your own library.</Text>
        </View>
      ) : plan ? (
        <>
          {plan.recommendations.map(({ card, reason }) => (
            <Pressable
              key={card.id}
              accessibilityRole="button"
              accessibilityLabel={`${card.label}, ${reason}`}
              accessibilityHint="Opens this saved learning card"
              onPress={() => router.push({ pathname: '/card/[id]', params: { id: card.id } })}
              style={({ pressed }) => [styles.recommendation, pressed && styles.pressed]}
            >
              {card.image_uri ? (
                <Image source={{ uri: card.image_uri }} style={styles.image} accessibilityLabel={`Photo of ${card.label}`} />
              ) : (
                <View style={[styles.image, styles.imagePlaceholder]} accessible={false}>
                  <Text style={styles.placeholderMark}>✦</Text>
                </View>
              )}
              <View style={styles.copy}>
                <Text style={styles.label} numberOfLines={1}>{card.label}</Text>
                <Text style={styles.category} numberOfLines={1}>{card.category}</Text>
                <Text style={styles.reason}>{reason}</Text>
              </View>
              <Text style={styles.chevron} accessible={false}>›</Text>
            </Pressable>
          ))}
          {plan.recommendations.some((item) => item.card.category) ? (
            <View style={styles.categoryActions}>
              {[...new Set(plan.recommendations.map(({ card }) => card.category).filter(Boolean))].map((category) => (
                <Pressable
                  key={category}
                  accessibilityRole="button"
                  accessibilityLabel={`Choose ${category} category`}
                  onPress={() => router.push({ pathname: '/library', params: { category } })}
                  style={styles.categoryChip}
                >
                  <Text style={styles.categoryChipText}>{category}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          {plan.suggestedActivity ? (
            <AppButton
              label={plan.suggestedActivity === 'listen_find' ? 'Try Listen & Find' : 'Explore your cards'}
              variant="secondary"
              onPress={() => router.push(plan.suggestedActivity === 'listen_find' ? '/activity/listen-find' : '/explorer')}
            />
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10, marginBottom: 26, marginTop: 8 },
  heading: { color: colors.ink, fontSize: 19, fontWeight: '700' },
  caption: { color: colors.secondaryInk, fontSize: 13, lineHeight: 19 },
  empty: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, padding: 16 },
  emptyTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  emptyText: { color: colors.secondaryInk, fontSize: 13, lineHeight: 19, marginTop: 5 },
  recommendation: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 17, borderWidth: 1, flexDirection: 'row', gap: 12, minHeight: 82, padding: 11 },
  pressed: { opacity: 0.78 },
  image: { backgroundColor: colors.lavenderPale, borderRadius: 13, height: 60, width: 60 },
  imagePlaceholder: { alignItems: 'center', justifyContent: 'center' },
  placeholderMark: { color: colors.lavender, fontSize: 24 },
  copy: { flex: 1 },
  label: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  category: { color: colors.tealDark, fontSize: 12, marginTop: 2 },
  reason: { color: colors.lavenderDark, fontSize: 11, fontWeight: '600', marginTop: 4 },
  chevron: { color: colors.muted, fontSize: 27, paddingHorizontal: 3 },
  categoryActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 2 },
  categoryChip: { backgroundColor: colors.tealPale, borderRadius: 15, justifyContent: 'center', minHeight: 38, paddingHorizontal: 13 },
  categoryChipText: { color: colors.tealDark, fontSize: 13, fontWeight: '600' },
});
