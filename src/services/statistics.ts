import { SUITS, SUIT_LABELS, cards, cardsOfSuit, getCard, majorArcana } from '@/data/cards';
import type { Suit, TarotCard, UserState } from '@/types';
import { addDays, localDateKey, percent } from '@/utils';
import { currentStreak } from './achievements';
import { dueCardIds } from './srs';

export interface GroupProgress {
  key: string;
  label: string;
  total: number;
  learned: number;
  mastered: number;
  percentLearned: number;
  percentMastered: number;
}

function groupProgress(state: UserState, key: string, label: string, group: TarotCard[]): GroupProgress {
  const learned = group.filter(
    (c) => (state.progress[c.id]?.learningStatus ?? 'not_started') !== 'not_started',
  ).length;
  const mastered = group.filter((c) => state.progress[c.id]?.learningStatus === 'mastered').length;
  return {
    key,
    label,
    total: group.length,
    learned,
    mastered,
    percentLearned: percent(learned, group.length),
    percentMastered: percent(mastered, group.length),
  };
}

export interface CardScore {
  card: TarotCard;
  accuracy: number;
  reviewCount: number;
}

export interface Statistics {
  totalCards: number;
  cardsLearned: number;
  cardsMastered: number;
  notStarted: number;
  reviewAccuracy: number;
  quizAccuracy: number;
  totalReviews: number;
  totalQuizQuestions: number;
  totalStudySeconds: number;
  studyStreak: number;
  dueToday: number;
  xp: number;
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  weakCards: CardScore[];
  strongCards: CardScore[];
  mostReviewed: CardScore[];
  majorProgress: GroupProgress;
  suitProgress: GroupProgress[];
  calendar: Array<{ date: string; seconds: number; reviews: number }>;
  accuracyTrend: Array<{ label: string; accuracy: number }>;
}

export const XP_PER_LEVEL = 250;

export function levelFromXp(xp: number): { level: number; into: number; needed: number } {
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  return { level, into: xp % XP_PER_LEVEL, needed: XP_PER_LEVEL };
}

export function computeStatistics(state: UserState, now: Date = new Date()): Statistics {
  const entries = Object.values(state.progress);

  const cardsLearned = entries.filter((p) => p.learningStatus !== 'not_started').length;
  const cardsMastered = entries.filter((p) => p.learningStatus === 'mastered').length;

  const totalCorrect = entries.reduce((n, p) => n + p.correctCount, 0);
  const totalIncorrect = entries.reduce((n, p) => n + p.incorrectCount, 0);
  const totalReviews = totalCorrect + totalIncorrect;

  const quizCorrect = state.quizAttempts.reduce((n, a) => n + a.correct, 0);
  const quizTotal = state.quizAttempts.reduce((n, a) => n + a.total, 0);

  const scored: CardScore[] = entries
    .map((p) => {
      const card = getCard(p.cardId);
      const attempts = p.correctCount + p.incorrectCount;
      if (!card || attempts === 0) return null;
      return { card, accuracy: percent(p.correctCount, attempts), reviewCount: p.reviewCount };
    })
    .filter((x): x is CardScore => x !== null);

  const weakCards = [...scored]
    .filter((s) => s.accuracy < 70)
    .sort((a, b) => a.accuracy - b.accuracy || b.reviewCount - a.reviewCount)
    .slice(0, 10);

  const strongCards = [...scored]
    .filter((s) => s.accuracy >= 80)
    .sort((a, b) => b.accuracy - a.accuracy || b.reviewCount - a.reviewCount)
    .slice(0, 10);

  const mostReviewed = [...scored].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 10);

  const calendar = Array.from({ length: 84 }, (_, i) => {
    const date = localDateKey(addDays(now, -(83 - i)));
    const day = state.studyDays[date];
    return { date, seconds: day?.seconds ?? 0, reviews: day?.reviews ?? 0 };
  });

  const accuracyTrend = state.quizAttempts
    .slice(-12)
    .map((a, i) => ({ label: `#${i + 1}`, accuracy: percent(a.correct, a.total) }));

  const { level, into, needed } = levelFromXp(state.xp);

  return {
    totalCards: cards.length,
    cardsLearned,
    cardsMastered,
    notStarted: cards.length - cardsLearned,
    reviewAccuracy: percent(totalCorrect, totalReviews),
    quizAccuracy: percent(quizCorrect, quizTotal),
    totalReviews,
    totalQuizQuestions: quizTotal,
    totalStudySeconds: entries.reduce((n, p) => n + p.totalStudySeconds, 0),
    studyStreak: currentStreak(state, localDateKey(now)),
    dueToday: dueCardIds(state.progress, now).length,
    xp: state.xp,
    level,
    xpIntoLevel: into,
    xpForNextLevel: needed,
    weakCards,
    strongCards,
    mostReviewed,
    majorProgress: groupProgress(state, 'major', 'Ẩn Chính', majorArcana),
    suitProgress: SUITS.map((suit: Suit) =>
      groupProgress(state, suit, SUIT_LABELS[suit], cardsOfSuit(suit)),
    ),
    calendar,
    accuracyTrend,
  };
}
