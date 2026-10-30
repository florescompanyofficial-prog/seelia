import { router, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { InfoNotice } from '@/components/ui/InfoNotice';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { colors } from '@/theme/colors';

const topics = [
  {
    title: 'Create a learning card',
    body: 'In Library, choose Create a card. Add a familiar word and, if you choose, a photo. Review the details before saving.',
  },
  {
    title: 'Organize cards',
    body: 'Use categories and collections to group cards. Favorites are saved locally and can be filtered in your library.',
  },
  {
    title: 'Explore and play',
    body: 'Card Explorer speaks saved words. Listen & Find offers untimed choices using your local cards. Activities can be stopped at any time.',
  },
  {
    title: 'Privacy and recognition',
    body: 'Photos and learning data stay in this app on this device. Recognition examples are deterministic simulations: no photo analysis, network upload, or live AI provider is enabled.',
  },
  {
    title: 'Manage or delete data',
    body: 'Settings lets you clear activity history while keeping cards, or permanently delete cards, photos, collections, and activity summaries after confirmation.',
  },
];

export default function HelpScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'How Seelia works' }} />
      <Screen>
        <AppButton label="Back to Settings" variant="text" onPress={() => router.back()} />
        <ScreenHeader
          eyebrow="Caregiver guide"
          title="How Seelia works"
          subtitle="A quick guide to cards, activities, privacy, and managing information saved on this device."
        />
        {topics.map((topic) => (
          <View key={topic.title} style={styles.topic}>
            <Text style={styles.title}>{topic.title}</Text>
            <Text style={styles.body}>{topic.body}</Text>
          </View>
        ))}
        <InfoNotice title="Caregiver choice comes first" body="Only save a card after reviewing it. Adding an image is optional, and images are never sent for recognition." />
        <AppButton label="Open your library" onPress={() => router.push('/library')} />
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  topic: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, marginBottom: 12, padding: 16 },
  title: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  body: { color: colors.secondaryInk, fontSize: 14, lineHeight: 21, marginTop: 6 },
});
