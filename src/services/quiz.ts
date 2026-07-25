import { SUIT_LABELS, cards, getCard } from '@/data/cards';
import type { QuizMode, TarotCard } from '@/types';
import { sample, shuffle, truncate } from '@/utils';

export const QUIZ_MODES: QuizMode[] = [
  'image-to-name',
  'name-to-image',
  'pick-keyword',
  'pick-meaning',
  'upright-vs-reversed',
  'pick-symbol',
  'match-en-vi',
];

export const QUIZ_MODE_LABELS: Record<QuizMode, string> = {
  'image-to-name': 'Nhìn hình đoán tên',
  'name-to-image': 'Nhìn tên chọn hình',
  'pick-keyword': 'Chọn từ khóa',
  'pick-meaning': 'Chọn ý nghĩa',
  'upright-vs-reversed': 'Phân biệt xuôi và đảo',
  'pick-symbol': 'Chọn biểu tượng',
  'match-en-vi': 'Ghép tên Anh – Việt',
};

export interface QuizOption {
  id: string;
  label: string | null;
  imageSlug: string | null;
  correct: boolean;
}

export interface QuizQuestion {
  id: string;
  mode: QuizMode;
  cardId: string;
  prompt: string;
  promptDetail: string | null;
  promptImageSlug: string | null;
  options: QuizOption[];
  explanation: string;
}

/** Lá gây nhiễu ưu tiên cùng nhóm hoặc cùng bộ để câu hỏi có độ khó thật. */
function distractors(card: TarotCard, count: number, rng: () => number): TarotCard[] {
  const sameGroup = cards.filter(
    (c) => c.id !== card.id && (card.suit ? c.suit === card.suit : c.arcana === 'major'),
  );
  const rest = cards.filter((c) => c.id !== card.id && !sameGroup.includes(c));
  const picked = sample(sameGroup, count, rng);
  if (picked.length < count) picked.push(...sample(rest, count - picked.length, rng));
  return picked;
}

function opt(id: string, label: string | null, imageSlug: string | null, correct: boolean): QuizOption {
  return { id, label, imageSlug, correct };
}

function firstKeywords(card: TarotCard, n = 3): string {
  const source = card.quickKeywords.length ? card.quickKeywords : card.keywords;
  return source.slice(0, n).join(' · ');
}

function buildQuestion(card: TarotCard, mode: QuizMode, rng: () => number): QuizQuestion | null {
  const id = `${card.id}:${mode}`;
  const others = distractors(card, 3, rng);
  if (others.length < 3) return null;

  switch (mode) {
    case 'image-to-name':
      return {
        id,
        mode,
        cardId: card.id,
        prompt: 'Đây là lá nào?',
        promptDetail: null,
        promptImageSlug: card.slug,
        options: shuffle(
          [
            opt(card.id, card.displayName, null, true),
            ...others.map((o) => opt(o.id, o.displayName, null, false)),
          ],
          rng,
        ),
        explanation: `${card.displayName} — ${firstKeywords(card, 4)}.`,
      };

    case 'name-to-image':
      return {
        id,
        mode,
        cardId: card.id,
        prompt: `Hình nào là lá ${card.nameEn}?`,
        promptDetail: card.nameVi,
        promptImageSlug: null,
        options: shuffle(
          [
            opt(card.id, null, card.slug, true),
            ...others.map((o) => opt(o.id, null, o.slug, false)),
          ],
          rng,
        ),
        explanation: `${card.displayName} — ${firstKeywords(card, 4)}.`,
      };

    case 'pick-keyword':
      return {
        id,
        mode,
        cardId: card.id,
        prompt: `Bộ từ khóa nào thuộc lá ${card.displayName}?`,
        promptDetail: null,
        promptImageSlug: card.slug,
        options: shuffle(
          [
            opt(card.id, firstKeywords(card), null, true),
            ...others.map((o) => opt(o.id, firstKeywords(o), null, false)),
          ],
          rng,
        ),
        explanation: `Từ khóa của ${card.nameEn}: ${card.keywords.slice(0, 6).join(', ')}.`,
      };

    case 'pick-meaning':
      return {
        id,
        mode,
        cardId: card.id,
        prompt: `Thông điệp nào là của lá ${card.displayName}?`,
        promptDetail: null,
        promptImageSlug: card.slug,
        options: shuffle(
          [
            opt(card.id, truncate(card.shortMessage, 150), null, true),
            ...others.map((o) => opt(o.id, truncate(o.shortMessage, 150), null, false)),
          ],
          rng,
        ),
        explanation: card.shortMessage,
      };

    case 'upright-vs-reversed': {
      const useUpright = rng() < 0.5;
      const pool = useUpright ? card.upright.keyPoints : card.reversed.keyPoints;
      if (!pool.length) return null;
      const line = pool[Math.floor(rng() * pool.length) % pool.length];
      return {
        id,
        mode,
        cardId: card.id,
        prompt: `Với lá ${card.displayName}, ý dưới đây thuộc chiều nào?`,
        promptDetail: line,
        promptImageSlug: card.slug,
        options: shuffle(
          [
            opt('upright', 'Lá xuôi', null, useUpright),
            opt('reversed', 'Lá đảo ngược', null, !useUpright),
          ],
          rng,
        ),
        explanation: useUpright
          ? `Đây là ý nghĩa khi ${card.nameEn} ở chiều xuôi.`
          : `Đây là ý nghĩa khi ${card.nameEn} bị đảo ngược. ${card.reversed.coreIssue.slice(0, 160)}`,
      };
    }

    case 'pick-symbol': {
      if (!card.symbols.length) return null;
      const own = card.symbols[Math.floor(rng() * card.symbols.length) % card.symbols.length];
      const foreign = others
        .filter((o) => o.symbols.length)
        .map((o) => ({ card: o, symbol: o.symbols[Math.floor(rng() * o.symbols.length) % o.symbols.length] }));
      if (foreign.length < 3) return null;
      return {
        id,
        mode,
        cardId: card.id,
        prompt: `Biểu tượng nào xuất hiện trên lá ${card.displayName}?`,
        promptDetail: null,
        promptImageSlug: null,
        options: shuffle(
          [
            opt(card.id, own.name, null, true),
            ...foreign.map((f) => opt(f.card.id, f.symbol.name, null, false)),
          ],
          rng,
        ),
        explanation: `${own.name}: ${truncate(own.meaning, 180)}`,
      };
    }

    case 'match-en-vi':
      return {
        id,
        mode,
        cardId: card.id,
        prompt: `Tên tiếng Việt của lá ${card.nameEn} là gì?`,
        promptDetail: card.arcana === 'major' ? 'Ẩn Chính' : `Ẩn Phụ · ${SUIT_LABELS[card.suit!]}`,
        promptImageSlug: null,
        options: shuffle(
          [
            opt(card.id, card.nameVi, null, true),
            ...others.map((o) => opt(o.id, o.nameVi, null, false)),
          ],
          rng,
        ),
        explanation: `${card.nameEn} được gọi là ${card.nameVi}.`,
      };

    default:
      return null;
  }
}

export interface QuizConfig {
  cardIds: string[];
  modes: QuizMode[];
  questionCount: number;
}

/**
 * Sinh đề quiz. Mọi phương án và giải thích đều lấy từ dữ liệu đã trích xuất,
 * không có nội dung tự tạo.
 */
export function buildQuiz(config: QuizConfig, rng: () => number = Math.random): QuizQuestion[] {
  const pool = config.cardIds
    .map((cardId) => getCard(cardId))
    .filter((c): c is TarotCard => Boolean(c));
  const modes = config.modes.length ? config.modes : QUIZ_MODES;
  if (!pool.length) return [];

  const questions: QuizQuestion[] = [];
  const seen = new Set<string>();
  let guard = 0;
  const target = Math.min(config.questionCount, pool.length * modes.length);

  while (questions.length < target && guard < target * 40) {
    guard += 1;
    const card = pool[Math.floor(rng() * pool.length) % pool.length];
    const mode = modes[Math.floor(rng() * modes.length) % modes.length];
    const key = `${card.id}:${mode}`;
    if (seen.has(key)) continue;
    const q = buildQuestion(card, mode, rng);
    if (!q) continue;
    seen.add(key);
    questions.push(q);
  }

  return questions;
}
