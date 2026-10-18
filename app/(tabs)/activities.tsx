import { StyleSheet, Text, View } from 'react-native';

import { InfoNotice } from '@/components/ui/InfoNotice';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { colors } from '@/theme/colors';

const plannedActivities = [
  { symbol: 'Aa', title: 'Words all around', description: 'Notice and name familiar things together.' },
  { symbol: '◉', title: 'Look, listen, learn', description: 'Explore visual cards with optional spoken words.' },
  { symbol: '♡', title: 'Share a choice', description: 'Make room for pointing, looking, gestures, or words.' },
];

export default function ActivitiesScreen() {
  return (
    <Screen>
      <ScreenHeader
        eyebrow="A gentle way to practice"
        title="Activities"
        subtitle="Small, flexible ideas for connecting words with the world around you."
      />
      <InfoNotice
        title="Activity tools are planned"
        body="These ideas are a preview. There are no playable activities or progress tracking in this version."
      />
      <View style={styles.list}>
        {plannedActivities.map((activity) => (
          <View key={activity.title} style={styles.activityCard}>
            <View style={styles.symbolBox} accessible={false}>
              <Text style={styles.symbol}>{activity.symbol}</Text>
            </View>
            <View style={styles.copy}>
              <Text style={styles.title}>{activity.title}</Text>
              <Text style={styles.description}>{activity.description}</Text>
            </View>
            <Text style={styles.badge}>PLANNED</Text>
          </View>
        ))}
      </View>
      <Text style={styles.footer}>
        Every child communicates in their own way. Planned activities are intended to welcome different ways of taking part.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12, marginTop: 22 },
  activityCard: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, flexDirection: 'row', gap: 13, padding: 15 },
  symbolBox: { alignItems: 'center', backgroundColor: colors.skyPale, borderRadius: 15, height: 46, justifyContent: 'center', width: 46 },
  symbol: { color: colors.skyDark, fontSize: 19, fontWeight: '700' },
  copy: { flex: 1 },
  title: { color: colors.ink, fontSize: 15, fontWeight: '700', marginBottom: 4 },
  description: { color: colors.secondaryInk, fontSize: 13, lineHeight: 19 },
  badge: { color: colors.lavenderDark, fontSize: 9, fontWeight: '700', letterSpacing: 0.7 },
  footer: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 22 },
});
