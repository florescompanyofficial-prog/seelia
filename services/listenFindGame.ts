import type { LearningCard } from '@/types/learningCard';

export interface ListenFindQuestion {
  target: LearningCard;
  choices: LearningCard[];
}

export type AnswerResult = 'correct' | 'incorrect';

export function generateListenFindQuestion(
  cards: LearningCard[],
  choiceCount: number,
  recentTargetIds: string[] = [],
  random: () => number = Math.random,
): ListenFindQuestion {
  if (cards.length < 2) throw new Error('At least two learning cards are needed to play.');
  if (!Number.isSafeInteger(choiceCount) || choiceCount < 2 || choiceCount > 4) {
    throw new Error('Choice count must be between two and four.');
  }

  const recent = new Set(recentTargetIds.slice(-2));
  const freshCards = cards.filter((card) => !recent.has(card.id));
  const targetPool = freshCards.length > 0 ? freshCards : cards;
  const target = targetPool[Math.floor(random() * targetPool.length)];
  if (!target) throw new Error('A learning card could not be selected.');

  const distractors = cards.filter((card) => card.id !== target.id);
  shuffle(distractors, random);
  const choices = [target, ...distractors.slice(0, Math.min(choiceCount, cards.length) - 1)];
  shuffle(choices, random);

  return { target, choices };
}

export function evaluateListenFindAnswer(targetId: string, selectedId: string): AnswerResult {
  return targetId === selectedId ? 'correct' : 'incorrect';
}

function shuffle<T>(items: T[], random: () => number): void {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const otherIndex = Math.floor(random() * (index + 1));
    [items[index], items[otherIndex]] = [items[otherIndex]!, items[index]!];
  }
}
