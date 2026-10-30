import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { radii, spacing, typography } from '@/theme/tokens';

interface InfoNoticeProps {
  title: string;
  body: string;
}

export function InfoNotice({ title, body }: InfoNoticeProps) {
  return (
    <View style={styles.notice} accessibilityRole="summary">
      <View style={styles.indicator} />
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.body}>{body}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { backgroundColor: colors.skyPale, borderRadius: radii.card, flexDirection: 'row', gap: spacing.md, marginBottom: spacing.xl, padding: spacing.lg },
  indicator: { backgroundColor: colors.sky, borderRadius: 3, width: 4 },
  copy: { flex: 1 },
  title: { color: colors.ink, fontSize: typography.button, fontWeight: '700', marginBottom: 5 },
  body: { color: colors.secondaryInk, fontSize: typography.caption, lineHeight: 19 },
});
