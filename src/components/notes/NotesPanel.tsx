import { useEffect, useRef, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui';
import { ConfirmDialog } from '@/components/ui/Overlays';
import { useAppStore } from '@/store/useAppStore';
import { formatDate } from '@/utils';
import type { JournalEntry } from '@/types';

/**
 * Hằng số dùng chung cho trường hợp lá bài chưa có nhật ký.
 * Nếu selector trả về mảng rỗng mới mỗi lần gọi, Zustand sẽ coi là dữ liệu đã
 * đổi và render lại vô hạn.
 */
const NO_ENTRIES: JournalEntry[] = [];

type SaveState = 'idle' | 'saving' | 'saved';

const FIELDS = [
  { key: 'personalNotes', label: 'Ghi chú cá nhân', placeholder: 'Điều bạn muốn nhớ về lá này…' },
  { key: 'experience', label: 'Trải nghiệm', placeholder: 'Lá này đã xuất hiện với bạn thế nào?' },
  {
    key: 'interpretation',
    label: 'Cách bạn diễn giải',
    placeholder: 'Cách hiểu riêng của bạn, khác gì so với tài liệu?',
  },
] as const;

/** Ô ghi chú tự lưu sau khi ngừng gõ, kèm chỉ báo trạng thái đã lưu. */
function AutosaveField({
  cardId,
  fieldKey,
  label,
  placeholder,
}: {
  cardId: string;
  fieldKey: (typeof FIELDS)[number]['key'];
  label: string;
  placeholder: string;
}) {
  const stored = useAppStore((s) => s.notes[cardId]?.[fieldKey] ?? '');
  const saveNotes = useAppStore((s) => s.saveNotes);

  const [value, setValue] = useState(stored);
  const [state, setState] = useState<SaveState>('idle');
  const timer = useRef<number | null>(null);

  // Khi đổi sang lá khác, nạp lại nội dung đã lưu của lá đó.
  useEffect(() => {
    setValue(stored);
    setState('idle');
  }, [cardId, stored]);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  function onChange(next: string) {
    setValue(next);
    setState('saving');
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      saveNotes(cardId, { [fieldKey]: next });
      setState('saved');
      window.setTimeout(() => setState('idle'), 1600);
    }, 600);
  }

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <label htmlFor={`${fieldKey}-${cardId}`} className="label-eyebrow">
          {label}
        </label>
        <span aria-live="polite" className="text-2xs text-faint">
          {state === 'saving' ? 'Đang lưu…' : state === 'saved' ? 'Đã lưu' : ''}
        </span>
      </div>
      <textarea
        id={`${fieldKey}-${cardId}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={3}
        className="w-full resize-y rounded-xl border border-line/70 bg-surface/70 p-3 text-[0.9375rem] leading-relaxed text-ivory placeholder:text-faint"
      />
    </div>
  );
}

export function NotesPanel({ cardId }: { cardId: string }) {
  const entries = useAppStore((s) => s.notes[cardId]?.journalEntries ?? NO_ENTRIES);
  const addJournalEntry = useAppStore((s) => s.addJournalEntry);
  const updateJournalEntry = useAppStore((s) => s.updateJournalEntry);
  const deleteJournalEntry = useAppStore((s) => s.deleteJournalEntry);

  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  function submitDraft() {
    const content = draft.trim();
    if (!content) return;
    addJournalEntry(cardId, content);
    setDraft('');
  }

  function commitEdit() {
    if (!editingId) return;
    const content = editingText.trim();
    if (content) updateJournalEntry(cardId, editingId, content);
    setEditingId(null);
    setEditingText('');
  }

  return (
    <div className="flex flex-col gap-4">
      {FIELDS.map((field) => (
        <AutosaveField
          key={field.key}
          cardId={cardId}
          fieldKey={field.key}
          label={field.label}
          placeholder={field.placeholder}
        />
      ))}

      <div>
        <p className="label-eyebrow mb-1">Nhật ký</p>
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Thêm một mục nhật ký mới…"
          rows={3}
          aria-label="Nội dung mục nhật ký mới"
          className="w-full resize-y rounded-xl border border-line/70 bg-surface/70 p-3 text-[0.9375rem] leading-relaxed text-ivory placeholder:text-faint"
        />
        <Button
          block
          className="mt-2"
          variant="secondary"
          disabled={!draft.trim()}
          onClick={submitDraft}
        >
          Lưu mục nhật ký
        </Button>
      </div>

      {entries.length ? (
        <ul className="flex flex-col gap-2">
          {entries.map((entry) => (
            <li key={entry.id} className="rounded-xl border border-line/60 bg-surface/60 p-3">
              {editingId === entry.id ? (
                <>
                  <textarea
                    value={editingText}
                    onChange={(event) => setEditingText(event.target.value)}
                    rows={4}
                    aria-label="Sửa mục nhật ký"
                    className="w-full resize-y rounded-lg border border-line/70 bg-base/60 p-2.5 text-[0.9375rem] leading-relaxed text-ivory"
                  />
                  <div className="mt-2 flex gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      block
                      onClick={() => {
                        setEditingId(null);
                        setEditingText('');
                      }}
                    >
                      Hủy
                    </Button>
                    <Button size="sm" block onClick={commitEdit}>
                      Lưu thay đổi
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="whitespace-pre-wrap text-[0.9375rem] leading-relaxed text-ivory/90">
                    {entry.content}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-2xs text-faint">
                      {formatDate(entry.createdAt)}
                      {entry.updatedAt !== entry.createdAt
                        ? ` · sửa ${formatDate(entry.updatedAt)}`
                        : ''}
                    </span>
                    <span className="flex gap-1">
                      <button
                        type="button"
                        aria-label="Sửa mục nhật ký"
                        onClick={() => {
                          setEditingId(entry.id);
                          setEditingText(entry.content);
                        }}
                        className="tap grid place-items-center rounded-lg text-muted active:bg-white/5"
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Xóa mục nhật ký"
                        onClick={() => setPendingDelete(entry.id)}
                        className="tap grid place-items-center rounded-lg text-red-300/80 active:bg-white/5"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </span>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[0.875rem] text-faint">Chưa có mục nhật ký nào cho lá này.</p>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Xóa mục nhật ký"
        message="Mục nhật ký này sẽ bị xóa khỏi thiết bị và không khôi phục được."
        confirmLabel="Xóa"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) deleteJournalEntry(cardId, pendingDelete);
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
