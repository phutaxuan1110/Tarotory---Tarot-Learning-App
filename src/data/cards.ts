import raw from './cards.json';
import type { Suit, TarotCard } from '@/types';
import { cardImages } from './imageManifest';

export const cards = raw as unknown as TarotCard[];

export const SUITS: Suit[] = ['wands', 'cups', 'swords', 'pentacles'];

export const SUIT_LABELS: Record<Suit, string> = {
  wands: 'Gậy',
  cups: 'Cốc',
  swords: 'Kiếm',
  pentacles: 'Tiền',
};

export const SUIT_ELEMENT_HINT: Record<Suit, string> = {
  wands: 'Wands',
  cups: 'Cups',
  swords: 'Swords',
  pentacles: 'Pentacles',
};

export const RANK_LABELS: Record<string, string> = {
  Ace: 'Ace',
  Two: 'Hai',
  Three: 'Ba',
  Four: 'Bốn',
  Five: 'Năm',
  Six: 'Sáu',
  Seven: 'Bảy',
  Eight: 'Tám',
  Nine: 'Chín',
  Ten: 'Mười',
  Page: 'Tiểu Đồng',
  Knight: 'Hiệp Sĩ',
  Queen: 'Nữ Hoàng',
  King: 'Vua',
};

const byId = new Map(cards.map((c) => [c.id, c]));
const bySlug = new Map(cards.map((c) => [c.slug, c]));

export function getCard(idOrSlug: string): TarotCard | undefined {
  return byId.get(idOrSlug) ?? bySlug.get(idOrSlug);
}

export const majorArcana = cards.filter((c) => c.arcana === 'major');

export function cardsOfSuit(suit: Suit): TarotCard[] {
  return cards.filter((c) => c.suit === suit);
}

/** Nhãn ngắn hiển thị ở góc thẻ: số La Mã cho Ẩn Chính, rank + bộ cho Ẩn Phụ. */
export function shortLabel(card: TarotCard): string {
  if (card.arcana === 'major') return card.romanNumeral ?? String(card.number);
  return `${RANK_LABELS[card.rank ?? ''] ?? card.rank} ${SUIT_LABELS[card.suit as Suit]}`;
}

export function groupLabel(card: TarotCard): string {
  return card.arcana === 'major' ? 'Ẩn Chính' : `Ẩn Phụ · ${SUIT_LABELS[card.suit as Suit]}`;
}

export interface DeckValidation {
  ok: boolean;
  errors: string[];
}

/**
 * Kiểm tra tính toàn vẹn của bộ dữ liệu ngay khi chạy.
 * Dùng trong test và ở màn hình Cài đặt để người dùng tự đối chiếu.
 */
export function validateDeck(deck: TarotCard[] = cards): DeckValidation {
  const errors: string[] = [];

  if (deck.length !== 78) errors.push(`Bộ bài có ${deck.length} lá, cần đúng 78.`);

  const majors = deck.filter((c) => c.arcana === 'major');
  if (majors.length !== 22) errors.push(`Ẩn Chính có ${majors.length} lá, cần 22.`);

  const majorNumbers = [...new Set(majors.map((c) => c.number))].sort((a, b) => a - b);
  if (majorNumbers.length !== 22 || majorNumbers[0] !== 0 || majorNumbers[21] !== 21) {
    errors.push('Ẩn Chính phải có đủ số từ 0 đến 21, không trùng.');
  }
  if (majors.some((c) => c.suit !== null)) errors.push('Lá Ẩn Chính phải có suit là null.');

  for (const suit of SUITS) {
    const group = deck.filter((c) => c.suit === suit);
    if (group.length !== 14) errors.push(`Bộ ${SUIT_LABELS[suit]} có ${group.length} lá, cần 14.`);
    if (group.some((c) => c.arcana !== 'minor' || !c.rank)) {
      errors.push(`Bộ ${SUIT_LABELS[suit]} có lá thiếu rank hoặc sai arcana.`);
    }
    const nums = [...new Set(group.map((c) => c.number))];
    if (nums.length !== group.length) errors.push(`Bộ ${SUIT_LABELS[suit]} có số lá trùng nhau.`);
  }

  const ids = new Set<string>();
  const slugs = new Set<string>();
  for (const card of deck) {
    if (ids.has(card.id)) errors.push(`ID trùng: ${card.id}`);
    if (slugs.has(card.slug)) errors.push(`Slug trùng: ${card.slug}`);
    ids.add(card.id);
    slugs.add(card.slug);

    if (!card.nameEn || !card.nameVi) errors.push(`${card.id}: thiếu tên.`);
    if (!card.overview) errors.push(`${card.id}: thiếu phần tổng quan.`);
    if (!card.keywords.length) errors.push(`${card.id}: thiếu từ khóa.`);
    if (!card.symbols.length) errors.push(`${card.id}: thiếu biểu tượng.`);
    if (!card.upright.keyPoints.length) errors.push(`${card.id}: thiếu ý nghĩa xuôi.`);
    if (!card.reversed.keyPoints.length) errors.push(`${card.id}: thiếu ý nghĩa đảo.`);
    if (!card.shortMessage) errors.push(`${card.id}: thiếu thông điệp ngắn.`);
    if (!card.reflectionQuestions.length) errors.push(`${card.id}: thiếu câu hỏi suy ngẫm.`);
    if (!card.sourceReferences.length) errors.push(`${card.id}: thiếu nguồn tham khảo.`);
    if (!cardImages[card.slug]) errors.push(`${card.id}: không tìm thấy ảnh tương ứng.`);
  }

  const imageCount = Object.keys(cardImages).length;
  if (imageCount && imageCount !== 78) {
    errors.push(`Có ${imageCount} ảnh trong manifest, cần đúng 78.`);
  }

  return { ok: errors.length === 0, errors };
}
