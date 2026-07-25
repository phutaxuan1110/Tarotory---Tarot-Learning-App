import { describe, expect, it } from 'vitest';
import { QUIZ_MODES, buildQuiz } from '@/services/quiz';
import { cards, majorArcana } from '@/data/cards';
import { seededRandom } from '@/utils';

const rng = () => seededRandom(20260325);

describe('sinh đề quiz', () => {
  it('mỗi câu có đúng một phương án đúng', () => {
    const quiz = buildQuiz(
      { cardIds: cards.map((c) => c.id), modes: [...QUIZ_MODES], questionCount: 40 },
      rng(),
    );
    expect(quiz).toHaveLength(40);
    for (const question of quiz) {
      expect(question.options.filter((o) => o.correct)).toHaveLength(1);
      expect(question.options.length).toBeGreaterThanOrEqual(2);
      expect(question.explanation.length).toBeGreaterThan(0);
      expect(question.prompt.length).toBeGreaterThan(0);
    }
  });

  it('không có phương án trùng nội dung trong cùng một câu', () => {
    const quiz = buildQuiz(
      { cardIds: majorArcana.map((c) => c.id), modes: [...QUIZ_MODES], questionCount: 30 },
      rng(),
    );
    for (const question of quiz) {
      const keys = question.options.map((o) => o.label ?? o.imageSlug ?? '');
      expect(new Set(keys).size, question.id).toBe(keys.length);
    }
  });

  it('không lặp lại cùng một cặp lá và dạng câu hỏi', () => {
    const quiz = buildQuiz(
      { cardIds: majorArcana.map((c) => c.id), modes: [...QUIZ_MODES], questionCount: 50 },
      rng(),
    );
    const keys = quiz.map((q) => `${q.cardId}:${q.mode}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('mọi phương án đều là lá thật trong bộ bài', () => {
    const ids = new Set(cards.map((c) => c.id));
    const slugs = new Set(cards.map((c) => c.slug));
    const quiz = buildQuiz(
      { cardIds: cards.map((c) => c.id), modes: ['name-to-image'], questionCount: 20 },
      rng(),
    );
    for (const question of quiz) {
      expect(ids.has(question.cardId)).toBe(true);
      for (const option of question.options) {
        if (option.imageSlug) expect(slugs.has(option.imageSlug)).toBe(true);
      }
    }
  });

  it('chỉ sinh những dạng câu hỏi được yêu cầu', () => {
    const quiz = buildQuiz(
      { cardIds: cards.map((c) => c.id), modes: ['match-en-vi'], questionCount: 15 },
      rng(),
    );
    expect(quiz.every((q) => q.mode === 'match-en-vi')).toBe(true);
  });

  it('phạm vi rỗng thì không sinh câu nào', () => {
    expect(buildQuiz({ cardIds: [], modes: [...QUIZ_MODES], questionCount: 10 }, rng())).toHaveLength(0);
  });

  it('không sinh nhiều hơn số câu không lặp mà phạm vi cho phép', () => {
    const quiz = buildQuiz(
      { cardIds: ['the-fool', 'the-magician', 'the-star', 'the-sun'], modes: ['match-en-vi'], questionCount: 99 },
      rng(),
    );
    expect(quiz).toHaveLength(4);
  });
});
