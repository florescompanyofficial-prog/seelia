import type { LearningCardDatabase } from '@/database/databaseTypes';
import { defaultCaregiverPreferences, validateCaregiverPreferences, type CaregiverPreferences } from '@/types/learningPreferences';

interface PreferencesRow {
  speech_language: string;
  speech_rate: number;
  auto_play_audio: number;
  auto_replay_prompts: number;
  reduced_motion: number;
  show_card_text: number;
  choice_count: number;
  onboarding_completed: number;
  simplified_learning_mode: number;
  large_learning_text: number;
  play_learning_phrase: number;
}

function rowToPreferences(row: PreferencesRow): CaregiverPreferences {
  return validateCaregiverPreferences({
    speechLanguage: row.speech_language,
    speechRate: row.speech_rate,
    autoPlayAudio: row.auto_play_audio === 1,
    autoReplayPrompts: row.auto_replay_prompts === 1,
    reducedMotion: row.reduced_motion === 1,
    showCardText: row.show_card_text === 1,
    choiceCount: row.choice_count,
    onboardingCompleted: row.onboarding_completed === 1,
    simplifiedLearningMode: row.simplified_learning_mode === 1,
    largeLearningText: row.large_learning_text === 1,
    playLearningPhrase: row.play_learning_phrase === 1,
  });
}

export async function getCaregiverPreferences(
  database: LearningCardDatabase,
): Promise<CaregiverPreferences> {
  const row = await database.getFirstAsync<PreferencesRow>(
    `SELECT speech_language, speech_rate, auto_play_audio, auto_replay_prompts,
            reduced_motion, show_card_text, choice_count, onboarding_completed,
            simplified_learning_mode, large_learning_text, play_learning_phrase
     FROM caregiver_preferences WHERE id = 1`,
  );
  return row ? rowToPreferences(row) : defaultCaregiverPreferences;
}

export async function saveCaregiverPreferences(
  database: LearningCardDatabase,
  input: CaregiverPreferences,
): Promise<CaregiverPreferences> {
  const preferences = validateCaregiverPreferences(input);
  await database.runAsync(
    `INSERT INTO caregiver_preferences
       (id, speech_language, speech_rate, auto_play_audio, auto_replay_prompts,
        reduced_motion, show_card_text, choice_count, onboarding_completed,
        simplified_learning_mode, large_learning_text, play_learning_phrase)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       speech_language = excluded.speech_language,
       speech_rate = excluded.speech_rate,
       auto_play_audio = excluded.auto_play_audio,
       auto_replay_prompts = excluded.auto_replay_prompts,
       reduced_motion = excluded.reduced_motion,
       show_card_text = excluded.show_card_text,
       choice_count = excluded.choice_count,
       onboarding_completed = excluded.onboarding_completed,
       simplified_learning_mode = excluded.simplified_learning_mode,
       large_learning_text = excluded.large_learning_text,
       play_learning_phrase = excluded.play_learning_phrase`,
    preferences.speechLanguage,
    preferences.speechRate,
    Number(preferences.autoPlayAudio),
    Number(preferences.autoReplayPrompts),
    Number(preferences.reducedMotion),
    Number(preferences.showCardText),
    preferences.choiceCount,
    Number(preferences.onboardingCompleted),
    Number(preferences.simplifiedLearningMode),
    Number(preferences.largeLearningText),
    Number(preferences.playLearningPhrase),
  );
  return preferences;
}
