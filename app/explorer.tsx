import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { SpeechButton } from '@/components/ui/SpeechButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StateView } from '@/components/ui/StateView';
import { useDatabase } from '@/database/DatabaseProvider';
import { finishActivitySession, startActivitySession } from '@/database/activityHistoryRepository';
import { getCollectionById, getCollectionCards } from '@/database/collectionRepository';
import { getLearningCards, markLearningCardPracticed } from '@/database/learningCardRepository';
import { useCaregiverPreferences } from '@/hooks/useCaregiverPreferences';
import { colors } from '@/theme/colors';
import { filterLearningCards } from '@/services/learningCardFilters';
import type { LearningCard } from '@/types/learningCard';

export default function CardExplorerScreen() {
  const database = useDatabase();
  const { collectionId: collectionParam, favoritesOnly: favoritesParam, category: categoryParam } = useLocalSearchParams<{ collectionId?: string; favoritesOnly?: string; category?: string }>();
  const collectionId = typeof collectionParam === 'string' ? collectionParam : null;
  const favoritesOnly = favoritesParam === '1';
  const category = typeof categoryParam === 'string' ? categoryParam : null;
  const { preferences, loading: preferencesLoading } = useCaregiverPreferences();
  const [cards, setCards] = useState<LearningCard[]>([]);
  const [index, setIndex] = useState(0);
  const [visitedCount, setVisitedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [collectionName, setCollectionName] = useState<string | null>(null);
  const sessionId = useRef<string | null>(null);
  const finalized = useRef(false);
  const visitedCountRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        if (collectionId) {
          const collection = await getCollectionById(database, collectionId);
          if (!collection) throw new Error('This collection is no longer available.');
          setCollectionName(collection.name);
        }
        const allCards = collectionId
          ? await getCollectionCards(database, collectionId)
          : await getLearningCards(database);
        const savedCards = filterLearningCards(allCards, '', category, favoritesOnly);
        if (cancelled) return;
        setCards(savedCards);
        if (savedCards.length > 0) {
          const newSessionId = await startActivitySession(database, 'card_explorer', collectionId);
          if (cancelled) {
            await finishActivitySession(database, newSessionId, {
              promptsCompleted: 0,
              correctAnswers: null,
              completed: false,
            });
            return;
          }
          sessionId.current = newSessionId;
          visitedCountRef.current = 1;
          setVisitedCount(1);
        }
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'The card collection could not be opened.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
      const id = sessionId.current;
      if (id && !finalized.current) {
        finalized.current = true;
        void finishActivitySession(database, id, {
          promptsCompleted: visitedCountRef.current,
          correctAnswers: null,
          completed: false,
        }).catch((cause: unknown) => {
          console.error('Could not save the interrupted Card Explorer session.', cause);
        });
      }
    };
  }, [category, collectionId, database, favoritesOnly]);

  const finish = useCallback(async () => {
    const id = sessionId.current;
    if (!id || finalized.current) {
      setFinished(true);
      return;
    }
    finalized.current = true;
    try {
      await finishActivitySession(database, id, {
        promptsCompleted: visitedCount,
        correctAnswers: null,
        completed: true,
      });
      setFinished(true);
    } catch (cause) {
      finalized.current = false;
      setError(cause instanceof Error ? cause.message : 'The explorer session could not be saved.');
    }
  }, [database, visitedCount]);

  const card = cards[index];

  useEffect(() => {
    if (!card) return;
    let cancelled = false;
    markLearningCardPracticed(database, card.id).catch((cause: unknown) => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : 'The card practice time could not be saved.');
    });
    return () => { cancelled = true; };
  }, [card, database]);

  return (
    <>
      <Stack.Screen options={{ title: collectionName ? `Explore ${collectionName}` : 'Card Explorer' }} />
      <Screen>
        <AppButton label={collectionId ? 'Back to collection' : 'Back to activities'} variant="text" onPress={() => router.back()} />
        <ScreenHeader
          eyebrow="Explore together"
          title={collectionName ? `Explore ${collectionName}` : 'Card Explorer'}
          subtitle={collectionName ? 'Explore the cards in this collection and hear each word aloud.' : 'Look through your saved cards and hear each word spoken aloud.'}
        />
        {loading || preferencesLoading ? (
          <StateView kind="loading" title="Opening your cards" description="Loading your learning library." />
        ) : error ? (
          <StateView kind="error" title="Explorer unavailable" description={error} />
        ) : cards.length === 0 ? (
          <StateView
            kind="empty"
            title={collectionId ? 'No cards in this collection yet' : favoritesOnly ? 'No favorite cards yet' : 'Your library is ready when you are'}
            description={collectionId ? 'Add cards to this collection to explore them here.' : favoritesOnly ? 'Mark cards as favorites in their details, then return to explore them.' : 'Add a learning card to explore it here.'}
            actionLabel={collectionId ? 'Back to collection' : 'Open library'}
            onAction={() => collectionId ? router.back() : router.replace('/library')}
          />
        ) : finished ? (
          <StateView
            kind="empty"
            title="Lovely exploring"
            description={`You looked through ${visitedCount} ${visitedCount === 1 ? 'card' : 'cards'}.`}
            actionLabel="Done"
            onAction={() => router.back()}
          />
        ) : card ? (
          <>
            <Text style={styles.progress} accessibilityLiveRegion="polite">
              Card {index + 1} of {cards.length}
            </Text>
            {card.image_uri ? (
              <Image source={{ uri: card.image_uri }} style={styles.photo} accessibilityLabel={`Photo for ${card.label}`} />
            ) : (
              <View style={styles.photoEmpty} accessible={false}>
                <Text style={styles.photoSymbol}>✦</Text>
              </View>
            )}
            {preferences.showCardText ? (
              <>
                {!preferences.simplifiedLearningMode ? <Text style={styles.category}>{card.category}</Text> : null}
                <Text style={[styles.label, preferences.largeLearningText && styles.largeLabel]} accessibilityRole="header">{card.label}</Text>
                {card.description && !preferences.simplifiedLearningMode ? <Text style={styles.description}>{card.description}</Text> : null}
              </>
            ) : (
              <Text style={styles.hiddenLabel}>Look at the picture and listen to the word.</Text>
            )}
            <View style={styles.controls}>
              <SpeechButton
                key={card.id}
                text={card.label}
                language={preferences.speechLanguage}
                rate={preferences.speechRate}
                label="Hear the word"
                prominent
                autoPlayOnTextChange={preferences.autoPlayAudio}
              />
              {preferences.playLearningPhrase && card.learning_phrase ? (
                <SpeechButton
                  text={card.learning_phrase}
                  language={preferences.speechLanguage}
                  rate={preferences.speechRate}
                  label="Hear your learning phrase"
                />
              ) : null}
              <View style={styles.navigation}>
                <AppButton
                  label="Previous"
                  variant="secondary"
                  disabled={index === 0}
                  onPress={() => setIndex((current) => Math.max(0, current - 1))}
                />
                {index < cards.length - 1 ? (
                  <AppButton
                    label="Next card"
                    onPress={() => {
                      setIndex((current) => Math.min(cards.length - 1, current + 1));
                      setVisitedCount((count) => {
                        const nextCount = count + 1;
                        visitedCountRef.current = nextCount;
                        return nextCount;
                      });
                    }}
                  />
                ) : (
                  <AppButton label="Finish exploring" onPress={() => void finish()} />
                )}
              </View>
            </View>
          </>
        ) : null}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  progress: { color: colors.secondaryInk, fontSize: 14, fontWeight: '600', marginBottom: 12, textAlign: 'center' },
  photo: { aspectRatio: 1, backgroundColor: colors.lavenderPale, borderRadius: 22, maxHeight: 380, width: '100%' },
  photoEmpty: { alignItems: 'center', aspectRatio: 1, backgroundColor: colors.lavenderPale, borderRadius: 22, justifyContent: 'center', maxHeight: 340 },
  photoSymbol: { color: colors.lavender, fontSize: 62 },
  category: { color: colors.tealDark, fontSize: 13, fontWeight: '700', marginTop: 18, textTransform: 'uppercase' },
  label: { color: colors.ink, fontSize: 30, fontWeight: '700', marginTop: 4 },
  largeLabel: { fontSize: 38, lineHeight: 46 },
  description: { color: colors.secondaryInk, fontSize: 16, lineHeight: 24, marginTop: 8 },
  hiddenLabel: { color: colors.secondaryInk, fontSize: 15, lineHeight: 22, marginTop: 18, textAlign: 'center' },
  controls: { gap: 16, marginTop: 20 },
  navigation: { flexDirection: 'row', gap: 12, justifyContent: 'space-between' },
});
