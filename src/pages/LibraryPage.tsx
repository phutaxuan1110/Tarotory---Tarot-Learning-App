import { useMemo, useState } from 'react';
import { LayoutGrid, List, Search, SlidersHorizontal } from 'lucide-react';
import { CardGrid, CardList, STATUS_LABELS } from '@/components/cards/CardPreview';
import { Header, Screen } from '@/components/layout';
import { Button, Chip, EmptyState, SegmentedControl } from '@/components/ui';
import { BottomSheet } from '@/components/ui/Overlays';
import { SUITS, SUIT_LABELS, cards } from '@/data/cards';
import { isDue } from '@/services/srs';
import { useAppStore } from '@/store/useAppStore';
import type { LearningStatus, Suit, TarotCard } from '@/types';
import { normalize } from '@/utils';

type ArcanaFilter = 'all' | 'major' | 'minor';
type SortKey = 'deck' | 'name' | 'memory';

const SORT_LABELS: Record<SortKey, string> = {
  deck: 'Thứ tự bộ bài',
  name: 'Tên A→Z',
  memory: 'Mức ghi nhớ',
};

export default function LibraryPage() {
  const progress = useAppStore((s) => s.progress);

  const [query, setQuery] = useState('');
  const [arcana, setArcana] = useState<ArcanaFilter>('all');
  const [suits, setSuits] = useState<Suit[]>([]);
  const [statuses, setStatuses] = useState<LearningStatus[]>([]);
  const [onlyFavorite, setOnlyFavorite] = useState(false);
  const [onlyDue, setOnlyDue] = useState(false);
  const [sort, setSort] = useState<SortKey>('deck');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeFilterCount =
    (arcana !== 'all' ? 1 : 0) +
    suits.length +
    statuses.length +
    (onlyFavorite ? 1 : 0) +
    (onlyDue ? 1 : 0);

  const visible = useMemo(() => {
    const needle = normalize(query);
    const now = new Date();

    const filtered = cards.filter((card: TarotCard) => {
      if (arcana !== 'all' && card.arcana !== arcana) return false;
      if (suits.length && (!card.suit || !suits.includes(card.suit))) return false;

      const entry = progress[card.id];
      const status = entry?.learningStatus ?? 'not_started';
      if (statuses.length && !statuses.includes(status)) return false;
      if (onlyFavorite && !entry?.favorite) return false;
      if (onlyDue && !isDue(entry, now)) return false;

      if (needle) {
        const haystack = normalize(
          [card.nameEn, card.nameVi, card.rank ?? '', ...card.keywords].join(' '),
        );
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    if (sort === 'name') {
      sorted.sort((a, b) => a.nameEn.localeCompare(b.nameEn));
    } else if (sort === 'memory') {
      sorted.sort(
        (a, b) =>
          (progress[b.id]?.memoryLevel ?? 0) - (progress[a.id]?.memoryLevel ?? 0) ||
          a.nameEn.localeCompare(b.nameEn),
      );
    }
    return sorted;
  }, [query, arcana, suits, statuses, onlyFavorite, onlyDue, sort, progress]);

  function toggleSuit(suit: Suit) {
    setSuits((list) => (list.includes(suit) ? list.filter((s) => s !== suit) : [...list, suit]));
  }

  function toggleStatus(status: LearningStatus) {
    setStatuses((list) =>
      list.includes(status) ? list.filter((s) => s !== status) : [...list, status],
    );
  }

  function resetFilters() {
    setArcana('all');
    setSuits([]);
    setStatuses([]);
    setOnlyFavorite(false);
    setOnlyDue(false);
  }

  return (
    <>
      <Header
        title="Thư viện"
        subtitle={`${visible.length} trong 78 lá`}
        actions={
          <button
            type="button"
            aria-label={layout === 'grid' ? 'Chuyển sang dạng danh sách' : 'Chuyển sang dạng lưới'}
            onClick={() => setLayout((l) => (l === 'grid' ? 'list' : 'grid'))}
            className="tap grid place-items-center rounded-lg text-ivory/85 active:bg-white/5"
          >
            {layout === 'grid' ? (
              <List aria-hidden="true" className="size-5" />
            ) : (
              <LayoutGrid aria-hidden="true" className="size-5" />
            )}
          </button>
        }
      />

      <Screen className="flex flex-col gap-3">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm tên hoặc từ khóa"
              aria-label="Tìm trong thư viện"
              className="w-full rounded-xl border border-line/70 bg-surface/70 py-2.5 pl-9 pr-3 text-ivory placeholder:text-faint"
            />
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            aria-label="Mở bộ lọc"
            className="tap relative grid shrink-0 place-items-center rounded-xl border border-line/70 bg-surface/70 px-3 text-ivory active:bg-raised"
          >
            <SlidersHorizontal aria-hidden="true" className="size-5" />
            {activeFilterCount > 0 ? (
              <span className="absolute -right-1 -top-1 grid size-[1.125rem] place-items-center rounded-full bg-gold font-numeral text-[0.5625rem] font-bold text-[#241c07]">
                {activeFilterCount}
              </span>
            ) : null}
          </button>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            title="Không có lá nào khớp"
            description="Thử bỏ một vài bộ lọc, hoặc tìm bằng từ khóa khác."
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  resetFilters();
                  setQuery('');
                }}
              >
                Xóa hết bộ lọc
              </Button>
            }
          />
        ) : layout === 'grid' ? (
          <CardGrid cards={visible} />
        ) : (
          <CardList cards={visible} />
        )}
      </Screen>

      <BottomSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Bộ lọc và sắp xếp"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" block onClick={resetFilters}>
              Xóa hết
            </Button>
            <Button block onClick={() => setFiltersOpen(false)}>
              Xem {visible.length} lá
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <div>
            <p className="label-eyebrow mb-1.5">Nhóm</p>
            <SegmentedControl
              ariaLabel="Lọc theo nhóm"
              value={arcana}
              onChange={setArcana}
              options={[
                { value: 'all', label: 'Tất cả' },
                { value: 'major', label: 'Ẩn Chính' },
                { value: 'minor', label: 'Ẩn Phụ' },
              ]}
            />
          </div>

          <div>
            <p className="label-eyebrow mb-1.5">Bộ</p>
            <div className="flex flex-wrap gap-1.5">
              {SUITS.map((suit) => (
                <Chip key={suit} active={suits.includes(suit)} onClick={() => toggleSuit(suit)}>
                  {SUIT_LABELS[suit]}
                </Chip>
              ))}
            </div>
          </div>

          <div>
            <p className="label-eyebrow mb-1.5">Trạng thái học</p>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(STATUS_LABELS) as LearningStatus[]).map((status) => (
                <Chip
                  key={status}
                  active={statuses.includes(status)}
                  onClick={() => toggleStatus(status)}
                >
                  {STATUS_LABELS[status]}
                </Chip>
              ))}
            </div>
          </div>

          <div>
            <p className="label-eyebrow mb-1.5">Lọc nhanh</p>
            <div className="flex flex-wrap gap-1.5">
              <Chip active={onlyFavorite} onClick={() => setOnlyFavorite((v) => !v)}>
                Lá yêu thích
              </Chip>
              <Chip active={onlyDue} onClick={() => setOnlyDue((v) => !v)}>
                Cần ôn
              </Chip>
            </div>
          </div>

          <div>
            <p className="label-eyebrow mb-1.5">Sắp xếp</p>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
                <Chip key={key} active={sort === key} onClick={() => setSort(key)}>
                  {SORT_LABELS[key]}
                </Chip>
              ))}
            </div>
          </div>
        </div>
      </BottomSheet>
    </>
  );
}
