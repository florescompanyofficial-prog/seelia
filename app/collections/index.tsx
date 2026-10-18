import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StateView } from '@/components/ui/StateView';
import { useDatabase } from '@/database/DatabaseProvider';
import { createCollection, getCollections } from '@/database/collectionRepository';
import { colors } from '@/theme/colors';
import type { LearningCollection } from '@/types/collection';

export default function CollectionsScreen() {
  const database = useDatabase();
  const [collections, setCollections] = useState<LearningCollection[]>([]);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setCollections(await getCollections(database));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Collections could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [database]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function addCollection() {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      await createCollection(database, name);
      setName('');
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The collection could not be created.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Collections' }} />
      <Screen>
        <AppButton label="Back" variant="text" onPress={() => router.back()} />
        <ScreenHeader
          eyebrow="Organize familiar words"
          title="Collections"
          subtitle="Group cards around people, places, routines, or whatever feels useful to your family."
        />
        <View style={styles.createPanel}>
          <Text style={styles.panelTitle}>Create a collection</Text>
          <TextInput
            accessibilityLabel="Collection name"
            accessibilityHint="Enter a short name, up to 60 characters."
            maxLength={60}
            value={name}
            onChangeText={setName}
            placeholder="For example, breakfast"
            placeholderTextColor={colors.muted}
            returnKeyType="done"
            onSubmitEditing={() => void addCollection()}
            style={styles.input}
          />
          <AppButton label="Create collection" disabled={saving || !name.trim()} onPress={() => void addCollection()} />
        </View>
        {error ? <StateView kind="error" title="Collections unavailable" description={error} actionLabel="Try again" onAction={() => void load()} /> : null}
        {loading ? (
          <StateView kind="loading" title="Loading collections" description="Reading your local groups." />
        ) : collections.length === 0 ? (
          <StateView kind="empty" title="Your collections start here" description="Create a collection, then choose which of your existing learning cards to include." />
        ) : (
          <View style={styles.list}>
            {collections.map((collection) => (
              <Pressable
                key={collection.id}
                accessibilityRole="button"
                accessibilityLabel={`${collection.name}, ${collection.card_count} ${collection.card_count === 1 ? 'card' : 'cards'}`}
                accessibilityHint="Open this collection to manage cards or start an activity."
                onPress={() => router.push({ pathname: '/collections/[id]', params: { id: collection.id } })}
                style={({ pressed }) => [styles.collection, pressed && styles.pressed]}
              >
                <Text style={styles.collectionName}>{collection.name}</Text>
                <Text style={styles.detail}>
                  {collection.card_count} {collection.card_count === 1 ? 'card' : 'cards'}
                  {collection.session_count > 0 ? ` · ${collection.session_count} ${collection.session_count === 1 ? 'session' : 'sessions'}` : ''}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  createPanel: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, gap: 12, marginBottom: 20, padding: 16 },
  panelTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  input: { backgroundColor: colors.background, borderColor: colors.border, borderRadius: 13, borderWidth: 1, color: colors.ink, fontSize: 16, minHeight: 50, paddingHorizontal: 14 },
  list: { gap: 10 },
  collection: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 17, borderWidth: 1, minHeight: 78, justifyContent: 'center', padding: 16 },
  collectionName: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  detail: { color: colors.secondaryInk, fontSize: 14, marginTop: 4 },
  pressed: { opacity: 0.78 },
});
