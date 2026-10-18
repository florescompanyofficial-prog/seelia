import { StyleSheet, Text, View } from 'react-native';

import { InfoNotice } from '@/components/ui/InfoNotice';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { colors } from '@/theme/colors';

const plannedPreferences = ['Learning preferences', 'Card display options', 'Audio and accessibility'];

export default function SettingsScreen() {
  return (
    <Screen>
      <ScreenHeader
        eyebrow="For caregivers"
        title="Settings"
        subtitle="A clear view of what is available now and what is still being built."
      />

      <InfoNotice
        title="Caregiver preferences are coming later"
        body="The options below are not interactive yet. Seelia does not create child profiles or collect personal learning or health information."
      />

      <View style={styles.preferenceList}>
        {plannedPreferences.map((preference) => (
          <View key={preference} style={styles.preference}>
            <Text style={styles.preferenceTitle}>{preference}</Text>
            <Text style={styles.status}>COMING SOON</Text>
          </View>
        ))}
      </View>

      <View style={styles.privacyCard}>
        <Text style={styles.privacyTitle}>Privacy & AI transparency</Text>
        <Text style={styles.privacyText}>
          Cards are stored locally on this device. This version has no AI connection and does not upload images or use advertising or tracking SDKs.
        </Text>
        <Text style={styles.privacyText}>
          Future AI features will need caregiver-controlled consent, clear explanations before any image sharing, and a secure backend. No legal compliance claim is made.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  preferenceList: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, marginTop: 22, overflow: 'hidden' },
  preference: { alignItems: 'center', borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row', justifyContent: 'space-between', minHeight: 58, paddingHorizontal: 16 },
  preferenceTitle: { color: colors.ink, flex: 1, fontSize: 14, fontWeight: '600', marginRight: 8 },
  status: { color: colors.muted, fontSize: 9, fontWeight: '700', letterSpacing: 0.6 },
  privacyCard: { backgroundColor: colors.tealPale, borderRadius: 20, marginTop: 22, padding: 18 },
  privacyTitle: { color: colors.tealDark, fontSize: 16, fontWeight: '700', marginBottom: 10 },
  privacyText: { color: colors.secondaryInk, fontSize: 13, lineHeight: 20, marginBottom: 10 },
});
