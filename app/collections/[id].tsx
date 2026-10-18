import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StateView } from '@/components/ui/StateView';
import { useDatabase } from '@/database/DatabaseProvider';
import {
  addCardToCollection,
  deleteCollection,
  getCollectionById,
  getCollectionCards,
  renameCollection,
  removeCardFromCollection,
} from '@/database/collectionRepository';
import { getLearningCards } from '@/database/learningCardRepository';
import { colors } from '@/theme/colors';
import type { LearningCard } from '@/types/learningCard';
import type { LearningCollection } from '@/types/collection';

export default function CollectionDetailScreen() {
  const database = useDatabase();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const collectionId = typeof id === 'string' ? id : '';
  const [collection, setCollection] = useState<LearningCollection | null>(null);
  const [cards, setCards] = useState<LearningCard[]>([]);
  const [libraryCards, setLibraryCards] = useState<LearningCard[]>([]);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyCardId, setBusyCardId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const memberIds = useMemo(() => new Set(cards.map((card) => card.id)), [cards]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [found, members, allCards] = await Promise.all([
        getCollectionById(database, collectionId),
        getCollectionCards(database, collectionId),
        getLearningCards(database),
      ]);
      if (!found) {
        setCollection(null);
        setError('This collection no longer exists.');
        return;
      }
      setCollection(found);
      setName(found.name);
      setCards(members);
      setLibraryCards(allCards);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'This collection could not be opened.');
    } finally {
      setLoading(false);
    }
  }, [collectionId, database]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function toggleCard(cardId: string) {
    if (!collectionId || busyCardId) return;
    setBusyCardId(cardId);
    setError(null);
    try {
      if (memberIds.has(cardId)) await removeCardFromCollection(database, collectionId, cardId);
      else await addCardToCollection(database, collectionId, cardId);
      const [found, members] = await Promise.all([
        getCollectionById(database, collectionId),
        getCollectionCards(database, collectionId),
      ]);
      setCollection(found);
      setCards(members);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The card could not be updated.');
    } finally {
      setBusyCardId(null);
    }
  }

  async function saveName() {
    try {
      const renamed = await renameCollection(database, collectionId, name);
      if (!renamed) throw new Error('This collection no longer exists.');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The collection name could not be saved.');
    }
  }

  function confirmDelete() {
    Alert.alert(
      'Delete this collection?',
      'Only the collection and its card grouping will be removed. Your learning cards and photos will stay in your library.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete collection',
          style: 'destructive',
          onPress: () => {
            void deleteCollection(database, collectionId)
              .then((deleted) => {
                if (!deleted) throw new Error('This collection no longer exists.');
                router.replace('/collections');
              })
              .catch((cause: unknown) => {
                setError(cause instanceof Error ? cause.message : 'The collection could not be deleted.');
              });
          },
        },
      ],
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: collection?.name ?? 'Collection' }} />
      <Screen>
        <AppButton label="Back to collections" variant="text" onPress={() => router.back()} />
        {loading ? (
          <StateView kind="loading" title="Opening collection" description="Loading its cards from this device." />
        ) : error && !collection ? (
          <StateView kind="error" title="Collection unavailable" description={error} actionLabel="Try again" onAction={() => void load()} />
        ) : collection ? (
          <>
            <ScreenHeader
              eyebrow={`${collection.card_count} ${collection.card_count === 1 ? 'card' : 'cards'}`}
              title={collection.name}
              subtitle="Choose existing cards to create a focused learning set."
            />
            {error ? <StateView kind="error" title="Collection update failed" description={error} /> : null}
            <View style={styles.nameRow}>
              <TextInput
                accessibilityLabel="Edit collection name"
                maxLength={60}
                value={name}
                onChangeText={setName}
                style={styles.nameInput}
              />
              <AppButton label="Save name" variant="secondary" onPress={() => void saveName()} />
            </View>
            <View style={styles.sessionActions}>
              <AppButton
                label="Explore this collection"
                disabled={cards.length === 0}
                onPress={() => router.push({ pathname: '/explorer', params: { collectionId } })}
              />
              <AppButton
                label="Listen & Find with this collection"
                variant="secondary"
                disabled={cards.length < 2}
                onPress={() => router.push({ pathname: '/activity/listen-find', params: { collectionId } })}
              />
              {cards.length < 2 ? <Text style={styles.helper}>Add at least two cards to play Listen & Find.</Text> : null}
            </View>
            <Text style={styles.sectionTitle}>Your cards</Text>
            {libraryCards.length === 0 ? (
              <StateView kind="empty" title="No cards to add yet" description="Create a learning card first. Your collection will be ready when you return." actionLabel="Create a card" onAction={() => router.push('/card/new')} />
            ) : (
              <View style={styles.cardList}>
                {libraryCards.map((card) => {
                  const included = memberIds.has(card.id);
                  return (
                    <View key={card.id} style={styles.cardRow}>
                      <View style={styles.cardCopy}>
                        <Text style={styles.cardTitle}>{card.label}</Text>
                        <Text style={styles.helper}>{card.category}</Text>
                      </View>
                      <Pressable
                        accessibilityRole="checkbox"
                        accessibilityLabel={`${included ? 'Remove' : 'Add'} ${card.label} ${included ? 'from' : 'to'} collection`}
                        accessibilityState={{ checked: included, disabled: busyCardId === card.id }}
                        disabled={busyCardId === card.id}
                        onPress={() => void toggleCard(card.id)}
                        style={[styles.toggle, included && styles.selectedToggle]}
                      >
                        <Text style={[styles.toggleText, included && styles.selectedToggleText]}>{included ? 'Added' : 'Add'}</Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}
            <AppButton label="Delete collection" variant="text" onPress={confirmDelete} />
          </>
        ) : null}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  nameRow: { gap: 10 },
  nameInput: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 13, borderWidth: 1, color: colors.ink, fontSize: 17, minHeight: 50, paddingHorizontal: 14 },
  sessionActions: { backgroundColor: colors.lavenderPale, borderRadius: 18, gap: 10, marginTop: 18, padding: 14 },
  helper: { color: colors.secondaryInk, fontSize: 13, lineHeight: 19 },
  sectionTitle: { color: colors.ink, fontSize: 19, fontWeight: '700', marginBottom: 10, marginTop: 26 },
  cardList: { gap: 9 },
  cardRow: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 15, borderWidth: 1, flexDirection: 'row', gap: 12, justifyContent: 'space-between', minHeight: 74, paddingHorizontal: 14, paddingVertical: 10 },
  cardCopy: { flex: 1 },
  cardTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  toggle: { alignItems: 'center', backgroundColor: colors.background, borderColor: colors.border, borderRadius: 12, borderWidth: 1, justifyContent: 'center', minHeight: 44, minWidth: 72, paddingHorizontal: 10 },
  selectedToggle: { backgroundColor: colors.tealPale, borderColor: colors.teal },
  toggleText: { color: colors.secondaryInk, fontSize: 14, fontWeight: '700' },
  selectedToggleText: { color: colors.tealDark },
});
