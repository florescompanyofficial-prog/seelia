import type { LearningCard } from '@/types/learningCard';

export function filterLearningCards(
  cards: LearningCard[],
  query: string,
  category: string | null,
  favoritesOnly = false,
  sortBy: 'recent' | 'name' | 'last_practiced' = 'recent',
): LearningCard[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filtered = cards.filter((card) => {
    const matchesCategory = category === null || card.category === category;
    const searchableText = `${card.label} ${card.category} ${card.description ?? ''}`.toLocaleLowerCase();
    return matchesCategory && (!favoritesOnly || card.is_favorite === 1)
      && (!normalizedQuery || searchableText.includes(normalizedQuery));
  });
  if (sortBy === 'name') return filtered.sort((a, b) => a.label.localeCompare(b.label));
  if (sortBy === 'last_practiced') {
    return filtered.sort((a, b) =>
      (b.last_practiced_at ?? '').localeCompare(a.last_practiced_at ?? '')
      || b.created_at.localeCompare(a.created_at));
  }
  return filtered.sort((a, b) => b.created_at.localeCompare(a.created_at));
}
