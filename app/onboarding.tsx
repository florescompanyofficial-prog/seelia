import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { InfoNotice } from '@/components/ui/InfoNotice';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { useDatabase } from '@/database/DatabaseProvider';
import { getCaregiverPreferences, saveCaregiverPreferences } from '@/database/caregiverPreferencesRepository';
import { useCaregiverPreferences } from '@/hooks/useCaregiverPreferences';
import { colors } from '@/theme/colors';
import type { CaregiverPreferences } from '@/types/learningPreferences';

const onboardingSteps = [
  {
    title: 'A calm space to learn',
    body: 'Build a small library of familiar objects and explore each word together, at your own pace.',
  },
  {
    title: 'Start with what feels familiar',
    body: 'Your cards and preferences stay on this device. You can add a card from a photo or enter one by hand.',
  },
  {
    title: 'Choose a comfortable start',
    body: 'You can change these options at any time. They apply to the child-facing learning activities.',
  },
];

export default function OnboardingScreen() {
  const database = useDatabase();
  const { preferences, loading, error } = useCaregiverPreferences();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<CaregiverPreferences | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const currentPreferences = draft ?? preferences;

  async function finish(destination: 'home' | 'card') {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const base = draft ?? await getCaregiverPreferences(database);
      await saveCaregiverPreferences(database, { ...base, onboardingCompleted: true });
      router.replace(destination === 'card' ? '/card/new' : '/(tabs)');
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : 'Your setup could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  function changePreference(patch: Partial<CaregiverPreferences>) {
    setDraft({ ...currentPreferences, ...patch });
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Welcome to Seelia', headerShown: false }} />
      <Screen>
        {loading ? (
          <StateView kind="loading" title="Preparing your welcome" description="Loading your saved preferences." />
        ) : error ? (
          <StateView kind="error" title="Welcome is unavailable" description={error} />
        ) : (
          <>
            <Text style={styles.brand}>seelia</Text>
            <Text style={styles.stepLabel} accessibilityLiveRegion="polite">Getting started · {step + 1} of {onboardingSteps.length}</Text>
            <View style={styles.progressTrack} accessibilityLabel={`Step ${step + 1} of ${onboardingSteps.length}`}>
              <View style={[styles.progress, { width: `${((step + 1) / onboardingSteps.length) * 100}%` }]} />
            </View>
            <Text style={styles.title} accessibilityRole="header">{onboardingSteps[step]?.title}</Text>
            <Text style={styles.body}>{onboardingSteps[step]?.body}</Text>
            {step === 0 ? (
              <InfoNotice title="Made for shared moments" body="There is no timer or score. Pointing, looking, gestures, and speech are all ways to take part." />
            ) : null}
            {step === 1 ? (
              <InfoNotice title="Private by design" body="Seelia does not upload your photos. Recognition is a clearly labeled mock example only; real AI recognition is not enabled." />
            ) : null}
            {step === 2 ? (
              <View style={styles.options}>
                <Text style={styles.optionHeading}>Learning choices</Text>
                <View style={styles.choiceRow}>
                  {([2, 3, 4] as const).map((count) => (
                    <Pressable
                      key={count}
                      accessibilityRole="radio"
                      accessibilityLabel={`${count} choices`}
                      accessibilityState={{ checked: currentPreferences.choiceCount === count }}
                      onPress={() => changePreference({ choiceCount: count })}
                      style={[styles.choice, currentPreferences.choiceCount === count && styles.choiceSelected]}
                    >
                      <Text style={styles.choiceText}>{count}</Text>
                    </Pressable>
                  ))}
                </View>
                <OnboardingSwitch
                  title="Simplified learning mode"
                  detail="Use fewer choices and a quieter activity layout."
                  value={currentPreferences.simplifiedLearningMode}
                  onChange={(value) => changePreference({ simplifiedLearningMode: value })}
                />
                <OnboardingSwitch
                  title="Larger learning text"
                  detail="Increase the size of words and answer labels."
                  value={currentPreferences.largeLearningText}
                  onChange={(value) => changePreference({ largeLearningText: value })}
                />
              </View>
            ) : null}
            {saveError ? <StateView kind="error" title="Setup could not be saved" description={saveError} /> : null}
            <View style={styles.actions}>
              {step < onboardingSteps.length - 1 ? (
                <AppButton label={step === 0 ? 'Get started' : 'Continue'} onPress={() => setStep((value) => value + 1)} />
              ) : (
                <>
                  <AppButton label="Create a learning card" disabled={saving} onPress={() => void finish('card')} />
                  <AppButton label="Explore Seelia" variant="secondary" disabled={saving} onPress={() => void finish('home')} />
                </>
              )}
              {step > 0 ? <AppButton label="Back" variant="text" disabled={saving} onPress={() => setStep((value) => value - 1)} /> : null}
              <AppButton label="Skip setup" variant="text" disabled={saving} onPress={() => void finish('home')} />
            </View>
          </>
        )}
      </Screen>
    </>
  );
}

function OnboardingSwitch({
  title,
  detail,
  value,
  onChange,
}: {
  title: string;
  detail: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.switchRow}>
      <View style={styles.switchCopy}>
        <Text style={styles.optionHeading}>{title}</Text>
        <Text style={styles.optionDetail}>{detail}</Text>
      </View>
      <Switch accessibilityLabel={title} accessibilityHint={detail} value={value} onValueChange={onChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { color: colors.lavenderDark, fontSize: 28, fontWeight: '800', letterSpacing: 0.5 },
  stepLabel: { color: colors.muted, fontSize: 13, fontWeight: '600', marginTop: 34 },
  progressTrack: { backgroundColor: colors.lavenderPale, borderRadius: 5, height: 8, marginTop: 10, overflow: 'hidden' },
  progress: { backgroundColor: colors.lavender, borderRadius: 5, height: '100%' },
  title: { color: colors.ink, fontSize: 30, fontWeight: '700', lineHeight: 38, marginTop: 28 },
  body: { color: colors.secondaryInk, fontSize: 17, lineHeight: 26, marginBottom: 20, marginTop: 10 },
  options: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 18, borderWidth: 1, gap: 16, marginTop: 16, padding: 16 },
  optionHeading: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  optionDetail: { color: colors.secondaryInk, fontSize: 13, lineHeight: 19, marginTop: 4 },
  choiceRow: { flexDirection: 'row', gap: 10 },
  choice: { alignItems: 'center', backgroundColor: colors.background, borderColor: colors.border, borderRadius: 12, borderWidth: 1, justifyContent: 'center', minHeight: 48, minWidth: 60 },
  choiceSelected: { backgroundColor: colors.lavenderPale, borderColor: colors.lavender },
  choiceText: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  switchRow: { alignItems: 'center', borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: 'row', gap: 12, paddingTop: 12 },
  switchCopy: { flex: 1 },
  actions: { gap: 10, marginTop: 28 },
});
