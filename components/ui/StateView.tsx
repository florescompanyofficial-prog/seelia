import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { colors } from '@/theme/colors';
import { radii, spacing, typography } from '@/theme/tokens';

type StateKind = 'loading' | 'empty' | 'error';

interface StateViewProps {
  kind: StateKind;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function StateView({ kind, title, description, actionLabel, onAction }: StateViewProps) {
  return (
    <View
      style={styles.container}
      accessibilityRole="summary"
      accessibilityLiveRegion={kind === 'loading' ? 'polite' : undefined}
    >
      {kind === 'loading' ? (
        <ActivityIndicator color={colors.lavender} size="large" accessibilityLabel="Loading" />
      ) : (
        <View style={[styles.mark, kind === 'error' && styles.errorMark]}>
          <Text style={styles.markText}>{kind === 'error' ? '!' : '✦'}</Text>
        </View>
      )}
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      {actionLabel && onAction ? <AppButton label={actionLabel} onPress={onAction} variant="secondary" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radii.panel, borderWidth: 1, marginBottom: spacing.xl, padding: 22 },
  mark: { alignItems: 'center', backgroundColor: colors.lavenderPale, borderRadius: 19, height: 42, justifyContent: 'center', marginBottom: 12, width: 42 },
  errorMark: { backgroundColor: colors.errorPale },
  markText: { color: colors.lavenderDark, fontSize: 21, fontWeight: '700' },
  title: { color: colors.ink, fontSize: typography.body, fontWeight: '700', marginBottom: 6, textAlign: 'center' },
  description: { color: colors.secondaryInk, fontSize: typography.caption, lineHeight: 19, marginBottom: 14, textAlign: 'center' },
});
