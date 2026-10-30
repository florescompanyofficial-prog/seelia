import { describe, expect, it } from '@jest/globals';

import { filterLearningCards } from '@/services/learningCardFilters';
import type { LearningCard } from '@/types/learningCard';

const cards: LearningCard[] = [
  {
    id: '1',
    label: 'Blue cup',
    category: 'Kitchen',
    description: 'A cup for water.',
    learning_phrase: null,
    image_uri: 'file:///cards/cup.jpg',
    is_favorite: 1,
    last_practiced_at: '2026-01-03T00:00:00.000Z',
    created_at: '2026-01-02T00:00:00.000Z',
    updated_at: '2026-01-02T00:00:00.000Z',
  },
  {
    id: '2',
    label: 'Red ball',
    category: 'Toys',
    description: null,
    learning_phrase: null,
    image_uri: null,
    is_favorite: 0,
    last_practiced_at: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  },
];

describe('learning card filters', () => {
  it('searches labels, categories, and descriptions without case sensitivity', () => {
    expect(filterLearningCards(cards, ' WATER ', null)).toEqual([cards[0]]);
    expect(filterLearningCards(cards, 'toys', null)).toEqual([cards[1]]);
  });

  it('combines text search with a selected category', () => {
    expect(filterLearningCards(cards, 'cup', 'Kitchen')).toEqual([cards[0]]);
    expect(filterLearningCards(cards, '', 'Kitchen')).toEqual([cards[0]]);
    expect(filterLearningCards(cards, 'ball', 'Kitchen')).toEqual([]);
  });

  it('filters favorites and sorts by name or last explored time', () => {
    expect(filterLearningCards(cards, '', null, true)).toEqual([cards[0]]);
    expect(filterLearningCards(cards, '', null, false, 'name').map((card) => card.label))
      .toEqual(['Blue cup', 'Red ball']);
    expect(filterLearningCards([...cards].reverse(), '', null, false, 'last_practiced')[0]).toEqual(cards[0]);
  });
});
