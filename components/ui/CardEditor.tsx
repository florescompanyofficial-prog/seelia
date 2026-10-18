import { router } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { InfoNotice } from '@/components/ui/InfoNotice';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { useDatabase } from '@/database/DatabaseProvider';
import { useSelectedPhoto } from '@/hooks/SelectedPhotoContext';
import { createLearningCard, updateLearningCard } from '@/database/learningCardRepository';
import { deleteLearningCardImage, storeLearningCardImage } from '@/services/learningCardImages';
import { colors } from '@/theme/colors';
import type { LearningCard } from '@/types/learningCard';

interface CardEditorProps {
  existingCard?: LearningCard;
}

export function CardEditor({ existingCard }: CardEditorProps) {
  const database = useDatabase();
  const { setSelectedPhoto } = useSelectedPhoto();
  const [label, setLabel] = useState(existingCard?.label ?? '');
  const [category, setCategory] = useState(existingCard?.category ?? '');
  const [description, setDescription] = useState(existingCard?.description ?? '');
  const [learningPhrase, setLearningPhrase] = useState(existingCard?.learning_phrase ?? '');
  const [imageUri, setImageUri] = useState<string | null>(existingCard?.image_uri ?? null);
  const [pickedImage, setPickedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saving = useRef(false);

  async function chooseImage(source: 'camera' | 'library') {
    setError(null);
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setError(
            permission.canAskAgain
              ? 'Camera permission is needed to take a photo. You can still choose one from your library.'
              : 'Camera access is turned off for Seelia. Enable it in device settings, or choose a photo from your library.',
          );
          return;
        }
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.85 })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.85 });

      if (!result.canceled && result.assets[0]) {
        setPickedImage(result.assets[0]);
        setImageUri(result.assets[0].uri);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The photo picker could not be opened.');
    }
  }

  async function saveCard() {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError(null);
    let newlyStoredImage: string | null = null;

    try {
      let savedImageUri = imageUri;
      if (pickedImage) {
        newlyStoredImage = storeLearningCardImage(pickedImage.uri, randomUUID(), pickedImage.mimeType);
        savedImageUri = newlyStoredImage;
      }

      if (existingCard) {
        let didUpdate: boolean;
        try {
          didUpdate = await updateLearningCard(database, existingCard.id, {
            label,
            category,
            description: description || null,
            learning_phrase: learningPhrase || null,
            image_uri: savedImageUri,
          });
        } catch (cause) {
          if (newlyStoredImage) {
            try {
              deleteLearningCardImage(newlyStoredImage);
            } catch (cleanupError) {
              Alert.alert(
                'Photo cleanup needed',
                `The card was not updated, but its new photo could not be removed: ${
                  cleanupError instanceof Error ? cleanupError.message : 'Unknown file error.'
                }`,
              );
            }
          }
          throw cause;
        }
        if (!didUpdate) {
          if (newlyStoredImage) deleteLearningCardImage(newlyStoredImage);
          throw new Error('This learning card no longer exists.');
        }
        if (existingCard.image_uri && existingCard.image_uri !== savedImageUri) {
          try {
            deleteLearningCardImage(existingCard.image_uri);
          } catch (cause) {
            Alert.alert(
              'Changes saved',
              `The previous photo could not be removed: ${
                cause instanceof Error ? cause.message : 'Unknown file error.'
              }`,
            );
          }
        }
        router.back();
      } else {
        try {
          await createLearningCard(database, {
            label,
            category,
            description: description || null,
            learning_phrase: learningPhrase || null,
            image_uri: savedImageUri,
          });
        } catch (cause) {
          if (newlyStoredImage) {
            try {
              deleteLearningCardImage(newlyStoredImage);
            } catch (cleanupError) {
              Alert.alert(
                'Photo cleanup needed',
                `The card was not saved, but its photo could not be removed: ${
                  cleanupError instanceof Error ? cleanupError.message : 'Unknown file error.'
                }`,
              );
            }
          }
          throw cause;
        }
        router.replace('/library');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your learning card could not be saved.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <Screen>
      <View style={styles.topBar}>
        <AppButton label="Back" variant="text" onPress={() => router.back()} accessibilityHint="Returns to the previous screen" />
        <Text style={styles.topTitle}>{existingCard ? 'Edit card' : 'New learning card'}</Text>
        <View style={styles.topSpacer} />
      </View>

      <Text style={styles.heading}>{existingCard ? 'Update a familiar thing' : 'Add a familiar thing'}</Text>
      <Text style={styles.intro}>Choose a photo, then add a simple label. Your card and photo stay on this device.</Text>

      <View style={styles.photoFrame}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.photo} accessibilityLabel="Selected learning card photo" />
        ) : (
          <View style={styles.photoEmpty}>
            <Text style={styles.photoSymbol} accessible={false}>＋</Text>
            <Text style={styles.photoPrompt}>Add a photo (optional)</Text>
          </View>
        )}
      </View>
      <View style={styles.photoActions}>
        <AppButton label="Take photo" variant="secondary" onPress={() => void chooseImage('camera')} />
        <AppButton label="Choose photo" variant="secondary" onPress={() => void chooseImage('library')} />
      </View>
      {imageUri ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Remove selected photo"
          accessibilityHint="Removes the photo from this card"
          hitSlop={8}
          onPress={() => {
            setImageUri(null);
            setPickedImage(null);
          }}
          style={styles.removePhoto}
        >
          <Text style={styles.removePhotoText}>Remove photo</Text>
        </Pressable>
      ) : null}

      <InfoNotice title="Private by default" body="Seelia saves your chosen photo locally. It is not sent to an AI service or uploaded." />

      {!existingCard && imageUri ? (
        <View style={styles.recognitionAction}>
          <InfoNotice
            title="Optional simulated suggestion"
            body="The example suggestion does not analyze your photo. It stays on this device and never uploads your image."
          />
          <AppButton
            label="Review a simulated suggestion"
            variant="secondary"
            disabled={busy}
            onPress={() => {
              if (!imageUri) return;
              setSelectedPhoto({ uri: imageUri, mimeType: pickedImage?.mimeType ?? null });
              router.push('/review');
            }}
            accessibilityHint="Opens an optional caregiver review; no photo is uploaded"
          />
        </View>
      ) : null}

      {error ? (
        <StateView kind="error" title="Couldn't save this card" description={error} />
      ) : null}

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Text style={styles.fieldLabel}>Word or name <Text style={styles.required}>*</Text></Text>
        <TextInput
          accessibilityLabel="Word or name, required"
          autoCapitalize="sentences"
          editable={!busy}
          maxLength={80}
          onChangeText={setLabel}
          placeholder="For example, cup"
          placeholderTextColor={colors.muted}
          returnKeyType="next"
          style={styles.input}
          value={label}
        />

        <Text style={styles.fieldLabel}>Category</Text>
        <TextInput
          accessibilityLabel="Category"
          autoCapitalize="sentences"
          editable={!busy}
          maxLength={50}
          onChangeText={setCategory}
          placeholder="For example, Kitchen"
          placeholderTextColor={colors.muted}
          returnKeyType="next"
          style={styles.input}
          value={category}
        />

        <Text style={styles.fieldLabel}>A short description (optional)</Text>
        <TextInput
          accessibilityLabel="Short description, optional"
          editable={!busy}
          maxLength={280}
          multiline
          onChangeText={setDescription}
          placeholder="Add a few helpful words"
          placeholderTextColor={colors.muted}
          style={[styles.input, styles.multiline]}
          textAlignVertical="top"
          value={description}
        />

        <Text style={styles.fieldLabel}>Learning phrase (optional)</Text>
        <TextInput
          accessibilityLabel="Learning phrase, optional"
          editable={!busy}
          maxLength={160}
          onChangeText={setLearningPhrase}
          placeholder="For example, This is a cup."
          placeholderTextColor={colors.muted}
          style={styles.input}
          value={learningPhrase}
        />

        <AppButton
          label={busy ? 'Saving…' : existingCard ? 'Save changes' : 'Create learning card'}
          disabled={busy}
          onPress={() => void saveCard()}
          accessibilityHint="Saves this card and its photo on this device"
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18 },
  topTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  topSpacer: { width: 48 },
  heading: { color: colors.ink, fontSize: 26, fontWeight: '700', lineHeight: 32 },
  intro: { color: colors.secondaryInk, fontSize: 14, lineHeight: 21, marginTop: 6, marginBottom: 18 },
  photoFrame: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 22, borderWidth: 1, height: 220, justifyContent: 'center', overflow: 'hidden' },
  photo: { height: '100%', width: '100%' },
  photoEmpty: { alignItems: 'center', gap: 6 },
  photoSymbol: { color: colors.lavender, fontSize: 32, fontWeight: '400' },
  photoPrompt: { color: colors.secondaryInk, fontSize: 14 },
  photoActions: { flexDirection: 'row', gap: 10, marginTop: 12, marginBottom: 4 },
  recognitionAction: { gap: 10, marginTop: 14 },
  removePhoto: { alignSelf: 'center', minHeight: 40, justifyContent: 'center', paddingHorizontal: 10 },
  removePhotoText: { color: colors.lavenderDark, fontSize: 13, fontWeight: '600' },
  fieldLabel: { color: colors.ink, fontSize: 14, fontWeight: '700', marginBottom: 7, marginTop: 16 },
  required: { color: colors.lavenderDark },
  input: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1, color: colors.ink, fontSize: 16, minHeight: 50, paddingHorizontal: 14, paddingVertical: 12 },
  multiline: { minHeight: 96, marginBottom: 20 },
});
