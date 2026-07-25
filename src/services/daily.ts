import { cards } from '@/data/cards';
import type { TarotCard } from '@/types';
import { hashString, localDateKey, seededRandom } from '@/utils';

export interface DailyDraw {
  date: string;
  card: TarotCard;
  reversed: boolean;
}

/**
 * Lá bài của ngày. Kết quả chỉ phụ thuộc vào ngày nên tải lại trang không đổi lá.
 */
export function drawDailyCard(date: Date = new Date()): DailyDraw {
  const key = localDateKey(date);
  const rng = seededRandom(hashString(`daily-card:${key}`));
  const card = cards[Math.floor(rng() * cards.length) % cards.length];
  return { date: key, card, reversed: rng() < 0.35 };
}

export interface DailyFact {
  date: string;
  text: string;
  cardId: string;
  cardName: string;
  label: string;
}

/**
 * Điều thú vị của ngày, lấy nguyên văn từ nội dung một lá bài trong tài liệu nguồn.
 * Không có nội dung tự sáng tác.
 */
export function pickDailyFact(date: Date = new Date()): DailyFact {
  const key = localDateKey(date);
  const rng = seededRandom(hashString(`daily-fact:${key}`));
  const card = cards[Math.floor(rng() * cards.length) % cards.length];

  const candidates: Array<{ label: string; text: string }> = [];
  if (card.symbols.length) {
    const symbol = card.symbols[Math.floor(rng() * card.symbols.length) % card.symbols.length];
    candidates.push({ label: `Biểu tượng · ${symbol.name}`, text: symbol.meaning });
  }
  if (card.lesson) candidates.push({ label: 'Bài học của lá bài', text: card.lesson });
  if (card.reversed.coreIssue) {
    candidates.push({ label: 'Khi lá bài đảo ngược', text: card.reversed.coreIssue });
  }
  if (card.overview) candidates.push({ label: 'Tổng quan', text: card.overview });

  const chosen = candidates[Math.floor(rng() * candidates.length) % candidates.length];

  return {
    date: key,
    text: chosen.text,
    cardId: card.id,
    cardName: card.displayName,
    label: chosen.label,
  };
}
