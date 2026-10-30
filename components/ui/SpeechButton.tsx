import { SymbolView } from 'expo-symbols';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSpeech } from '@/hooks/useSpeech';
import { colors } from '@/theme/colors';
import { radii, touchTargets } from '@/theme/tokens';

interface SpeechButtonProps {
  text: string;
  language: string;
  rate: number;
  label?: string;
  prominent?: boolean;
  autoPlayOnTextChange?: boolean;
  autoReplayToken?: number;
}

export function SpeechButton({
  text,
  language,
  rate,
  label = 'Listen',
  prominent = false,
  autoPlayOnTextChange = false,
  autoReplayToken = 0,
}: SpeechButtonProps) {
  const { speak, stop, state, error } = useSpeech({ language, rate });
  const speaking = state === 'speaking';
  const disabled = !text.trim();

  useEffect(() => {
    if ((autoPlayOnTextChange || autoReplayToken > 0) && text.trim()) speak(text);
  }, [autoPlayOnTextChange, autoReplayToken, speak, text]);

  return (
    <View style={styles.wrapper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${speaking ? 'Stop speaking' : label}${text ? `: ${text}` : ''}`}
        accessibilityHint={speaking ? 'Stops spoken audio' : 'Speaks the card name aloud using the device voice'}
        accessibilityState={{ disabled, busy: speaking }}
        disabled={disabled}
        onPress={() => {
          if (speaking) void stop();
          else speak(text);
        }}
        style={({ pressed }) => [
          styles.button,
          prominent ? styles.prominent : styles.standard,
          speaking && styles.active,
          disabled && styles.disabled,
          pressed && !disabled && styles.pressed,
        ]}
      >
        <SymbolView
          name={{ ios: speaking ? 'stop.fill' : 'speaker.wave.2.fill', android: speaking ? 'stop' : 'volume_up', web: speaking ? 'stop' : 'volume_up' }}
          tintColor={prominent ? colors.white : colors.lavender}
          size={prominent ? 23 : 20}
          style={styles.icon}
        />
        <Text style={[styles.buttonText, prominent && styles.prominentText]}>
          {speaking ? 'Speaking…' : label}
        </Text>
      </Pressable>
      {state === 'error' && error ? (
        <Text style={styles.error} accessibilityRole="alert">{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'stretch' },
  button: { alignItems: 'center', borderRadius: radii.card, flexDirection: 'row', gap: 10, justifyContent: 'center', minHeight: touchTargets.prominent, paddingHorizontal: 20 },
  standard: { backgroundColor: colors.lavenderPale, borderColor: colors.lavender, borderWidth: 1 },
  prominent: { backgroundColor: colors.lavender },
  active: { backgroundColor: colors.lavenderDark },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.78 },
  icon: { width: 24, height: 24 },
  buttonText: { color: colors.lavenderDark, fontSize: 16, fontWeight: '700' },
  prominentText: { color: colors.white, fontSize: 17 },
  error: { color: colors.errorDark, fontSize: 12, lineHeight: 18, marginTop: 8, textAlign: 'center' },
});
