import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';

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
  notice: { backgroundColor: colors.skyPale, borderRadius: 18, flexDirection: 'row', gap: 12, marginBottom: 20, padding: 16 },
  indicator: { backgroundColor: colors.sky, borderRadius: 3, width: 4 },
  copy: { flex: 1 },
  title: { color: colors.ink, fontSize: 14, fontWeight: '700', marginBottom: 5 },
  body: { color: colors.secondaryInk, fontSize: 13, lineHeight: 19 },
});
