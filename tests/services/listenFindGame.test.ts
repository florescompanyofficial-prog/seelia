import { describe, expect, it } from '@jest/globals';

import { evaluateListenFindAnswer, generateListenFindQuestion } from '@/services/listenFindGame';
import type { LearningCard } from '@/types/learningCard';

const cards: LearningCard[] = ['cup', 'ball', 'shoe', 'book'].map((label) => ({
  id: label,
  label,
  category: 'Everyday',
  description: null,
  learning_phrase: null,
  image_uri: null,
  is_favorite: 0,
  last_practiced_at: null,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
}));

describe('Listen & Find question logic', () => {
  it('creates distinct choices and excludes recent targets when possible', () => {
    const question = generateListenFindQuestion(cards, 3, ['cup', 'ball'], () => 0);

    expect(question.target.id).not.toBe('cup');
    expect(question.target.id).not.toBe('ball');
    expect(question.choices).toHaveLength(3);
    expect(new Set(question.choices.map((card) => card.id)).size).toBe(3);
    expect(question.choices.map((card) => card.id)).toContain(question.target.id);
  });

  it('limits the number of choices to the saved cards and validates the answer', () => {
    const question = generateListenFindQuestion(cards.slice(0, 2), 4, [], () => 0.5);

    expect(question.choices).toHaveLength(2);
    expect(evaluateListenFindAnswer(question.target.id, question.target.id)).toBe('correct');
    expect(evaluateListenFindAnswer(question.target.id, question.choices.find((card) => card.id !== question.target.id)!.id)).toBe('incorrect');
  });

  it('requires at least two cards and supported choice counts', () => {
    expect(() => generateListenFindQuestion(cards.slice(0, 1), 2)).toThrow('At least two');
    expect(() => generateListenFindQuestion(cards, 1)).toThrow('between two and four');
  });
});
