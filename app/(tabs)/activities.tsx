import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { InfoNotice } from '@/components/ui/InfoNotice';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { colors } from '@/theme/colors';

export default function ActivitiesScreen() {
  return (
    <Screen>
      <ScreenHeader
        eyebrow="A gentle way to practice"
        title="Activities"
        subtitle="Choose a flexible way to explore familiar words together."
      />

      <View style={styles.activityCard}>
        <View style={styles.symbolBox} accessible={false}>
          <Text style={styles.symbol}>◉</Text>
        </View>
        <Text style={styles.title}>Card Explorer</Text>
        <Text style={styles.description}>Browse saved cards at your own pace and hear each word spoken by your device.</Text>
        <AppButton label="Explore cards" onPress={() => router.push('/explorer')} />
      </View>

      <View style={styles.activityCard}>
        <View style={[styles.symbolBox, styles.mintBox]} accessible={false}>
          <Text style={[styles.symbol, styles.mintSymbol]}>Aa</Text>
        </View>
        <Text style={styles.title}>Listen & Find</Text>
        <Text style={styles.description}>Listen to a familiar word and choose the matching card. There is no timer, and choices can be retried.</Text>
        <AppButton label="Play Listen & Find" onPress={() => router.push('/activity/listen-find')} />
      </View>

      <View style={styles.collectionCard}>
        <Text style={styles.title}>Practice with a collection</Text>
        <Text style={styles.description}>Choose a smaller group of familiar cards for a focused Explorer or Listen & Find session.</Text>
        <AppButton label="Manage collections" variant="secondary" onPress={() => router.push('/collections')} />
      </View>

      <InfoNotice
        title="Flexible, guided practice"
        body="Activities are optional and untimed. Choose a collection to focus on a few familiar words; a caregiver can support pointing, looking, gestures, or speech."
      />
      <Text style={styles.footer}>No child profile or personal response details are stored in activity history.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  activityCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 20, borderWidth: 1, gap: 11, marginBottom: 14, padding: 17 },
  collectionCard: { backgroundColor: colors.lavenderPale, borderColor: colors.lavender, borderRadius: 20, borderWidth: 1, gap: 11, marginBottom: 14, padding: 17 },
  symbolBox: { alignItems: 'center', backgroundColor: colors.lavenderPale, borderRadius: 15, height: 46, justifyContent: 'center', width: 46 },
  mintBox: { backgroundColor: colors.tealPale },
  symbol: { color: colors.lavenderDark, fontSize: 19, fontWeight: '700' },
  mintSymbol: { color: colors.tealDark },
  title: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  description: { color: colors.secondaryInk, fontSize: 14, lineHeight: 21 },
  footer: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 8 },
});
