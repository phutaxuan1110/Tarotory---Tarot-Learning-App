import { describe, expect, it } from 'vitest';
import { applyGrade, createProgress, dueCardIds, isDue, nextReviewSummary } from '@/services/srs';

const NOW = new Date('2026-03-10T09:00:00');

describe('spaced repetition SM-2', () => {
  it('điểm "again" đặt lại chuỗi lặp và hẹn lại trong cùng ngày', () => {
    let p = createProgress('the-fool');
    p = applyGrade(p, 'good', NOW);
    p = applyGrade(p, 'good', NOW);
    expect(p.repetitions).toBe(2);

    p = applyGrade(p, 'again', NOW);
    expect(p.repetitions).toBe(0);
    expect(p.intervalDays).toBe(0);
    expect(p.learningStatus).toBe('learning');
    expect(new Date(p.nextReview!).getTime()).toBeLessThan(NOW.getTime() + 86_400_000);
    expect(p.incorrectCount).toBe(1);
  });

  it('khoảng cách tăng dần khi liên tục trả lời tốt', () => {
    let p = createProgress('the-star');
    const intervals: number[] = [];
    for (let i = 0; i < 5; i += 1) {
      p = applyGrade(p, 'good', NOW);
      intervals.push(p.intervalDays);
    }
    expect(intervals[0]).toBe(1);
    for (let i = 1; i < intervals.length; i += 1) {
      expect(intervals[i]).toBeGreaterThan(intervals[i - 1]);
    }
    expect(p.correctCount).toBe(5);
  });

  it('"hard" cho khoảng cách ngắn hơn "good"', () => {
    let hard = createProgress('a');
    let good = createProgress('b');
    for (let i = 0; i < 3; i += 1) {
      hard = applyGrade(hard, 'hard', NOW);
      good = applyGrade(good, 'good', NOW);
    }
    expect(hard.intervalDays).toBeLessThan(good.intervalDays);
    expect(hard.easeFactor).toBeLessThan(good.easeFactor);
  });

  it('đủ số lần lặp và khoảng cách dài thì chuyển sang thành thạo', () => {
    let p = createProgress('the-world');
    for (let i = 0; i < 5; i += 1) p = applyGrade(p, 'mastered', NOW);
    expect(p.intervalDays).toBeGreaterThanOrEqual(21);
    expect(p.learningStatus).toBe('mastered');
  });

  it('ease factor luôn nằm trong khoảng 1.3 đến 2.8', () => {
    let p = createProgress('c');
    for (let i = 0; i < 30; i += 1) p = applyGrade(p, i % 2 ? 'again' : 'mastered', NOW);
    expect(p.easeFactor).toBeGreaterThanOrEqual(1.3);
    expect(p.easeFactor).toBeLessThanOrEqual(2.8);
  });

  it('isDue chỉ tính lá đã bắt đầu học và đã tới hạn', () => {
    expect(isDue(createProgress('x'), NOW)).toBe(false);
    const graded = applyGrade(createProgress('x'), 'good', NOW);
    expect(isDue(graded, NOW)).toBe(false);
    expect(isDue(graded, new Date(NOW.getTime() + 2 * 86_400_000))).toBe(true);
  });

  it('dueCardIds trả về lá đến hạn, sắp theo hạn gần nhất', () => {
    const map = {
      late: applyGrade(createProgress('late'), 'good', new Date('2026-03-01T09:00:00')),
      soon: applyGrade(createProgress('soon'), 'good', new Date('2026-03-08T09:00:00')),
      future: applyGrade(createProgress('future'), 'mastered', NOW),
    };
    expect(dueCardIds(map, NOW)).toEqual(['late', 'soon']);
  });

  it('dự báo 7 ngày trả về đúng 7 mốc ngày', () => {
    const summary = nextReviewSummary({}, 7, NOW);
    expect(summary).toHaveLength(7);
    expect(summary[0].date).toBe('2026-03-10');
    expect(summary.every((s) => s.count === 0)).toBe(true);
  });
});
