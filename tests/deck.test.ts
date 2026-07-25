import { describe, expect, it } from 'vitest';
import { cards, cardsOfSuit, getCard, majorArcana, validateDeck, SUITS } from '@/data/cards';
import { cardImages, cardThumbs } from '@/data/imageManifest';

describe('bộ dữ liệu 78 lá', () => {
  it('có đúng 78 lá', () => {
    expect(cards).toHaveLength(78);
  });

  it('có 22 lá Ẩn Chính, đủ số 0 đến 21 và suit là null', () => {
    expect(majorArcana).toHaveLength(22);
    const numbers = majorArcana.map((c) => c.number).sort((a, b) => a - b);
    expect(numbers).toEqual([...Array(22).keys()]);
    expect(majorArcana.every((c) => c.suit === null)).toBe(true);
  });

  it('có đúng 14 lá cho mỗi bộ Ẩn Phụ, mỗi lá có rank', () => {
    for (const suit of SUITS) {
      const group = cardsOfSuit(suit);
      expect(group, suit).toHaveLength(14);
      expect(group.every((c) => c.arcana === 'minor' && c.rank)).toBe(true);
      expect(new Set(group.map((c) => c.number)).size).toBe(14);
    }
  });

  it('không có ID hoặc slug trùng nhau', () => {
    expect(new Set(cards.map((c) => c.id)).size).toBe(78);
    expect(new Set(cards.map((c) => c.slug)).size).toBe(78);
  });

  it('không có lá nào thiếu nội dung bắt buộc', () => {
    for (const card of cards) {
      expect(card.nameEn, card.id).toBeTruthy();
      expect(card.nameVi, card.id).toBeTruthy();
      expect(card.overview.length, card.id).toBeGreaterThan(40);
      expect(card.keywords.length, card.id).toBeGreaterThan(0);
      expect(card.symbols.length, card.id).toBeGreaterThan(0);
      expect(card.upright.keyPoints.length, card.id).toBeGreaterThan(0);
      expect(card.upright.love, card.id).toBeTruthy();
      expect(card.upright.careerStudy, card.id).toBeTruthy();
      expect(card.upright.finance, card.id).toBeTruthy();
      expect(card.upright.personalGrowth, card.id).toBeTruthy();
      expect(card.reversed.keyPoints.length, card.id).toBeGreaterThan(0);
      expect(card.reversed.coreIssue, card.id).toBeTruthy();
      expect(card.lesson, card.id).toBeTruthy();
      expect(card.reflectionQuestions.length, card.id).toBeGreaterThan(0);
      expect(card.shortMessage, card.id).toBeTruthy();
      expect(card.sourceReferences.length, card.id).toBeGreaterThan(0);
    }
  });

  it('không chứa nội dung mẫu', () => {
    const blob = JSON.stringify(cards).toLowerCase();
    for (const bad of ['lorem', 'ipsum', 'todo', 'placeholder', 'tbd']) {
      expect(blob.includes(bad), bad).toBe(false);
    }
  });

  it('mỗi lá có đúng một ảnh và một thumbnail riêng', () => {
    expect(Object.keys(cardImages)).toHaveLength(78);
    expect(Object.keys(cardThumbs)).toHaveLength(78);
    for (const card of cards) {
      expect(cardImages[card.slug], card.slug).toBeTruthy();
      expect(cardThumbs[card.slug], card.slug).toBeTruthy();
    }
    // Không dùng chung một ảnh cho nhiều lá.
    expect(new Set(Object.values(cardImages)).size).toBe(78);
  });

  it('không tự thêm dữ liệu chiêm tinh khi tài liệu nguồn không có', () => {
    for (const card of cards) {
      expect(card.element, card.id).toBeNull();
      expect(card.planet, card.id).toBeNull();
      expect(card.zodiac, card.id).toBeNull();
    }
  });

  it('tra được lá theo id và slug', () => {
    expect(getCard('the-fool')?.nameEn).toBe('The Fool');
    expect(getCard('king-of-cups')?.number).toBe(14);
    expect(getCard('khong-ton-tai')).toBeUndefined();
  });

  it('validateDeck báo hợp lệ', () => {
    const result = validateDeck();
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
  });
});
