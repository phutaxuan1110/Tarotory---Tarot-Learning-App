import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layers, ListChecks, Play, Shuffle } from 'lucide-react';
import { Header, Screen } from '@/components/layout';
import { Button, Chip, ProgressBar } from '@/components/ui';
import { SUITS, SUIT_LABELS, cards, cardsOfSuit, majorArcana } from '@/data/cards';
import { isDue } from '@/services/srs';
import { useAppStore } from '@/store/useAppStore';
import type { TarotCard } from '@/types';
import { percent } from '@/utils';

export type ScopeKey =
  | 'major'
  | 'minor'
  | 'wands'
  | 'cups'
  | 'swords'
  | 'pentacles'
  | 'not-started'
  | 'weak'
  | 'due'
  | 'favorite'
  | 'all'
  | `collection:${string}`;

/** Danh sách lá bài ứng với một phạm vi học. Dùng chung cho Learn, Flashcard và Quiz. */
export function resolveScope(
  scope: ScopeKey,
  progress: Record<string, { learningStatus: string; favorite: boolean; correctCount: number; incorrectCount: number; nextReview: string | null }>,
  collections: Array<{ id: string; cardIds: string[] }>,
  now: Date = new Date(),
): TarotCard[] {
  if (scope === 'major') return majorArcana;
  if (scope === 'minor') return cards.filter((c) => c.arcana === 'minor');
  if (scope === 'all') return cards;
  if (SUITS.includes(scope as never)) return cardsOfSuit(scope as (typeof SUITS)[number]);

  if (scope === 'not-started') {
    return cards.filter((c) => (progress[c.id]?.learningStatus ?? 'not_started') === 'not_started');
  }
  if (scope === 'favorite') return cards.filter((c) => progress[c.id]?.favorite);
  if (scope === 'due') {
    return cards.filter((c) => {
      const entry = progress[c.id];
      return entry ? isDue(entry as never, now) : false;
    });
  }
  if (scope === 'weak') {
    return cards.filter((c) => {
      const entry = progress[c.id];
      if (!entry) return false;
      const attempts = entry.correctCount + entry.incorrectCount;
      return attempts > 0 && percent(entry.correctCount, attempts) < 70;
    });
  }
  if (scope.startsWith('collection:')) {
    const id = scope.slice('collection:'.length);
    const collection = collections.find((c) => c.id === id);
    if (!collection) return [];
    return cards.filter((c) => collection.cardIds.includes(c.id));
  }
  return cards;
}

export default function LearnPage() {
  const navigate = useNavigate();
  const progress = useAppStore((s) => s.progress);
  const collections = useAppStore((s) => s.collections);

  const [scope, setScope] = useState<ScopeKey>('major');

  const scopeOptions = useMemo(() => {
    const base: Array<{ key: ScopeKey; label: string }> = [
      { key: 'major', label: 'Ẩn Chính' },
      { key: 'minor', label: 'Ẩn Phụ' },
      ...SUITS.map((suit) => ({ key: suit as ScopeKey, label: SUIT_LABELS[suit] })),
      { key: 'not-started', label: 'Chưa học' },
      { key: 'weak', label: 'Còn yếu' },
      { key: 'due', label: 'Cần ôn' },
      { key: 'favorite', label: 'Yêu thích' },
      { key: 'all', label: 'Cả 78 lá' },
    ];
    return [
      ...base,
      ...collections.map((c) => ({ key: `collection:${c.id}` as ScopeKey, label: c.name })),
    ];
  }, [collections]);

  const selected = useMemo(
    () => resolveScope(scope, progress as never, collections),
    [scope, progress, collections],
  );

  const learned = selected.filter(
    (c) => (progress[c.id]?.learningStatus ?? 'not_started') !== 'not_started',
  ).length;
  const mastered = selected.filter((c) => progress[c.id]?.learningStatus === 'mastered').length;

  const empty = selected.length === 0;

  return (
    <>
      <Header title="Học" subtitle="Chọn phạm vi rồi bắt đầu một phiên" />

      <Screen className="flex flex-col gap-4">
        <section>
          <p className="label-eyebrow mb-2">Phạm vi học</p>
          <div className="flex flex-wrap gap-1.5">
            {scopeOptions.map((option) => (
              <Chip key={option.key} active={scope === option.key} onClick={() => setScope(option.key)}>
                {option.label}
              </Chip>
            ))}
          </div>
        </section>

        <section className="panel p-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-base text-ivory">
              {selected.length} lá trong phạm vi
            </h2>
            <span className="font-numeral text-2xs text-muted">{mastered} thành thạo</span>
          </div>
          <div className="mt-2">
            <ProgressBar value={learned} max={Math.max(selected.length, 1)} label="Đã bắt đầu học" />
          </div>
          <p className="mt-1.5 text-2xs text-faint">
            {empty
              ? 'Phạm vi này hiện chưa có lá nào. Chọn phạm vi khác để bắt đầu.'
              : `Đã bắt đầu ${learned}/${selected.length} lá.`}
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <Button
            block
            size="lg"
            disabled={empty}
            onClick={() => navigate(`/learn/session?scope=${encodeURIComponent(scope)}`)}
          >
            <Play aria-hidden="true" className="size-4" />
            Bắt đầu phiên học
          </Button>

          <Button
            block
            size="lg"
            variant="secondary"
            disabled={empty}
            onClick={() => navigate(`/flashcards?scope=${encodeURIComponent(scope)}`)}
          >
            <Layers aria-hidden="true" className="size-4" />
            Học bằng flashcard
          </Button>

          <Button
            block
            size="lg"
            variant="secondary"
            disabled={selected.length < 4}
            onClick={() => navigate(`/quiz?scope=${encodeURIComponent(scope)}`)}
          >
            <ListChecks aria-hidden="true" className="size-4" />
            Làm quiz
          </Button>

          {selected.length < 4 && !empty ? (
            <p className="text-2xs text-faint">
              Quiz cần ít nhất 4 lá trong phạm vi để tạo được phương án nhiễu.
            </p>
          ) : null}

          <Button
            block
            variant="ghost"
            disabled={empty}
            onClick={() => navigate(`/flashcards?scope=${encodeURIComponent(scope)}&shuffle=1`)}
          >
            <Shuffle aria-hidden="true" className="size-4" />
            Trộn thẻ rồi học
          </Button>
        </section>
      </Screen>
    </>
  );
}
