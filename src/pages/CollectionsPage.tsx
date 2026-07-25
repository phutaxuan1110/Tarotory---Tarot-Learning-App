import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderPlus, Heart, Pencil, Trash2 } from 'lucide-react';
import { CardImage } from '@/components/cards/CardImage';
import { Header, Screen } from '@/components/layout';
import { Button, EmptyState } from '@/components/ui';
import { BottomSheet, ConfirmDialog, useToast } from '@/components/ui/Overlays';
import { cards } from '@/data/cards';
import { useAppStore } from '@/store/useAppStore';

const SUGGESTED = ['Love Reading', 'Career Reading', 'Hard Cards', 'Exam Review'];

export default function CollectionsPage() {
  const toast = useToast();
  const collections = useAppStore((s) => s.collections);
  const progress = useAppStore((s) => s.progress);
  const createCollection = useAppStore((s) => s.createCollection);
  const renameCollection = useAppStore((s) => s.renameCollection);
  const deleteCollection = useAppStore((s) => s.deleteCollection);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  const favorites = cards.filter((card) => progress[card.id]?.favorite);
  const existingNames = new Set(collections.map((c) => c.name.toLowerCase()));

  function submitCreate(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    createCollection(trimmed);
    toast.show(`Đã tạo bộ sưu tập ${trimmed}`, 'success');
    setNewName('');
    setCreateOpen(false);
  }

  return (
    <>
      <Header
        title="Bộ sưu tập"
        subtitle="Lá yêu thích và các bộ do bạn tạo"
        back
        actions={
          <button
            type="button"
            aria-label="Tạo bộ sưu tập mới"
            onClick={() => setCreateOpen(true)}
            className="tap grid place-items-center rounded-lg text-ivory/85 active:bg-white/5"
          >
            <FolderPlus aria-hidden="true" className="size-5" />
          </button>
        }
      />

      <Screen className="flex flex-col gap-4">
        {/* Lá yêu thích */}
        <section className="panel p-4">
          <div className="flex items-baseline justify-between">
            <p className="label-eyebrow flex items-center gap-1">
              <Heart aria-hidden="true" className="size-3" />
              Lá yêu thích
            </p>
            <span className="font-numeral text-2xs text-muted">{favorites.length} lá</span>
          </div>
          {favorites.length ? (
            <ul className="mt-3 grid grid-cols-5 gap-2">
              {favorites.map((card) => (
                <li key={card.id}>
                  <Link to={`/card/${card.slug}`} aria-label={card.displayName}>
                    <div className="card-frame aspect-[250/429] w-full">
                      <CardImage card={card} thumb className="h-full w-full" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[0.875rem] text-faint">
              Chưa có lá nào. Bấm hình trái tim ở một lá bài để thêm vào đây.
            </p>
          )}
        </section>

        {/* Các bộ sưu tập */}
        {collections.length === 0 ? (
          <EmptyState
            icon={<FolderPlus aria-hidden="true" className="size-6" />}
            title="Chưa có bộ sưu tập nào"
            description="Tạo một bộ để nhóm các lá theo chủ đề bạn đang học. Lá chỉ được thêm khi bạn tự chọn."
            action={
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                Tạo bộ đầu tiên
              </Button>
            }
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {collections.map((collection) => {
              const items = cards.filter((card) => collection.cardIds.includes(card.id));
              return (
                <li key={collection.id} className="panel p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-display text-[1.0625rem] text-ivory">
                        {collection.name}
                      </p>
                      <p className="text-2xs text-muted">{items.length} lá</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        aria-label={`Đổi tên bộ ${collection.name}`}
                        onClick={() => {
                          setRenamingId(collection.id);
                          setRenameText(collection.name);
                        }}
                        className="tap grid place-items-center rounded-lg text-muted active:bg-white/5"
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Xóa bộ ${collection.name}`}
                        onClick={() => setPendingDelete(collection.id)}
                        className="tap grid place-items-center rounded-lg text-red-300/80 active:bg-white/5"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </div>
                  </div>

                  {items.length ? (
                    <>
                      <ul className="mt-3 grid grid-cols-5 gap-2">
                        {items.map((card) => (
                          <li key={card.id}>
                            <Link to={`/card/${card.slug}`} aria-label={card.displayName}>
                              <div className="card-frame aspect-[250/429] w-full">
                                <CardImage card={card} thumb className="h-full w-full" />
                              </div>
                            </Link>
                          </li>
                        ))}
                      </ul>
                      <Link
                        to={`/learn?scope=collection:${collection.id}`}
                        className="mt-3 inline-block text-[0.8125rem] text-royal-soft underline underline-offset-2"
                      >
                        Học bộ này
                      </Link>
                    </>
                  ) : (
                    <p className="mt-2 text-[0.875rem] text-faint">
                      Bộ này còn trống. Mở một lá bài rồi bấm biểu tượng thư mục để thêm vào.
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Screen>

      {/* Tạo bộ mới */}
      <BottomSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo bộ sưu tập"
        footer={
          <Button block disabled={!newName.trim()} onClick={() => submitCreate(newName)}>
            Tạo bộ sưu tập
          </Button>
        }
      >
        <label htmlFor="collection-name" className="label-eyebrow">
          Tên bộ sưu tập
        </label>
        <input
          id="collection-name"
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          placeholder="Ví dụ: Ẩn Chính khó nhớ"
          className="mt-1 w-full rounded-xl border border-line/70 bg-surface/70 px-3 py-2.5 text-ivory placeholder:text-faint"
        />
        <p className="label-eyebrow mb-1.5 mt-4">Gợi ý</p>
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED.filter((s) => !existingNames.has(s.toLowerCase())).map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => submitCreate(suggestion)}
              className="tap rounded-full border border-line/70 bg-surface/60 px-3 py-2 text-[0.8125rem] text-muted active:bg-raised"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </BottomSheet>

      {/* Đổi tên */}
      <BottomSheet
        open={renamingId !== null}
        onClose={() => setRenamingId(null)}
        title="Đổi tên bộ sưu tập"
        footer={
          <Button
            block
            disabled={!renameText.trim()}
            onClick={() => {
              if (renamingId && renameText.trim()) renameCollection(renamingId, renameText.trim());
              setRenamingId(null);
            }}
          >
            Lưu tên mới
          </Button>
        }
      >
        <label htmlFor="rename-collection" className="label-eyebrow">
          Tên mới
        </label>
        <input
          id="rename-collection"
          value={renameText}
          onChange={(event) => setRenameText(event.target.value)}
          className="mt-1 w-full rounded-xl border border-line/70 bg-surface/70 px-3 py-2.5 text-ivory"
        />
      </BottomSheet>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Xóa bộ sưu tập"
        message="Bộ sưu tập sẽ bị xóa. Các lá bài và tiến độ học của bạn không bị ảnh hưởng."
        confirmLabel="Xóa bộ sưu tập"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            deleteCollection(pendingDelete);
            toast.show('Đã xóa bộ sưu tập', 'success');
          }
          setPendingDelete(null);
        }}
      />
    </>
  );
}
