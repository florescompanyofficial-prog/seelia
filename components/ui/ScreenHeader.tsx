import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  compact?: boolean;
}

export function ScreenHeader({ title, subtitle, eyebrow, compact = false }: ScreenHeaderProps) {
  return (
    <View style={compact ? styles.compact : styles.header}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={compact ? styles.compactTitle : styles.title}>{title}</Text>
      {subtitle ? <Text style={compact ? styles.compactSubtitle : styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 22 },
  compact: {},
  eyebrow: { color: colors.lavenderDark, fontSize: 11, fontWeight: '700', letterSpacing: 0.9, marginBottom: 8, textTransform: 'uppercase' },
  title: { color: colors.ink, fontSize: 29, fontWeight: '700', letterSpacing: -0.4, lineHeight: 36 },
  subtitle: { color: colors.secondaryInk, fontSize: 15, lineHeight: 22, marginTop: 7, maxWidth: 520 },
  compactTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  compactSubtitle: { color: colors.secondaryInk, fontSize: 12, lineHeight: 17, marginTop: 3 },
});
