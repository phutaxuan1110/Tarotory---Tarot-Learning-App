import type { UserState } from '@/types';
import { SCHEMA_VERSION, migrate } from './storage';

export interface BackupFile {
  app: 'tarot78';
  schemaVersion: number;
  exportedAt: string;
  state: UserState;
}

export function createBackup(state: UserState): BackupFile {
  return {
    app: 'tarot78',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    state,
  };
}

export function backupFilename(date: Date = new Date()): string {
  const stamp = date.toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return `tarot78-backup-${stamp}.json`;
}

export type ImportResult =
  | { ok: true; state: UserState; warning?: string }
  | { ok: false; error: string };

/** Kiểm tra file người dùng nhập vào trước khi ghi đè dữ liệu hiện có. */
export function parseBackup(text: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'File không phải JSON hợp lệ.' };
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return { ok: false, error: 'Nội dung file không đúng định dạng bản sao lưu.' };
  }

  const record = parsed as Record<string, unknown>;
  if (record.app !== 'tarot78') {
    return { ok: false, error: 'File này không phải bản sao lưu của Tarot 78.' };
  }
  if (typeof record.state !== 'object' || record.state === null) {
    return { ok: false, error: 'Bản sao lưu thiếu phần dữ liệu học tập.' };
  }

  const state = migrate(record.state as Record<string, unknown>);
  const fileVersion = typeof record.schemaVersion === 'number' ? record.schemaVersion : 1;
  const warning =
    fileVersion < SCHEMA_VERSION
      ? `Bản sao lưu dùng schema v${fileVersion}, đã nâng lên v${SCHEMA_VERSION}.`
      : undefined;

  return { ok: true, state, warning };
}

export function downloadBackup(state: UserState): void {
  const blob = new Blob([JSON.stringify(createBackup(state), null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = backupFilename();
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
