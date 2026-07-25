import type { Grade, LearningStatus, UserCardProgress } from '@/types';
import { addDays, clamp, localDateKey } from '@/utils';

export const GRADES: Grade[] = ['again', 'hard', 'good', 'mastered'];

export const GRADE_LABELS: Record<Grade, string> = {
  again: 'Làm lại',
  hard: 'Khó',
  good: 'Tốt',
  mastered: 'Thành thạo',
};

export const GRADE_HINTS: Record<Grade, string> = {
  again: 'Chưa nhớ, gặp lại hôm nay',
  hard: 'Nhớ chật vật',
  good: 'Nhớ được',
  mastered: 'Nhớ chắc, giãn cách dài',
};

/** Điểm chất lượng theo thang SM-2 (0–5). */
const GRADE_QUALITY: Record<Grade, number> = {
  again: 1,
  hard: 3,
  good: 4,
  mastered: 5,
};

export function createProgress(cardId: string): UserCardProgress {
  return {
    cardId,
    learningStatus: 'not_started',
    memoryLevel: 0,
    favorite: false,
    reviewCount: 0,
    correctCount: 0,
    incorrectCount: 0,
    lastReviewed: null,
    nextReview: null,
    totalStudySeconds: 0,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
  };
}

function statusFor(repetitions: number, quality: number, intervalDays: number): LearningStatus {
  if (quality < 3) return 'learning';
  if (intervalDays >= 21 && repetitions >= 4) return 'mastered';
  if (repetitions >= 2) return 'reviewing';
  return 'learning';
}

/**
 * Cập nhật tiến độ một lá bài theo thuật toán SM-2.
 *
 * - Điểm dưới 3 đặt lại chuỗi lặp và hẹn gặp lại trong cùng ngày.
 * - Điểm từ 3 trở lên tăng khoảng cách theo hệ số dễ (ease factor).
 */
export function applyGrade(
  progress: UserCardProgress,
  grade: Grade,
  now: Date = new Date(),
): UserCardProgress {
  const quality = GRADE_QUALITY[grade];
  const passed = quality >= 3;

  let { easeFactor, intervalDays, repetitions } = progress;

  easeFactor = clamp(
    easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)),
    1.3,
    2.8,
  );

  if (!passed) {
    repetitions = 0;
    intervalDays = 0;
  } else {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = grade === 'mastered' ? 6 : 3;
    else intervalDays = Math.round(intervalDays * easeFactor);
    if (grade === 'hard') intervalDays = Math.max(1, Math.round(intervalDays * 0.6));
    if (grade === 'mastered') intervalDays = Math.max(intervalDays, 8);
    intervalDays = clamp(intervalDays, 1, 365);
  }

  // Lá chưa vượt qua sẽ quay lại ngay trong ngày; lá đã qua hẹn theo số ngày.
  const next = passed ? addDays(now, intervalDays) : new Date(now.getTime() + 10 * 60_000);

  return {
    ...progress,
    easeFactor,
    intervalDays,
    repetitions,
    memoryLevel: clamp(quality, 0, 5),
    reviewCount: progress.reviewCount + 1,
    correctCount: progress.correctCount + (passed ? 1 : 0),
    incorrectCount: progress.incorrectCount + (passed ? 0 : 1),
    lastReviewed: now.toISOString(),
    nextReview: next.toISOString(),
    learningStatus: statusFor(repetitions, quality, intervalDays),
  };
}

export function isDue(progress: UserCardProgress | undefined, now: Date = new Date()): boolean {
  if (!progress || progress.learningStatus === 'not_started') return false;
  if (!progress.nextReview) return true;
  return new Date(progress.nextReview).getTime() <= now.getTime();
}

export function dueCardIds(
  progress: Record<string, UserCardProgress>,
  now: Date = new Date(),
): string[] {
  return Object.values(progress)
    .filter((p) => isDue(p, now))
    .sort((a, b) => (a.nextReview ?? '').localeCompare(b.nextReview ?? ''))
    .map((p) => p.cardId);
}

/** Số ngày còn lại tới lần ôn kế tiếp, làm tròn lên. */
export function daysUntilDue(progress: UserCardProgress, now: Date = new Date()): number | null {
  if (!progress.nextReview) return null;
  const diff = new Date(progress.nextReview).getTime() - now.getTime();
  return Math.max(0, Math.ceil(diff / 86_400_000));
}

export function nextReviewSummary(
  progress: Record<string, UserCardProgress>,
  days = 7,
  now: Date = new Date(),
): Array<{ date: string; count: number }> {
  const buckets = new Map<string, number>();
  for (let i = 0; i < days; i += 1) buckets.set(localDateKey(addDays(now, i)), 0);
  for (const p of Object.values(progress)) {
    if (!p.nextReview) continue;
    const key = localDateKey(new Date(p.nextReview));
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return [...buckets.entries()].map(([date, count]) => ({ date, count }));
}
