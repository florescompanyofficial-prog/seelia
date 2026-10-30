import { describe, expect, it } from '@jest/globals';

import { getLearningRecommendations } from '@/services/learningCardRecommendations';
import type { ActivityInsights } from '@/types/activity';
import type { LearningCard } from '@/types/learningCard';

const cards: LearningCard[] = [
  {
    id: 'old-cup',
    label: 'Cup',
    category: 'Kitchen',
    description: null,
    learning_phrase: null,
    image_uri: null,
    is_favorite: 0,
    last_practiced_at: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'new-ball',
    label: 'Ball',
    category: 'Toys',
    description: null,
    learning_phrase: null,
    image_uri: null,
    is_favorite: 0,
    last_practiced_at: null,
    created_at: '2026-10-17T12:00:00.000Z',
    updated_at: '2026-10-17T12:00:00.000Z',
  },
  {
    id: 'old-book',
    label: 'Book',
    category: 'Home',
    description: null,
    learning_phrase: null,
    image_uri: null,
    is_favorite: 0,
    last_practiced_at: null,
    created_at: '2026-01-02T00:00:00.000Z',
    updated_at: '2026-01-02T00:00:00.000Z',
  },
];

const activity: ActivityInsights = {
  completedActivities: 0,
  totalSessions: 0,
  cardsExplored: 0,
  recentSessions: [],
};

describe('local learning recommendations', () => {
  it('ranks recent cards first and explains recommendations using saved data', () => {
    const result = getLearningRecommendations(cards, activity, Date.parse('2026-10-18T12:00:00.000Z'));

    expect(result.recommendations.map(({ card, reason }) => [card.id, reason])).toEqual([
      ['new-ball', 'Recently added'],
      ['old-book', 'Try another category'],
      ['old-cup', 'Try another category'],
    ]);
    expect(result.suggestedActivity).toBe('card_explorer');
  });

  it('returns an honest empty plan and supports a caregiver-selected limit', () => {
    expect(getLearningRecommendations([], null)).toEqual({ recommendations: [], suggestedActivity: null });
    expect(getLearningRecommendations(cards, { ...activity, totalSessions: 4 }, Date.parse('2026-10-18T12:00:00.000Z'), 1))
      .toMatchObject({ recommendations: [{ card: { id: 'new-ball' } }], suggestedActivity: 'listen_find' });
  });

  it('rejects unreasonable recommendation limits', () => {
    expect(() => getLearningRecommendations(cards, activity, Date.now(), 21)).toThrow();
  });
});
