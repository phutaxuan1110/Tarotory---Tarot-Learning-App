import { describe, expect, it } from 'vitest';
import { drawDailyCard, pickDailyFact } from '@/services/daily';
import { localDateKey, normalize, percent, seededRandom, truncate } from '@/utils';
import { cards } from '@/data/cards';

describe('lá bài của ngày', () => {
  it('cùng một ngày luôn cho cùng một lá', () => {
    const a = drawDailyCard(new Date('2026-05-04T08:00:00'));
    const b = drawDailyCard(new Date('2026-05-04T23:30:00'));
    expect(a.card.id).toBe(b.card.id);
    expect(a.reversed).toBe(b.reversed);
    expect(a.date).toBe('2026-05-04');
  });

  it('các ngày khác nhau không bị khóa vào một lá duy nhất', () => {
    const drawn = new Set<string>();
    for (let day = 1; day <= 28; day += 1) {
      const date = new Date(2026, 4, day, 10);
      drawn.add(drawDailyCard(date).card.id);
    }
    expect(drawn.size).toBeGreaterThan(10);
  });

  it('điều thú vị của ngày lấy nguyên văn từ dữ liệu một lá', () => {
    const fact = pickDailyFact(new Date('2026-05-04T08:00:00'));
    const card = cards.find((c) => c.id === fact.cardId);
    expect(card).toBeDefined();
    const pool = [
      card!.overview,
      card!.lesson,
      card!.reversed.coreIssue,
      ...card!.symbols.map((s) => s.meaning),
    ];
    expect(pool).toContain(fact.text);
  });

  it('điều thú vị cố định theo ngày', () => {
    const a = pickDailyFact(new Date('2026-06-01T06:00:00'));
    const b = pickDailyFact(new Date('2026-06-01T21:00:00'));
    expect(a.text).toBe(b.text);
  });
});

describe('tiện ích', () => {
  it('localDateKey dùng giờ địa phương, không lệch ngày', () => {
    expect(localDateKey(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
    expect(localDateKey(new Date(2026, 11, 31, 23, 30))).toBe('2026-12-31');
  });

  it('seededRandom cho cùng dãy số với cùng hạt giống', () => {
    const a = seededRandom(42);
    const b = seededRandom(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('percent xử lý được mẫu số bằng 0', () => {
    expect(percent(0, 0)).toBe(0);
    expect(percent(3, 4)).toBe(75);
  });

  it('truncate cắt ở ranh giới từ và giữ nguyên chuỗi ngắn', () => {
    expect(truncate('Gã Khờ', 20)).toBe('Gã Khờ');
    expect(truncate('một hai ba bốn năm sáu', 12).endsWith('…')).toBe(true);
  });

  it('normalize xử lý đúng chữ đ', () => {
    expect(normalize('Đôi Đũa')).toBe('doi dua');
  });
});
