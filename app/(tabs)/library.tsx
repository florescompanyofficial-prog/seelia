import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { LearningCardPreview } from '@/components/ui/LearningCardPreview';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StateView } from '@/components/ui/StateView';
import { useLearningCards } from '@/hooks/useLearningCards';
import { colors } from '@/theme/colors';
import { filterLearningCards } from '@/services/learningCardFilters';

export default function LibraryScreen() {
  const { category: requestedCategory } = useLocalSearchParams<{ category?: string }>();
  const { cards, loading, error, refresh } = useLearningCards();
  const [query, setQuery] = useState('');
  const [manuallySelectedCategory, setManuallySelectedCategory] = useState<string | null | undefined>(undefined);

  const categories = useMemo(
    () => [...new Set(cards.map((card) => card.category).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [cards],
  );
  const selectedCategory = manuallySelectedCategory !== undefined
    ? manuallySelectedCategory
    : requestedCategory && categories.includes(requestedCategory)
      ? requestedCategory
      : null;
  const filteredCards = useMemo(
    () => filterLearningCards(cards, query, selectedCategory),
    [cards, query, selectedCategory],
  );

  const header = (
    <>
      <ScreenHeader
        eyebrow="Your family's collection"
        title="Learning library"
        subtitle="Keep the people, places, and everyday objects your child knows close by."
      />
      <AppButton label="Organize with collections" variant="secondary" onPress={() => router.push('/collections')} />
      <View style={styles.createCard}>
        <View style={styles.createIntro}>
          <View style={styles.plusMark} accessible={false}>
            <Text style={styles.plusText}>＋</Text>
          </View>
          <View style={styles.createCopy}>
            <Text style={styles.createTitle}>Make a learning card</Text>
            <Text style={styles.createSubtitle}>Add a photo and a word from everyday life.</Text>
          </View>
        </View>
        <AppButton
          label="Create a card"
          onPress={() => router.push('/card/new')}
          accessibilityHint="Opens the form to add a photo and make a learning card"
        />
      </View>
      <View style={styles.searchBox}>
        <Text style={styles.searchIcon} accessible={false}>⌕</Text>
        <TextInput
          accessibilityLabel="Search learning cards"
          autoCapitalize="none"
          maxLength={280}
          onChangeText={setQuery}
          placeholder="Search words or descriptions"
          placeholderTextColor={colors.muted}
          returnKeyType="search"
          style={styles.searchInput}
          value={query}
        />
        {query ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            hitSlop={8}
            onPress={() => setQuery('')}
            style={styles.clearButton}
          >
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
        ) : null}
      </View>
      {categories.length > 0 ? (
        <FlatList
          horizontal
          data={categories}
          keyExtractor={(category) => category}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryRow}
          ListHeaderComponent={
            <CategoryFilter
              label="All"
              selected={selectedCategory === null}
              onPress={() => setManuallySelectedCategory(null)}
            />
          }
          renderItem={({ item }) => (
            <CategoryFilter
              label={item}
              selected={selectedCategory === item}
              onPress={() => setManuallySelectedCategory(item)}
            />
          )}
          accessibilityLabel="Filter cards by category"
        />
      ) : null}
      {error ? (
        <StateView
          kind="error"
          title="Your cards aren't available right now"
          description={error}
          actionLabel="Try again"
          onAction={() => void refresh()}
        />
      ) : null}
      {!error && loading && cards.length === 0 ? (
        <StateView kind="loading" title="Loading your cards" description="Checking this device's library." />
      ) : null}
    </>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <FlatList
        data={filteredCards}
        keyExtractor={(card) => card.id}
        renderItem={({ item }) => (
          <LearningCardPreview card={item} onPress={() => router.push({ pathname: '/card/[id]', params: { id: item.id } })} />
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={
          !loading && !error ? (
            cards.length === 0 ? (
              <StateView
                kind="empty"
                title="A space for familiar things"
                description="Start with one familiar object: add a photo, give it a simple name, and save it on this device. You can organize cards into collections later."
              />
            ) : (
              <StateView
                kind="empty"
                title="No matching cards"
                description="Try another word or choose a different category."
                actionLabel="Clear filters"
                onAction={() => {
                  setQuery('');
                  setManuallySelectedCategory(null);
                }}
              />
            )
          ) : undefined
        }
        ListFooterComponent={
          filteredCards.length > 0 ? (
            <View style={styles.privacyNote}>
              <Text style={styles.privacyTitle}>Private by default</Text>
              <Text style={styles.privacyText}>Your photos and cards are stored on this device. Nothing is uploaded.</Text>
            </View>
          ) : undefined
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

interface CategoryFilterProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

function CategoryFilter({ label, selected, onPress }: CategoryFilterProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} category`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { backgroundColor: colors.background, flex: 1 },
  content: { paddingBottom: 32, paddingHorizontal: 22, paddingTop: 18 },
  createCard: { backgroundColor: colors.lavenderPale, borderRadius: 20, marginBottom: 18, padding: 16 },
  createIntro: { alignItems: 'center', flexDirection: 'row', marginBottom: 14 },
  plusMark: { alignItems: 'center', backgroundColor: colors.white, borderRadius: 16, height: 50, justifyContent: 'center', width: 50 },
  plusText: { color: colors.lavenderDark, fontSize: 25 },
  createCopy: { flex: 1, marginLeft: 12 },
  createTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  createSubtitle: { color: colors.secondaryInk, fontSize: 12, lineHeight: 17, marginTop: 3 },
  searchBox: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 15, borderWidth: 1, flexDirection: 'row', marginBottom: 12, minHeight: 50, paddingHorizontal: 13 },
  searchIcon: { color: colors.muted, fontSize: 24, marginRight: 8 },
  searchInput: { color: colors.ink, flex: 1, fontSize: 15, minHeight: 48, paddingVertical: 8 },
  clearButton: { justifyContent: 'center', minHeight: 44, paddingHorizontal: 6 },
  clearText: { color: colors.lavenderDark, fontSize: 13, fontWeight: '600' },
  categoryRow: { gap: 8, paddingBottom: 18 },
  chip: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, justifyContent: 'center', minHeight: 38, paddingHorizontal: 14 },
  chipSelected: { backgroundColor: colors.lavender, borderColor: colors.lavender },
  chipText: { color: colors.secondaryInk, fontSize: 13, fontWeight: '600' },
  chipTextSelected: { color: colors.white },
  separator: { height: 12 },
  privacyNote: { backgroundColor: colors.tealPale, borderRadius: 16, marginTop: 20, padding: 15 },
  privacyTitle: { color: colors.tealDark, fontSize: 13, fontWeight: '700', marginBottom: 4 },
  privacyText: { color: colors.secondaryInk, fontSize: 12, lineHeight: 18 },
});
