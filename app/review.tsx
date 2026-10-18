import { randomUUID } from 'expo-crypto';
import { router, Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { acceptReviewedSuggestion, recognizeWithTimeout, type RecognitionResponse } from '@/ai/recognition';
import { mockRecognitionService } from '@/ai/mockRecognitionService';
import { createLearningCardFromApproval, runApprovalOnce } from '@/ai/learningCardApproval';
import { AppButton } from '@/components/ui/AppButton';
import { InfoNotice } from '@/components/ui/InfoNotice';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SpeechButton } from '@/components/ui/SpeechButton';
import { StateView } from '@/components/ui/StateView';
import { useDatabase } from '@/database/DatabaseProvider';
import { useSelectedPhoto } from '@/hooks/SelectedPhotoContext';
import { deleteLearningCardImage, isLocalLearningCardImageAvailable, storeLearningCardImage } from '@/services/learningCardImages';
import { colors } from '@/theme/colors';
import { useCaregiverPreferences } from '@/hooks/useCaregiverPreferences';

export default function AIReviewScreen() {
  const { selectedPhoto, clearSelectedPhoto } = useSelectedPhoto();
  const imageUri = selectedPhoto?.uri ?? '';
  const mimeType = selectedPhoto?.mimeType ?? null;
  const database = useDatabase();
  const { preferences } = useCaregiverPreferences();
  const [understandsSimulation, setUnderstandsSimulation] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [approvalSubmitted, setApprovalSubmitted] = useState(false);
  const [response, setResponse] = useState<RecognitionResponse | null>(null);
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [learningPhrase, setLearningPhrase] = useState('');
  const [error, setError] = useState<string | null>(null);
  const requestController = useRef<AbortController | null>(null);
  const saveStarted = useRef(false);
  const screenMounted = useRef(true);

  useEffect(() => {
    screenMounted.current = true;
    return () => {
      screenMounted.current = false;
      requestController.current?.abort();
      clearSelectedPhoto();
    };
  }, [clearSelectedPhoto]);

  async function requestSuggestion() {
    if (processing || requestController.current || !understandsSimulation) return;
    setError(null);
    if (!imageUri || !isLocalLearningCardImageAvailable(imageUri)) {
      setError('This photo is no longer available. Return to the card form and choose it again.');
      return;
    }
    const controller = new AbortController();
    requestController.current = controller;
    setProcessing(true);
    try {
      const nextResponse = await recognizeWithTimeout(mockRecognitionService, { imageUri, signal: controller.signal });
      if (controller.signal.aborted || !screenMounted.current) return;
      setResponse(nextResponse);
      setLabel(nextResponse.suggestion.label);
      setCategory(nextResponse.suggestion.category ?? '');
      setDescription(nextResponse.suggestion.description ?? '');
      setLearningPhrase(`This is ${nextResponse.suggestion.label}.`);
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(cause instanceof Error ? cause.message : 'The example suggestion could not be prepared.');
      }
    } finally {
      if (requestController.current === controller) requestController.current = null;
      if (screenMounted.current) setProcessing(false);
    }
  }

  async function approveAndSave() {
    if (saveStarted.current || saving || !response || response.mode !== 'mock') return;
    setSaving(true);
    setError(null);
    try {
      await runApprovalOnce(saveStarted, async () => {
        setApprovalSubmitted(true);
        let storedPhoto: string | null = null;
        let cardCreated = false;
        try {
          const approved = acceptReviewedSuggestion(
            { label, category, description },
            true,
          );
          if (learningPhrase.trim().length > 160) {
            throw new Error('Learning phrase must be 160 characters or fewer.');
          }
          if (!isLocalLearningCardImageAvailable(imageUri)) {
            throw new Error('This photo is no longer available. Return and choose it again.');
          }
          storedPhoto = storeLearningCardImage(imageUri, randomUUID(), mimeType);
          const card = await createLearningCardFromApproval(database, approved, {
            category: approved.category ?? '',
            description: approved.description ?? null,
            learningPhrase: learningPhrase || null,
            imageUri: storedPhoto,
          });
          cardCreated = true;
          router.replace({ pathname: '/card/[id]', params: { id: card.id } });
        } catch (cause) {
          let cleanupFailed = false;
          if (storedPhoto && !cardCreated) {
            try {
              deleteLearningCardImage(storedPhoto);
            } catch {
              cleanupFailed = true;
            }
          }
          if (cardCreated) {
            setError('The card was saved, but it could not be opened. Find it in your learning library.');
          } else {
            setApprovalSubmitted(false);
            const message = cause instanceof Error ? cause.message : 'The approved learning card could not be saved.';
            setError(cleanupFailed ? `${message} A private photo copy also needs cleanup.` : message);
          }
        }
      });
    } finally {
      setSaving(false);
    }
  }

  const canRequest = understandsSimulation && !processing && !!imageUri;

  return (
    <>
      <Stack.Screen options={{ title: 'Caregiver review', presentation: 'modal' }} />
      <Screen>
        <AppButton label="Back to card form" variant="text" disabled={processing || saving} onPress={() => router.back()} />
        <ScreenHeader
          eyebrow="Caregiver review"
          title="Review a suggestion"
          subtitle="You decide what to save. Edit any field, or return to manual card entry."
        />

        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.photo} accessibilityLabel="Photo selected by the caregiver" />
        ) : (
          <StateView kind="error" title="Photo unavailable" description="Return to the card form and choose a photo before requesting a suggestion." />
        )}

        <InfoNotice
          title="Simulated example only"
          body="This mock does not analyze the photo. The example name is not a prediction. The image stays on this device and is never uploaded. Live recognition is unavailable."
        />

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: understandsSimulation, disabled: processing || saving }}
          disabled={processing || saving}
          onPress={() => setUnderstandsSimulation((checked) => !checked)}
          style={styles.acknowledgement}
        >
          <View style={[styles.checkbox, understandsSimulation && styles.checkboxChecked]}>
            {understandsSimulation ? <Text style={styles.checkboxMark}>✓</Text> : null}
          </View>
          <Text style={styles.acknowledgementText}>
            I understand this is only a simulated example and my photo will not be analyzed or uploaded.
          </Text>
        </Pressable>

        {error ? <StateView kind="error" title="Suggestion or save unavailable" description={error} actionLabel={!response ? 'Try again' : undefined} onAction={!response ? () => void requestSuggestion() : undefined} /> : null}

        {!response ? (
          <View style={styles.requestActions}>
            <AppButton
              label={processing ? 'Preparing example…' : 'Show simulated example'}
              disabled={!canRequest}
              onPress={() => void requestSuggestion()}
              accessibilityHint="Creates a generic example only; does not inspect or upload your photo"
            />
            <AppButton label="Continue with manual entry" variant="secondary" disabled={processing || saving} onPress={() => router.back()} />
          </View>
        ) : (
          <>
            <View style={styles.mockBadge} accessibilityRole="text">
              <Text style={styles.mockBadgeText}>SIMULATED — NOT IMAGE ANALYSIS</Text>
            </View>
            <Text style={styles.fieldLabel}>Suggested object name <Text style={styles.required}>*</Text></Text>
            <TextInput
              accessibilityLabel="Suggested object name, editable"
              autoCapitalize="sentences"
              editable={!saving}
              maxLength={80}
              onChangeText={(value) => {
                setLabel(value);
                setLearningPhrase(`This is ${value}.`);
              }}
              placeholder="Add the familiar word"
              placeholderTextColor={colors.muted}
              style={styles.input}
              value={label}
            />
            <Text style={styles.fieldLabel}>Category (optional)</Text>
            <TextInput
              accessibilityLabel="Category, editable"
              autoCapitalize="sentences"
              editable={!saving}
              maxLength={50}
              onChangeText={setCategory}
              placeholder="For example, Kitchen"
              placeholderTextColor={colors.muted}
              style={styles.input}
              value={category}
            />
            <Text style={styles.fieldLabel}>Description (optional)</Text>
            <TextInput
              accessibilityLabel="Description, editable"
              editable={!saving}
              maxLength={280}
              multiline
              onChangeText={setDescription}
              placeholder="Only add details you know are accurate"
              placeholderTextColor={colors.muted}
              style={[styles.input, styles.multiline]}
              textAlignVertical="top"
              value={description}
            />
            <Text style={styles.fieldLabel}>Learning phrase (optional)</Text>
            <TextInput
              accessibilityLabel="Learning phrase, editable"
              editable={!saving}
              maxLength={160}
              onChangeText={setLearningPhrase}
              placeholder="For example, This is a cup."
              placeholderTextColor={colors.muted}
              style={styles.input}
              value={learningPhrase}
            />
            {label.trim() ? (
              <View style={styles.speech}>
                <SpeechButton
                  text={label.trim()}
                  language={preferences.speechLanguage}
                  rate={preferences.speechRate}
                  label="Preview spoken word"
                />
              </View>
            ) : null}
            <View style={styles.approvalActions}>
              <AppButton
                label={saving ? 'Saving approved card…' : 'Approve & save card'}
                disabled={saving || approvalSubmitted || !label.trim()}
                onPress={() => void approveAndSave()}
                accessibilityHint="Explicitly approves your edited fields and saves the photo as a local learning card"
              />
              <AppButton label="Use manual entry instead" variant="text" disabled={saving} onPress={() => router.back()} />
            </View>
          </>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  photo: { aspectRatio: 1, backgroundColor: colors.lavenderPale, borderRadius: 22, maxHeight: 360, width: '100%' },
  acknowledgement: { alignItems: 'center', flexDirection: 'row', gap: 12, marginVertical: 14, minHeight: 58 },
  checkbox: { alignItems: 'center', borderColor: colors.lavender, borderRadius: 7, borderWidth: 2, height: 27, justifyContent: 'center', width: 27 },
  checkboxChecked: { backgroundColor: colors.lavender },
  checkboxMark: { color: colors.white, fontSize: 18, fontWeight: '700' },
  acknowledgementText: { color: colors.secondaryInk, flex: 1, fontSize: 14, lineHeight: 20 },
  requestActions: { gap: 10 },
  mockBadge: { alignSelf: 'flex-start', backgroundColor: colors.lavenderPale, borderRadius: 12, marginTop: 18, paddingHorizontal: 11, paddingVertical: 8 },
  mockBadgeText: { color: colors.lavenderDark, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  fieldLabel: { color: colors.ink, fontSize: 14, fontWeight: '700', marginBottom: 7, marginTop: 16 },
  required: { color: colors.lavenderDark },
  input: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, color: colors.ink, fontSize: 16, minHeight: 50, paddingHorizontal: 14, paddingVertical: 12 },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  speech: { marginTop: 16 },
  approvalActions: { gap: 6, marginTop: 20 },
});
