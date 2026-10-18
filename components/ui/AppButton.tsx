import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '@/theme/colors';

type ButtonVariant = 'primary' | 'secondary' | 'text' | 'icon';

interface AppButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
}: AppButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text style={[styles.label, styles[`${variant}Label`]]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', borderRadius: 15, justifyContent: 'center', minHeight: 48, paddingHorizontal: 18 },
  primary: { backgroundColor: colors.lavender },
  secondary: { backgroundColor: colors.tealPale, borderColor: colors.teal, borderWidth: 1 },
  text: { backgroundColor: 'transparent', minHeight: 44, paddingHorizontal: 8 },
  icon: { backgroundColor: 'transparent', borderRadius: 16, height: 50, minHeight: 48, paddingHorizontal: 0, width: 50 },
  label: { color: colors.white, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  primaryLabel: { color: colors.white },
  secondaryLabel: { color: colors.tealDark },
  textLabel: { color: colors.lavenderDark },
  iconLabel: { color: colors.lavenderDark, fontSize: 24, lineHeight: 28 },
  disabled: { opacity: 0.58 },
  pressed: { opacity: 0.78 },
});
