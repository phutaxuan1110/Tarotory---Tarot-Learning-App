import { SUITS, SUIT_LABELS, cardsOfSuit, majorArcana } from '@/data/cards';
import type { Suit, UserState } from '@/types';
import { localDateKey } from '@/utils';

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  /** Có bắn confetti khi mở khóa hay không. */
  celebrate: boolean;
  test: (state: UserState) => boolean;
}

function masteredIn(state: UserState, ids: string[]): number {
  return ids.filter((id) => state.progress[id]?.learningStatus === 'mastered').length;
}

function learnedCount(state: UserState): number {
  return Object.values(state.progress).filter((p) => p.learningStatus !== 'not_started').length;
}

function masteredCount(state: UserState): number {
  return Object.values(state.progress).filter((p) => p.learningStatus === 'mastered').length;
}

export function currentStreak(state: UserState, todayKey: string): number {
  let streak = 0;
  const day = new Date(`${todayKey}T00:00:00`);
  for (;;) {
    const key = localDateKey(day);
    const entry = state.studyDays[key];
    const isToday = key === todayKey;
    if (entry && entry.seconds > 0) {
      streak += 1;
    } else if (!isToday) {
      break;
    }
    day.setDate(day.getDate() - 1);
    if (streak > 3650) break;
  }
  return streak;
}

const suitAchievement = (suit: Suit): AchievementDef => ({
  id: `suit-${suit}`,
  name: `Trọn bộ ${SUIT_LABELS[suit]}`,
  description: `Thành thạo cả 14 lá bộ ${SUIT_LABELS[suit]}.`,
  celebrate: true,
  test: (s) => masteredIn(s, cardsOfSuit(suit).map((c) => c.id)) === 14,
});

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-card',
    name: 'Lá đầu tiên',
    description: 'Học xong lá bài đầu tiên.',
    celebrate: false,
    test: (s) => learnedCount(s) >= 1,
  },
  {
    id: 'ten-cards',
    name: 'Mười lá',
    description: 'Bắt đầu học ít nhất 10 lá.',
    celebrate: false,
    test: (s) => learnedCount(s) >= 10,
  },
  {
    id: 'half-deck',
    name: 'Nửa bộ bài',
    description: 'Bắt đầu học ít nhất 39 lá.',
    celebrate: false,
    test: (s) => learnedCount(s) >= 39,
  },
  {
    id: 'all-touched',
    name: 'Đủ 78 lá',
    description: 'Đã mở và học qua cả 78 lá.',
    celebrate: true,
    test: (s) => learnedCount(s) === 78,
  },
  {
    id: 'first-mastered',
    name: 'Thành thạo lá đầu',
    description: 'Đưa một lá lên mức thành thạo.',
    celebrate: true,
    test: (s) => masteredCount(s) >= 1,
  },
  {
    id: 'major-complete',
    name: 'Trọn bộ Ẩn Chính',
    description: 'Thành thạo cả 22 lá Ẩn Chính.',
    celebrate: true,
    test: (s) => masteredIn(s, majorArcana.map((c) => c.id)) === 22,
  },
  ...SUITS.map(suitAchievement),
  {
    id: 'streak-3',
    name: 'Ba ngày liền',
    description: 'Học ba ngày liên tiếp.',
    celebrate: false,
    test: (s) => currentStreak(s, localDateKey()) >= 3,
  },
  {
    id: 'streak-7',
    name: 'Một tuần đều đặn',
    description: 'Học bảy ngày liên tiếp.',
    celebrate: true,
    test: (s) => currentStreak(s, localDateKey()) >= 7,
  },
  {
    id: 'quiz-perfect',
    name: 'Bài quiz trọn điểm',
    description: 'Hoàn thành một bài quiz từ 10 câu trở lên mà không sai câu nào.',
    celebrate: true,
    test: (s) => s.quizAttempts.some((a) => a.total >= 10 && a.correct === a.total),
  },
  {
    id: 'journal-10',
    name: 'Người ghi chép',
    description: 'Viết 10 ghi chú hoặc nhật ký cho các lá bài.',
    celebrate: false,
    test: (s) =>
      Object.values(s.notes).reduce(
        (n, note) =>
          n +
          note.journalEntries.length +
          (note.personalNotes ? 1 : 0) +
          (note.experience ? 1 : 0) +
          (note.interpretation ? 1 : 0),
        0,
      ) >= 10,
  },
  {
    id: 'deck-mastered',
    name: 'Thành thạo cả bộ bài',
    description: 'Đưa cả 78 lá lên mức thành thạo.',
    celebrate: true,
    test: (s) => masteredCount(s) === 78,
  },
];

export function getAchievement(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

/** Trả về các thành tựu mới mở khóa, dựa trên trạng thái sau khi đã cập nhật. */
export function evaluateAchievements(state: UserState): AchievementDef[] {
  const unlocked = new Set(state.achievements.map((a) => a.id));
  return ACHIEVEMENTS.filter((a) => !unlocked.has(a.id) && a.test(state));
}
