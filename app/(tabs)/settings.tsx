import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { InfoNotice } from '@/components/ui/InfoNotice';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StateView } from '@/components/ui/StateView';
import { useDatabase } from '@/database/DatabaseProvider';
import { clearActivityHistory, getActivityInsights } from '@/database/activityHistoryRepository';
import { saveCaregiverPreferences } from '@/database/caregiverPreferencesRepository';
import { getAvailableSpeechVoices } from '@/services/speechService';
import { useCaregiverPreferences } from '@/hooks/useCaregiverPreferences';
import { colors } from '@/theme/colors';
import type { ActivityInsights } from '@/types/activity';
import type { CaregiverPreferences } from '@/types/learningPreferences';

export default function SettingsScreen() {
  const database = useDatabase();
  const { preferences, setPreferences, loading, error, refresh } = useCaregiverPreferences();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [speechLanguages, setSpeechLanguages] = useState<string[]>([]);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [insights, setInsights] = useState<ActivityInsights | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadLanguages() {
      try {
        const voices = await getAvailableSpeechVoices();
        const languages = [...new Set(voices.map((voice) => voice.language).filter(Boolean))].sort();
        if (!cancelled) setSpeechLanguages(languages);
      } catch (cause) {
        if (!cancelled) {
          setVoiceError(cause instanceof Error ? cause.message : 'Available device voices could not be loaded.');
        }
      }
    }
    void loadLanguages();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    getActivityInsights(database)
      .then((result) => { if (!cancelled) setInsights(result); })
      .catch((cause: unknown) => {
        if (!cancelled) setSaveError(cause instanceof Error ? cause.message : 'Activity history could not be loaded.');
      });
    return () => { cancelled = true; };
  }, [database]);

  async function update(patch: Partial<CaregiverPreferences>) {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await saveCaregiverPreferences(database, { ...preferences, ...patch });
      setPreferences(updated);
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : 'The preference could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  function confirmClearHistory() {
    Alert.alert(
      'Clear activity history?',
      'This removes local session summaries only. Your learning cards and photos will not be deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear history',
          style: 'destructive',
          onPress: () => {
            void clearActivityHistory(database)
              .then(() => getActivityInsights(database))
              .then(setInsights)
              .catch((cause: unknown) => {
                setSaveError(cause instanceof Error ? cause.message : 'Activity history could not be cleared.');
              });
          },
        },
      ],
    );
  }

  return (
    <Screen>
      <ScreenHeader
        eyebrow="For caregivers"
        title="Settings"
        subtitle="Adjust speech and activity options stored privately on this device."
      />

      <InfoNotice
        title="Privacy & AI transparency"
        body="Learning cards, preferences, and short activity summaries stay local. Simulated examples never analyze or upload photos. Live recognition is off. If added later, only a caregiver-selected photo and the minimum request details would go through Seelia's secure backend to an AI provider; its suggested name or description could be wrong and must be reviewed. Each photo would require separate permission, clear disclosure, and defined retention/deletion controls. No advertising or tracking SDKs are used."
      />

      <Text style={styles.sectionTitle}>Caregiver tools</Text>
      <View style={styles.panel}>
        <Text style={styles.helper}>Learning information is shown separately from the child-facing activities.</Text>
        <AppButton label="Open caregiver dashboard" variant="secondary" onPress={() => router.push('/dashboard')} />
        <AppButton label="Manage learning collections" variant="secondary" onPress={() => router.push('/collections')} />
        <AppButton label="Review welcome and first-card guide" variant="text" onPress={() => router.push('/onboarding')} />
      </View>

      {loading ? <StateView kind="loading" title="Loading preferences" description="Reading settings saved on this device." /> : null}
      {error ? <StateView kind="error" title="Preferences unavailable" description={error} actionLabel="Try again" onAction={() => void refresh()} /> : null}
      {saveError ? <StateView kind="error" title="Settings could not be updated" description={saveError} /> : null}

      <Text style={styles.sectionTitle}>Speech</Text>
      <View style={styles.panel}>
        <Text style={styles.controlTitle}>Available device voice language</Text>
        <Text style={styles.helper}>Voice availability depends on your device and installed speech voices.</Text>
        {voiceError ? <Text style={styles.errorText} accessibilityRole="alert">{voiceError}</Text> : null}
        {speechLanguages.length === 0 && !voiceError ? (
          <Text style={styles.helper}>No installed voice languages were reported. The device may still provide a default voice.</Text>
        ) : null}
        <View style={styles.languageChoices}>
          {[...new Set([...speechLanguages, preferences.speechLanguage])].map((language) => (
            <Pressable
              key={language}
              accessibilityRole="radio"
              accessibilityState={{ checked: preferences.speechLanguage === language }}
              disabled={saving}
              onPress={() => void update({ speechLanguage: language })}
              style={[styles.languageOption, preferences.speechLanguage === language && styles.selectedOption]}
            >
              <Text style={[styles.languageText, preferences.speechLanguage === language && styles.selectedText]}>{language}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.rateRow}>
          <View style={styles.rateText}>
            <Text style={styles.controlTitle}>Speaking rate</Text>
            <Text style={styles.helper}>{preferences.speechRate.toFixed(1)}×</Text>
          </View>
          <AppButton
            label="Slower"
            variant="secondary"
            disabled={saving || preferences.speechRate <= 0.7}
            onPress={() => void update({ speechRate: Math.max(0.7, Number((preferences.speechRate - 0.1).toFixed(1))) })}
          />
          <AppButton
            label="Faster"
            variant="secondary"
            disabled={saving || preferences.speechRate >= 1.2}
            onPress={() => void update({ speechRate: Math.min(1.2, Number((preferences.speechRate + 0.1).toFixed(1))) })}
          />
        </View>
        <PreferenceSwitch title="Play words automatically" detail="Speak each new Listen & Find prompt and Explorer card." value={preferences.autoPlayAudio} disabled={saving} onChange={(value) => void update({ autoPlayAudio: value })} />
        <PreferenceSwitch title="Repeat after an incorrect choice" detail="Listen & Find repeats the word so it can be heard again." value={preferences.autoReplayPrompts} disabled={saving} onChange={(value) => void update({ autoReplayPrompts: value })} />
      </View>

      <Text style={styles.sectionTitle}>Activity options</Text>
      <View style={styles.panel}>
        <Text style={styles.controlTitle}>Listen & Find choices</Text>
        <View style={styles.choiceRow}>
          {([2, 3, 4] as const).map((choiceCount) => (
            <Pressable
              key={choiceCount}
              accessibilityRole="radio"
              accessibilityLabel={`${choiceCount} choices`}
              accessibilityState={{ checked: preferences.choiceCount === choiceCount }}
              disabled={saving}
              onPress={() => void update({ choiceCount })}
              style={[styles.choiceOption, preferences.choiceCount === choiceCount && styles.selectedOption]}
            >
              <Text style={[styles.languageText, preferences.choiceCount === choiceCount && styles.selectedText]}>{choiceCount}</Text>
            </Pressable>
          ))}
        </View>
        <PreferenceSwitch title="Show card labels" detail="Keep words visible under picture choices and Explorer cards." value={preferences.showCardText} disabled={saving} onChange={(value) => void update({ showCardText: value })} />
        <PreferenceSwitch title="Simplified learning mode" detail="Use two choices and reduce optional information in activities." value={preferences.simplifiedLearningMode} disabled={saving} onChange={(value) => void update({ simplifiedLearningMode: value })} />
        <PreferenceSwitch title="Larger learning text" detail="Increase card names and answer-label text in child-facing activities." value={preferences.largeLearningText} disabled={saving} onChange={(value) => void update({ largeLearningText: value })} />
        <PreferenceSwitch title="Speak learning phrases" detail="Add the saved caregiver-written phrase as an optional Explorer speech control." value={preferences.playLearningPhrase} disabled={saving} onChange={(value) => void update({ playLearningPhrase: value })} />
        {preferences.simplifiedLearningMode ? <Text style={styles.helper}>Simplified learning mode temporarily uses two choices. Your preferred choice count is kept for when the mode is turned off.</Text> : null}
        <PreferenceSwitch title="Reduce motion" detail="Seelia uses no decorative motion in these activities." value={preferences.reducedMotion} disabled={saving} onChange={(value) => void update({ reducedMotion: value })} />
      </View>

      <Text style={styles.sectionTitle}>Activity history</Text>
      <View style={styles.panel}>
        <Text style={styles.controlTitle}>{insights?.completedActivities ?? 0} completed activities</Text>
        <Text style={styles.helper}>{insights?.cardsExplored ?? 0} card views in Card Explorer. Only brief session totals are retained.</Text>
        <AppButton label="View activity history" variant="secondary" onPress={() => router.push('/history')} />
        <AppButton label="Clear activity history" variant="text" onPress={confirmClearHistory} />
      </View>

      <Text style={styles.disclaimer}>
        Seelia does not collect child profiles, health details, or individual incorrect answers. No legal compliance claim is made.
      </Text>
    </Screen>
  );
}

interface PreferenceSwitchProps {
  title: string;
  detail: string;
  value: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}

function PreferenceSwitch({ title, detail, value, disabled, onChange }: PreferenceSwitchProps) {
  return (
    <View style={styles.switchRow}>
      <View style={styles.switchCopy}>
        <Text style={styles.controlTitle}>{title}</Text>
        <Text style={styles.helper}>{detail}</Text>
      </View>
      <Switch
        accessibilityLabel={title}
        accessibilityHint={detail}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.lavender }}
        thumbColor={colors.white}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '700', marginBottom: 10, marginTop: 24 },
  panel: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 19, borderWidth: 1, gap: 14, padding: 16 },
  controlTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  helper: { color: colors.secondaryInk, fontSize: 13, lineHeight: 19, marginTop: 3 },
  errorText: { color: colors.errorDark, fontSize: 13, lineHeight: 19 },
  languageChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  languageOption: { alignItems: 'center', backgroundColor: colors.background, borderColor: colors.border, borderRadius: 14, borderWidth: 1, justifyContent: 'center', minHeight: 42, paddingHorizontal: 13 },
  selectedOption: { backgroundColor: colors.lavenderPale, borderColor: colors.lavender },
  languageText: { color: colors.secondaryInk, fontSize: 14, fontWeight: '600' },
  selectedText: { color: colors.lavenderDark },
  rateRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  rateText: { flex: 1 },
  switchRow: { alignItems: 'center', borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: 'row', gap: 12, paddingTop: 12 },
  switchCopy: { flex: 1 },
  choiceRow: { flexDirection: 'row', gap: 10 },
  choiceOption: { alignItems: 'center', backgroundColor: colors.background, borderColor: colors.border, borderRadius: 12, borderWidth: 1, justifyContent: 'center', minHeight: 46, minWidth: 58 },
  disclaimer: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 20 },
});
