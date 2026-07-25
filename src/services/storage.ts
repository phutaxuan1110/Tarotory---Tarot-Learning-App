import type { UserState } from '@/types';

export const STORAGE_KEY = 'tarot78:user';
export const SCHEMA_VERSION = 2;

export const DEFAULT_STATE: UserState = {
  schemaVersion: SCHEMA_VERSION,
  progress: {},
  notes: {},
  collections: [],
  quizAttempts: [],
  studyDays: {},
  achievements: [],
  settings: {
    dailyGoalCards: 5,
    weeklyGoalCards: 25,
    hideNamesInFlashcards: false,
    reduceMotion: false,
    notificationsEnabled: false,
    reviewReminderHour: 20,
  },
  xp: 0,
  lastOpenedCardId: null,
  dailyCard: null,
  grantedXpKeys: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Nâng cấp dữ liệu cũ lên schema hiện tại.
 * Mỗi bước chỉ thêm trường còn thiếu, không xóa dữ liệu người dùng.
 */
export function migrate(input: Record<string, unknown>): UserState {
  const data = { ...input };
  const version = typeof data.schemaVersion === 'number' ? data.schemaVersion : 1;

  if (version < 2) {
    // v1 chưa có nhật ký học theo ngày và danh sách khóa XP đã cấp.
    data.studyDays ??= {};
    data.grantedXpKeys ??= [];
  }

  const settings = isRecord(data.settings) ? data.settings : {};

  return {
    ...DEFAULT_STATE,
    ...data,
    schemaVersion: SCHEMA_VERSION,
    progress: isRecord(data.progress) ? (data.progress as UserState['progress']) : {},
    notes: isRecord(data.notes) ? (data.notes as UserState['notes']) : {},
    collections: Array.isArray(data.collections) ? (data.collections as UserState['collections']) : [],
    quizAttempts: Array.isArray(data.quizAttempts)
      ? (data.quizAttempts as UserState['quizAttempts'])
      : [],
    studyDays: isRecord(data.studyDays) ? (data.studyDays as UserState['studyDays']) : {},
    achievements: Array.isArray(data.achievements)
      ? (data.achievements as UserState['achievements'])
      : [],
    grantedXpKeys: Array.isArray(data.grantedXpKeys) ? (data.grantedXpKeys as string[]) : [],
    settings: { ...DEFAULT_STATE.settings, ...settings },
    xp: typeof data.xp === 'number' ? data.xp : 0,
  };
}

/**
 * Đọc dữ liệu người dùng. Nếu dữ liệu cục bộ bị lỗi, giữ lại bản hỏng dưới
 * khóa dự phòng rồi khởi tạo lại từ mặc định, để người dùng không bị màn hình trắng.
 */
export function loadState(storage: Storage | undefined = safeStorage()): UserState {
  if (!storage) return { ...DEFAULT_STATE };
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) throw new Error('Dữ liệu không đúng định dạng');
    return migrate(parsed);
  } catch (error) {
    console.error('Không đọc được dữ liệu học tập, đã khởi tạo lại.', error);
    try {
      const broken = storage.getItem(STORAGE_KEY);
      if (broken) storage.setItem(`${STORAGE_KEY}:broken`, broken);
    } catch {
      // Không làm gì thêm nếu ngay cả việc sao lưu cũng thất bại.
    }
    return { ...DEFAULT_STATE };
  }
}

export function saveState(state: UserState, storage: Storage | undefined = safeStorage()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.error('Không lưu được dữ liệu học tập.', error);
    return false;
  }
}

export function clearState(storage: Storage | undefined = safeStorage()): void {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Không xóa được dữ liệu học tập.', error);
  }
}

/** localStorage có thể bị chặn ở chế độ riêng tư, nên luôn truy cập qua hàm này. */
export function safeStorage(): Storage | undefined {
  try {
    if (typeof window === 'undefined') return undefined;
    const probe = '__tarot78_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return undefined;
  }
}
