import type { LearningCard } from '@/types/learningCard';

export function filterLearningCards(
  cards: LearningCard[],
  query: string,
  category: string | null,
): LearningCard[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  return cards.filter((card) => {
    const matchesCategory = category === null || card.category === category;
    const searchableText = `${card.label} ${card.category} ${card.description ?? ''}`.toLocaleLowerCase();
    return matchesCategory && (!normalizedQuery || searchableText.includes(normalizedQuery));
  });
}
