import { useState } from 'react';
import { Check, FolderPlus } from 'lucide-react';
import { Button } from '@/components/ui';
import { BottomSheet } from '@/components/ui/Overlays';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils';

const SUGGESTED = ['Love Reading', 'Career Reading', 'Hard Cards', 'Exam Review'];

/**
 * Chọn bộ sưu tập cho một lá bài. Không có bộ nào được thêm lá tự động;
 * mọi thay đổi đều do người dùng bấm.
 */
export function CollectionPicker({
  cardId,
  open,
  onClose,
}: {
  cardId: string;
  open: boolean;
  onClose: () => void;
}) {
  const collections = useAppStore((s) => s.collections);
  const createCollection = useAppStore((s) => s.createCollection);
  const toggleCardInCollection = useAppStore((s) => s.toggleCardInCollection);
  const [name, setName] = useState('');

  function addCollection(value: string) {
    const trimmed = value.trim();
    if (!trimmed) return;
    const created = createCollection(trimmed);
    toggleCardInCollection(created.id, cardId);
    setName('');
  }

  const existingNames = new Set(collections.map((c) => c.name.toLowerCase()));

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Bộ sưu tập"
      footer={
        <Button block variant="secondary" onClick={onClose}>
          Xong
        </Button>
      }
    >
      <ul className="flex flex-col gap-1.5">
        {collections.map((collection) => {
          const included = collection.cardIds.includes(cardId);
          return (
            <li key={collection.id}>
              <button
                type="button"
                onClick={() => toggleCardInCollection(collection.id, cardId)}
                aria-pressed={included}
                className={cn(
                  'tap flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left',
                  included
                    ? 'border-gold/60 bg-gold/10 text-gold-soft'
                    : 'border-line/70 bg-surface/70 text-ivory active:bg-raised',
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate text-[0.9375rem]">{collection.name}</span>
                  <span className="block text-2xs text-muted">{collection.cardIds.length} lá</span>
                </span>
                {included ? <Check aria-hidden="true" className="size-4 shrink-0" /> : null}
              </button>
            </li>
          );
        })}
      </ul>

      {collections.length === 0 ? (
        <p className="mt-1 text-[0.875rem] text-faint">
          Chưa có bộ sưu tập nào. Tạo một bộ ở dưới, hoặc chọn một gợi ý.
        </p>
      ) : null}

      <div className="mt-4">
        <label htmlFor="new-collection" className="label-eyebrow">
          Tạo bộ sưu tập mới
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="new-collection"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Tên bộ sưu tập"
            className="min-w-0 flex-1 rounded-xl border border-line/70 bg-surface/70 px-3 py-2.5 text-ivory placeholder:text-faint"
          />
          <Button disabled={!name.trim()} onClick={() => addCollection(name)}>
            Tạo
          </Button>
        </div>
      </div>

      <div className="mt-3">
        <p className="label-eyebrow mb-1.5">Gợi ý</p>
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED.filter((s) => !existingNames.has(s.toLowerCase())).map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => addCollection(suggestion)}
              className="tap inline-flex items-center gap-1.5 rounded-full border border-line/70 bg-surface/60 px-3 py-2 text-[0.8125rem] text-muted active:bg-raised"
            >
              <FolderPlus aria-hidden="true" className="size-3.5" />
              {suggestion}
            </button>
          ))}
        </div>
      </div>
    </BottomSheet>
  );
}
