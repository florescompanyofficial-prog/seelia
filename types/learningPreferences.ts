export interface CaregiverPreferences {
  speechLanguage: string;
  speechRate: number;
  autoPlayAudio: boolean;
  autoReplayPrompts: boolean;
  reducedMotion: boolean;
  showCardText: boolean;
  choiceCount: 2 | 3 | 4;
  onboardingCompleted: boolean;
  simplifiedLearningMode: boolean;
  largeLearningText: boolean;
  playLearningPhrase: boolean;
}

export const defaultCaregiverPreferences: CaregiverPreferences = {
  speechLanguage: 'en-US',
  speechRate: 0.9,
  autoPlayAudio: false,
  autoReplayPrompts: true,
  reducedMotion: false,
  showCardText: true,
  choiceCount: 3,
  onboardingCompleted: false,
  simplifiedLearningMode: false,
  largeLearningText: false,
  playLearningPhrase: false,
};

function isCaregiverPreferences(input: unknown): input is CaregiverPreferences {
  if (!input || typeof input !== 'object') return false;
  const value = input as Record<string, unknown>;
  return typeof value.speechLanguage === 'string'
    && /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(value.speechLanguage)
    && typeof value.speechRate === 'number'
    && Number.isFinite(value.speechRate)
    && value.speechRate >= 0.7
    && value.speechRate <= 1.2
    && Math.round(value.speechRate * 10) === value.speechRate * 10
    && typeof value.autoPlayAudio === 'boolean'
    && typeof value.autoReplayPrompts === 'boolean'
    && typeof value.reducedMotion === 'boolean'
    && typeof value.showCardText === 'boolean'
    && (value.choiceCount === 2 || value.choiceCount === 3 || value.choiceCount === 4)
    && typeof value.onboardingCompleted === 'boolean'
    && typeof value.simplifiedLearningMode === 'boolean'
    && typeof value.largeLearningText === 'boolean'
    && typeof value.playLearningPhrase === 'boolean';
}

export function validateCaregiverPreferences(input: unknown): CaregiverPreferences {
  if (!input || typeof input !== 'object') throw new Error('Caregiver preferences are invalid.');
  if (!isCaregiverPreferences(input)) {
    throw new Error('One or more caregiver preferences are outside the supported range.');
  }
  return {
    speechLanguage: input.speechLanguage,
    speechRate: input.speechRate,
    autoPlayAudio: input.autoPlayAudio,
    autoReplayPrompts: input.autoReplayPrompts,
    reducedMotion: input.reducedMotion,
    showCardText: input.showCardText,
    choiceCount: input.choiceCount,
    onboardingCompleted: input.onboardingCompleted,
    simplifiedLearningMode: input.simplifiedLearningMode,
    largeLearningText: input.largeLearningText,
    playLearningPhrase: input.playLearningPhrase,
  };
}
