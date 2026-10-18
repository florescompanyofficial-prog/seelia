import { describe, expect, it } from '@jest/globals';

import { defaultCaregiverPreferences, validateCaregiverPreferences } from '@/types/learningPreferences';

describe('caregiver preference validation', () => {
  it('accepts defaults and valid settings', () => {
    expect(validateCaregiverPreferences(defaultCaregiverPreferences)).toEqual(defaultCaregiverPreferences);
    expect(validateCaregiverPreferences({ ...defaultCaregiverPreferences, speechRate: 1.2, choiceCount: 4 })).toMatchObject({
      speechRate: 1.2,
      choiceCount: 4,
    });
  });

  it('rejects invalid languages, speech rates, and choice counts', () => {
    expect(() => validateCaregiverPreferences({ ...defaultCaregiverPreferences, speechLanguage: 'not a locale' })).toThrow();
    expect(() => validateCaregiverPreferences({ ...defaultCaregiverPreferences, speechRate: 1.25 })).toThrow();
    expect(() => validateCaregiverPreferences({ ...defaultCaregiverPreferences, choiceCount: 5 })).toThrow();
  });
});
