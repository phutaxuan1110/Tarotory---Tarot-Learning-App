import { describe, expect, it } from 'vitest';
import { highlightParts, searchCards } from '@/services/search';
import { normalize } from '@/utils';

describe('tìm kiếm', () => {
  it('bỏ dấu và không phân biệt chữ hoa', () => {
    expect(normalize('Nữ Tư Tế')).toBe('nu tu te');
    expect(normalize('ĐÔI TÌNH NHÂN')).toBe('doi tinh nhan');
  });

  it('tìm được bằng tên tiếng Việt không dấu', () => {
    const hits = searchCards('nu tu te');
    expect(hits[0].card.nameEn).toBe('The High Priestess');
  });

  it('tìm được bằng tên tiếng Việt có dấu', () => {
    const hits = searchCards('Gã Khờ');
    expect(hits[0].card.slug).toBe('the-fool');
  });

  it('tìm được bằng tên tiếng Anh, không phân biệt hoa thường', () => {
    const hits = searchCards('WHEEL of fortune');
    expect(hits[0].card.slug).toBe('wheel-of-fortune');
  });

  it('ưu tiên khớp tên hơn khớp trong phần ý nghĩa', () => {
    const hits = searchCards('the tower');
    expect(hits[0].card.slug).toBe('the-tower');
  });

  it('tìm được theo từ khóa và trả về trường đã khớp', () => {
    const hits = searchCards('khoi dau', ['keyword']);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((h) => h.matchedFields.includes('keyword'))).toBe(true);
  });

  it('lọc theo trường thì không khớp ở trường khác', () => {
    const onlyName = searchCards('vuc tham', ['name']);
    expect(onlyName).toHaveLength(0);
  });

  it('tìm được theo bộ', () => {
    const hits = searchCards('pentacles', ['suit']);
    expect(hits).toHaveLength(14);
  });

  it('chuỗi rỗng không trả kết quả', () => {
    expect(searchCards('   ')).toHaveLength(0);
  });

  it('highlight tách đúng đoạn khớp, kể cả chữ có dấu', () => {
    const parts = highlightParts('Nữ Tư Tế im lặng', 'tu te');
    expect(parts.filter((p) => p.hit).map((p) => p.text)).toEqual(['Tư Tế']);
    expect(parts.map((p) => p.text).join('')).toBe('Nữ Tư Tế im lặng');
  });

  it('không có từ khóa thì trả về nguyên văn bản', () => {
    const parts = highlightParts('Gã Khờ', '');
    expect(parts).toEqual([{ text: 'Gã Khờ', hit: false }]);
  });
});
