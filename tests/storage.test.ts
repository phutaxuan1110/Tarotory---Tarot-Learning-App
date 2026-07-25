import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_STATE,
  SCHEMA_VERSION,
  STORAGE_KEY,
  loadState,
  migrate,
  saveState,
} from '@/services/storage';
import { createBackup, parseBackup } from '@/services/backup';

function fakeStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k) => map.get(k) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (k) => map.delete(k),
    setItem: (k, v) => void map.set(k, v),
  } as Storage;
}

describe('lưu trữ và migrate', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('lưu rồi đọc lại giữ nguyên dữ liệu', () => {
    const storage = fakeStorage();
    const state = {
      ...DEFAULT_STATE,
      xp: 320,
      progress: { 'the-fool': { ...DEFAULT_STATE.progress } as never },
    };
    expect(saveState(state, storage)).toBe(true);
    expect(loadState(storage).xp).toBe(320);
  });

  it('không có dữ liệu thì trả về mặc định', () => {
    expect(loadState(fakeStorage()).schemaVersion).toBe(SCHEMA_VERSION);
  });

  it('dữ liệu hỏng được giữ lại dưới khóa dự phòng và khởi tạo lại', () => {
    const storage = fakeStorage();
    storage.setItem(STORAGE_KEY, '{ khong phai json');
    const state = loadState(storage);
    expect(state.xp).toBe(0);
    expect(storage.getItem(`${STORAGE_KEY}:broken`)).toBe('{ khong phai json');
  });

  it('migrate từ v1 bổ sung trường mới mà không mất dữ liệu cũ', () => {
    const migrated = migrate({ schemaVersion: 1, xp: 90, progress: { a: { cardId: 'a' } } });
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.xp).toBe(90);
    expect(migrated.progress.a).toBeDefined();
    expect(migrated.studyDays).toEqual({});
    expect(migrated.grantedXpKeys).toEqual([]);
    expect(migrated.settings.dailyGoalCards).toBe(DEFAULT_STATE.settings.dailyGoalCards);
  });

  it('migrate chấp nhận trường sai kiểu mà không làm sập', () => {
    const migrated = migrate({ progress: 'sai kiểu', collections: 'sai kiểu', xp: 'sai kiểu' });
    expect(migrated.progress).toEqual({});
    expect(migrated.collections).toEqual([]);
    expect(migrated.xp).toBe(0);
  });
});

describe('sao lưu', () => {
  it('xuất rồi nhập lại cho ra cùng dữ liệu', () => {
    const state = { ...DEFAULT_STATE, xp: 1250 };
    const result = parseBackup(JSON.stringify(createBackup(state)));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state.xp).toBe(1250);
  });

  it('từ chối file không phải JSON', () => {
    const result = parseBackup('khong phai json');
    expect(result.ok).toBe(false);
  });

  it('từ chối file JSON của ứng dụng khác', () => {
    const result = parseBackup(JSON.stringify({ app: 'khac', state: {} }));
    expect(result.ok).toBe(false);
  });

  it('từ chối file thiếu phần state', () => {
    expect(parseBackup(JSON.stringify({ app: 'tarot78' })).ok).toBe(false);
  });

  it('nhận file schema cũ và báo đã nâng cấp', () => {
    const result = parseBackup(JSON.stringify({ app: 'tarot78', schemaVersion: 1, state: { xp: 5 } }));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.warning).toContain('v1');
      expect(result.state.schemaVersion).toBe(SCHEMA_VERSION);
    }
  });
});
