import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Image, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { InfoNotice } from '@/components/ui/InfoNotice';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StateView } from '@/components/ui/StateView';
import { useDatabase } from '@/database/DatabaseProvider';
import { deleteLearningCard, getLearningCardById, setLearningCardFavorite } from '@/database/learningCardRepository';
import { useCaregiverPreferences } from '@/hooks/useCaregiverPreferences';
import { deleteLearningCardImage } from '@/services/learningCardImages';
import { colors } from '@/theme/colors';
import type { LearningCard } from '@/types/learningCard';
import { SpeechButton } from '@/components/ui/SpeechButton';

export default function LearningCardDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const database = useDatabase();
  const { preferences } = useCaregiverPreferences();
  const [card, setCard] = useState<LearningCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [savingFavorite, setSavingFavorite] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getLearningCardById(database, id);
      if (!result) {
        setError('This learning card may have been deleted.');
        setCard(null);
      } else {
        setCard(result);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'This learning card could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [database, id]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  async function removeCard() {
    if (!card) return;
    setDeleting(true);
    try {
      const removed = await deleteLearningCard(database, card.id);
      if (!removed) throw new Error('This learning card no longer exists.');
      try {
        deleteLearningCardImage(card.image_uri);
      } catch (cause) {
        Alert.alert(
          'Card deleted',
          `The card was deleted, but its saved photo could not be removed: ${
            cause instanceof Error ? cause.message : 'Unknown file error.'
          }`,
        );
      }
      router.replace('/library');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The card could not be deleted.');
    } finally {
      setDeleting(false);
    }
  }

  async function toggleFavorite() {
    if (!card || savingFavorite) return;
    setSavingFavorite(true);
    setError(null);
    try {
      const favorite = card.is_favorite !== 1;
      if (!await setLearningCardFavorite(database, card.id, favorite)) {
        throw new Error('This learning card no longer exists.');
      }
      setCard({ ...card, is_favorite: Number(favorite) });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The favorite could not be saved.');
    } finally {
      setSavingFavorite(false);
    }
  }

  function confirmDelete() {
    Alert.alert('Delete this card?', `“${card?.label ?? 'This learning card'}” will be removed from this device.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete card', style: 'destructive', onPress: () => void removeCard() },
    ]);
  }

  return (
    <>
      <Stack.Screen options={{ title: card?.label ?? 'Learning card' }} />
      <Screen>
        <AppButton label="Back to library" variant="text" onPress={() => router.back()} />
        {loading ? (
          <StateView kind="loading" title="Opening card" description="Loading this card from your device." />
        ) : error && !card ? (
          <StateView
            kind="error"
            title="Card unavailable"
            description={error}
            actionLabel="Back to library"
            onAction={() => router.replace('/library')}
          />
        ) : card ? (
          <>
            {card.image_uri ? (
              <Image source={{ uri: card.image_uri }} style={styles.photo} accessibilityLabel={`Photo of ${card.label}`} />
            ) : (
              <View style={styles.photoEmpty}>
                <Text style={styles.photoSymbol} accessible={false}>✦</Text>
                <Text style={styles.photoEmptyText}>No photo</Text>
              </View>
            )}
            <View style={styles.details}>
              <Text style={styles.category}>{card.category}</Text>
              <ScreenHeader title={card.label} />
              {card.description ? <Text style={styles.description}>{card.description}</Text> : null}
              {card.learning_phrase ? <Text style={styles.learningPhrase}>{card.learning_phrase}</Text> : null}
              {card.last_practiced_at ? (
                <Text style={styles.lastPracticed}>
                  Last explored {new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(card.last_practiced_at))}
                </Text>
              ) : null}
            </View>
            <AppButton
              label={savingFavorite ? 'Saving…' : card.is_favorite === 1 ? 'Remove from favorites' : 'Add to favorites'}
              variant="secondary"
              disabled={savingFavorite}
              onPress={() => void toggleFavorite()}
              accessibilityHint="Saves this card as a favorite on this device"
            />
            <View style={styles.speechButton}>
              <SpeechButton
                text={card.label}
                language={preferences.speechLanguage}
                rate={preferences.speechRate}
                label="Hear this word"
                prominent
              />
            </View>
            {card.learning_phrase ? (
              <View style={styles.speechButton}>
                <SpeechButton
                  text={card.learning_phrase}
                  language={preferences.speechLanguage}
                  rate={preferences.speechRate}
                  label="Hear the learning phrase"
                />
              </View>
            ) : null}
            {error ? <StateView kind="error" title="Card update issue" description={error} /> : null}
            <AppButton
              label="Edit card"
              onPress={() => router.push({ pathname: '/card/[id]/edit', params: { id: card.id } })}
              accessibilityHint="Edit this card's photo and details"
            />
            <View style={styles.deleteButton}>
              <AppButton
                label={deleting ? 'Deleting…' : 'Delete card'}
                variant="secondary"
                disabled={deleting}
                onPress={confirmDelete}
                accessibilityHint="Permanently removes this card from this device"
              />
            </View>
            <InfoNotice title="Saved on this device" body="This card and its photo remain private to this device. Seelia does not upload photos." />
          </>
        ) : null}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  photo: { backgroundColor: colors.lavenderPale, borderRadius: 22, height: 300, width: '100%' },
  photoEmpty: { alignItems: 'center', backgroundColor: colors.lavenderPale, borderRadius: 22, height: 230, justifyContent: 'center', width: '100%' },
  photoSymbol: { color: colors.lavender, fontSize: 42 },
  photoEmptyText: { color: colors.secondaryInk, fontSize: 14, marginTop: 6 },
  details: { marginTop: 20 },
  speechButton: { marginBottom: 18 },
  category: { color: colors.tealDark, fontSize: 13, fontWeight: '700', marginBottom: 5, textTransform: 'uppercase' },
  description: { color: colors.secondaryInk, fontSize: 16, lineHeight: 24, marginTop: -10, marginBottom: 20 },
  learningPhrase: { color: colors.ink, fontSize: 17, fontWeight: '600', lineHeight: 24, marginBottom: 16 },
  lastPracticed: { color: colors.muted, fontSize: 13, marginBottom: 16 },
  deleteButton: { marginTop: 10, marginBottom: 18 },
});
