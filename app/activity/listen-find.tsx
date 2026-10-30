import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SpeechButton } from '@/components/ui/SpeechButton';
import { StateView } from '@/components/ui/StateView';
import { useDatabase } from '@/database/DatabaseProvider';
import { finishActivitySession, startActivitySession } from '@/database/activityHistoryRepository';
import { getCollectionById, getCollectionCards } from '@/database/collectionRepository';
import { getLearningCards, markLearningCardPracticed } from '@/database/learningCardRepository';
import { useCaregiverPreferences } from '@/hooks/useCaregiverPreferences';
import { evaluateListenFindAnswer, generateListenFindQuestion, type ListenFindQuestion } from '@/services/listenFindGame';
import { colors } from '@/theme/colors';
import { filterLearningCards } from '@/services/learningCardFilters';
import type { LearningCard } from '@/types/learningCard';

const ROUND_COUNT = 5;

export default function ListenFindScreen() {
  const database = useDatabase();
  const { collectionId: collectionParam, favoritesOnly: favoritesParam, category: categoryParam } = useLocalSearchParams<{ collectionId?: string; favoritesOnly?: string; category?: string }>();
  const collectionId = typeof collectionParam === 'string' ? collectionParam : null;
  const favoritesOnly = favoritesParam === '1';
  const category = typeof categoryParam === 'string' ? categoryParam : null;
  const { preferences, loading: preferencesLoading } = useCaregiverPreferences();
  const [cards, setCards] = useState<LearningCard[]>([]);
  const [question, setQuestion] = useState<ListenFindQuestion | null>(null);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [completedPrompts, setCompletedPrompts] = useState(0);
  const [selectedWrongId, setSelectedWrongId] = useState<string | null>(null);
  const [answerState, setAnswerState] = useState<'waiting' | 'wrong' | 'correct'>('waiting');
  const [replayToken, setReplayToken] = useState(0);
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [collectionName, setCollectionName] = useState<string | null>(null);
  const recentTargets = useRef<string[]>([]);
  const sessionId = useRef<string | null>(null);
  const finalized = useRef(false);
  const completedCountRef = useRef(0);
  const correctCountRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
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
        if (savedCards.length >= 2) {
          const choiceCount = preferences.simplifiedLearningMode ? 2 : preferences.choiceCount;
          const firstQuestion = generateListenFindQuestion(savedCards, choiceCount);
          recentTargets.current = [firstQuestion.target.id];
          const id = await startActivitySession(database, 'listen_find', collectionId);
          if (cancelled) {
            await finishActivitySession(database, id, {
              promptsCompleted: 0,
              correctAnswers: 0,
              completed: false,
            });
            return;
          }
          sessionId.current = id;
          setQuestion(firstQuestion);
        }
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'The activity could not be opened.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (!preferencesLoading) void initialize();
    return () => {
      cancelled = true;
      const id = sessionId.current;
      if (id && !finalized.current) {
        finalized.current = true;
        void finishActivitySession(database, id, {
          promptsCompleted: completedCountRef.current,
          correctAnswers: correctCountRef.current,
          completed: false,
        }).catch((cause: unknown) => {
          console.error('Could not save the interrupted Listen & Find session.', cause);
        });
      }
    };
  }, [category, collectionId, database, favoritesOnly, preferences.choiceCount, preferences.simplifiedLearningMode, preferencesLoading]);

  async function finalize(completed: boolean) {
    const id = sessionId.current;
    if (!id || finalized.current) {
      setFinished(true);
      return;
    }
    finalized.current = true;
    try {
      await finishActivitySession(database, id, {
        promptsCompleted: completedCountRef.current,
        correctAnswers: correctCountRef.current,
        completed,
      });
      setFinished(true);
    } catch (cause) {
      finalized.current = false;
      setError(cause instanceof Error ? cause.message : 'The activity summary could not be saved.');
    }
  }

  function chooseAnswer(cardId: string) {
    if (!question || answerState === 'correct') return;
    if (evaluateListenFindAnswer(question.target.id, cardId) === 'correct') {
      setAnswerState('correct');
      setSelectedWrongId(null);
      setCompletedPrompts((count) => {
        const updated = count + 1;
        completedCountRef.current = updated;
        return updated;
      });
      correctCountRef.current += 1;
    } else {
      setAnswerState('wrong');
      setSelectedWrongId(cardId);
      if (preferences.autoReplayPrompts) setReplayToken((token) => token + 1);
    }
  }

  function nextQuestion() {
    if (completedPrompts >= ROUND_COUNT) {
      void finalize(true);
      return;
    }
    try {
      const choiceCount = preferences.simplifiedLearningMode ? 2 : preferences.choiceCount;
      const next = generateListenFindQuestion(cards, choiceCount, recentTargets.current);
      recentTargets.current = [...recentTargets.current, next.target.id].slice(-2);
      setQuestion(next);
      setQuestionNumber((number) => number + 1);
      setSelectedWrongId(null);
      setAnswerState('waiting');
      setReplayToken(0);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'A new question could not be prepared.');
    }
  }

  const target = question?.target;
  const needsTextFallback = (card: LearningCard) => !card.image_uri || preferences.showCardText;

  useEffect(() => {
    if (!target) return;
    let cancelled = false;
    markLearningCardPracticed(database, target.id).catch((cause: unknown) => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : 'The card practice time could not be saved.');
    });
    return () => { cancelled = true; };
  }, [database, target]);

  return (
    <>
      <Stack.Screen options={{ title: collectionName ? `${collectionName}: Listen & Find` : 'Listen & Find' }} />
      <Screen>
        <AppButton label={collectionId ? 'Back to collection' : 'Back to activities'} variant="text" onPress={() => router.back()} />
        <ScreenHeader
          eyebrow={collectionName ? `From ${collectionName}` : 'Listen & Find'}
          title="Which one?"
          subtitle="Listen to the word, then choose the matching card. Take your time."
        />
        {loading || preferencesLoading ? (
          <StateView kind="loading" title="Preparing activity" description="Getting your learning cards ready." />
        ) : error ? (
          <StateView kind="error" title="Activity paused" description={error} />
        ) : cards.length < 2 ? (
          <StateView
            kind="empty"
            title={favoritesOnly ? 'Choose a few favorites first' : 'Add a few cards first'}
            description={collectionId ? 'This collection needs at least two cards to offer a choice.' : favoritesOnly ? 'Listen & Find needs at least two favorite cards. Add favorites from card details.' : 'Listen & Find needs at least two learning cards to offer a choice.'}
            actionLabel={collectionId ? 'Back to collection' : 'Open library'}
            onAction={() => collectionId ? router.back() : router.replace('/library')}
          />
        ) : finished ? (
          <StateView
            kind="empty"
            title="Nice listening"
            description={`You completed ${completedPrompts} of ${ROUND_COUNT} questions.`}
            actionLabel="Done"
            onAction={() => router.back()}
          />
        ) : question && target ? (
          <>
            <Text style={styles.progress} accessibilityLiveRegion="polite">
              Question {questionNumber} of {ROUND_COUNT}
            </Text>
            <View style={styles.prompt}>
              <Text style={styles.promptText}>Listen for the word, then find it below.</Text>
              <SpeechButton
                key={`${questionNumber}-${target.id}`}
                text={target.label}
                language={preferences.speechLanguage}
                rate={preferences.speechRate}
                label="Hear the word"
                prominent
                autoPlayOnTextChange={preferences.autoPlayAudio}
                autoReplayToken={replayToken}
              />
            </View>
            <View style={styles.choices}>
              {question.choices.map((choice) => {
                const isWrongChoice = selectedWrongId === choice.id;
                const isCorrectChoice = answerState === 'correct' && choice.id === target.id;
                return (
                  <Pressable
                    key={choice.id}
                    accessibilityRole="button"
                    accessibilityLabel={choice.label}
                    accessibilityHint="Select this learning card as your answer"
                    accessibilityState={{ disabled: answerState === 'correct', selected: isCorrectChoice }}
                    disabled={answerState === 'correct'}
                    onPress={() => chooseAnswer(choice.id)}
                    style={({ pressed }) => [
                      styles.choice,
                      isWrongChoice && styles.wrongChoice,
                      isCorrectChoice && styles.correctChoice,
                      pressed && styles.pressed,
                    ]}
                  >
                    {choice.image_uri ? (
                      <Image source={{ uri: choice.image_uri }} style={styles.choiceImage} accessibilityLabel={`Photo for ${choice.label}`} />
                    ) : (
                      <View style={styles.noImage} accessible={false}><Text style={styles.noImageMark}>✦</Text></View>
                    )}
                    {needsTextFallback(choice) ? (
                      <Text style={[styles.choiceLabel, preferences.largeLearningText && styles.largeChoiceLabel]}>{choice.label}</Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
            <Text
              style={[
                styles.feedback,
                answerState === 'wrong' && styles.wrongFeedback,
                answerState === 'correct' && styles.correctFeedback,
              ]}
              accessibilityLiveRegion="polite"
              accessibilityRole="text"
            >
              {answerState === 'wrong'
                ? 'Not that one. Try another card, or listen again.'
                : answerState === 'correct'
                  ? 'That is it! Well done.'
                  : 'Choose the card that matches the word.'}
            </Text>
            {answerState === 'correct' ? (
              <AppButton
                label={completedPrompts >= ROUND_COUNT ? 'Finish activity' : 'Next word'}
                onPress={nextQuestion}
              />
            ) : null}
          </>
        ) : null}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  progress: { color: colors.secondaryInk, fontSize: 14, fontWeight: '600', marginBottom: 12, textAlign: 'center' },
  prompt: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 20, borderWidth: 1, gap: 14, padding: 16 },
  promptText: { color: colors.ink, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center', marginTop: 18 },
  choice: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 2, flexBasis: '46%', flexGrow: 1, maxWidth: '48%', minHeight: 150, overflow: 'hidden', padding: 9 },
  wrongChoice: { backgroundColor: colors.errorPale, borderColor: colors.errorDark },
  correctChoice: { backgroundColor: colors.tealPale, borderColor: colors.teal },
  pressed: { opacity: 0.78 },
  choiceImage: { aspectRatio: 1, borderRadius: 12, maxHeight: 145, width: '100%' },
  noImage: { alignItems: 'center', aspectRatio: 1, backgroundColor: colors.lavenderPale, borderRadius: 12, justifyContent: 'center', maxHeight: 145, width: '100%' },
  noImageMark: { color: colors.lavender, fontSize: 35 },
  choiceLabel: { color: colors.ink, fontSize: 15, fontWeight: '700', paddingTop: 8, textAlign: 'center' },
  largeChoiceLabel: { fontSize: 19, lineHeight: 25 },
  feedback: { color: colors.secondaryInk, fontSize: 15, lineHeight: 22, marginVertical: 18, textAlign: 'center' },
  wrongFeedback: { color: colors.errorDark, fontWeight: '600' },
  correctFeedback: { color: colors.tealDark, fontWeight: '700' },
});
