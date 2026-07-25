import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Maximize2, Minimize2, Shuffle } from 'lucide-react';
import { Flashcard, GradeBar } from '@/components/flashcards/Flashcard';
import { Header, Screen } from '@/components/layout';
import { Button, EmptyState, ProgressBar } from '@/components/ui';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { useAppStore } from '@/store/useAppStore';
import { resolveScope, type ScopeKey } from './LearnPage';
import { shuffle } from '@/utils';
import type { Grade } from '@/types';

export default function FlashcardPage() {
  const [params] = useSearchParams();
  const scope = (params.get('scope') ?? 'major') as ScopeKey;
  const shuffleAtStart = params.get('shuffle') === '1';

  const progress = useAppStore((s) => s.progress);
  const collections = useAppStore((s) => s.collections);
  const gradeCard = useAppStore((s) => s.gradeCard);
  const markLearned = useAppStore((s) => s.markLearned);
  const hideNamesSetting = useAppStore((s) => s.settings.hideNamesInFlashcards);

  const base = useMemo(
    () => resolveScope(scope, progress as never, collections),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scope],
  );

  const [order, setOrder] = useState(() => (shuffleAtStart ? shuffle(base) : base));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reversed, setReversed] = useState(false);
  const [hideNames, setHideNames] = useState(hideNamesSetting);
  const [fullscreen, setFullscreen] = useState(false);

  const card = order[index];
  useStudyTimer(card?.id);

  if (!order.length) {
    return (
      <>
        <Header title="Flashcard" back />
        <Screen>
          <EmptyState
            title="Phạm vi này chưa có lá nào"
            description="Quay lại trang Học và chọn một phạm vi khác."
            action={
              <Link to="/learn">
                <Button size="sm">Về trang Học</Button>
              </Link>
            }
          />
        </Screen>
      </>
    );
  }

  function move(step: number) {
    setFlipped(false);
    setReversed(false);
    setIndex((i) => (i + step + order.length) % order.length);
  }

  function handleGrade(value: Grade) {
    if (!card) return;
    if ((progress[card.id]?.learningStatus ?? 'not_started') === 'not_started') {
      markLearned(card.id);
    }
    gradeCard(card.id, value);
    move(1);
  }

  const content = (
    <>
      <ProgressBar value={index + 1} max={order.length} label="Tiến độ bộ thẻ" />

      <Flashcard
        card={card}
        reversed={reversed}
        flipped={flipped}
        hideName={hideNames}
        onFlip={() => setFlipped((f) => !f)}
        onNext={() => move(1)}
        onPrev={() => move(-1)}
      />

      <div className="flex flex-wrap justify-center gap-1.5">
        <Button size="sm" variant="secondary" onClick={() => setReversed((r) => !r)}>
          {reversed ? 'Về lá xuôi' : 'Xem lá đảo'}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setOrder((list) => shuffle(list));
            setIndex(0);
            setFlipped(false);
            setReversed(false);
          }}
        >
          <Shuffle aria-hidden="true" className="size-3.5" />
          Trộn thẻ
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setHideNames((h) => !h)}>
          {hideNames ? (
            <>
              <Eye aria-hidden="true" className="size-3.5" />
              Hiện tên
            </>
          ) : (
            <>
              <EyeOff aria-hidden="true" className="size-3.5" />
              Ẩn tên
            </>
          )}
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setFullscreen((f) => !f)}>
          {fullscreen ? (
            <>
              <Minimize2 aria-hidden="true" className="size-3.5" />
              Thu nhỏ
            </>
          ) : (
            <>
              <Maximize2 aria-hidden="true" className="size-3.5" />
              Toàn màn hình
            </>
          )}
        </Button>
      </div>

      <div>
        <p className="label-eyebrow mb-2 text-center">Bạn nhớ lá này ở mức nào?</p>
        <GradeBar onGrade={handleGrade} />
      </div>

      <Link
        to={`/card/${card.slug}`}
        className="text-center text-[0.8125rem] text-royal-soft underline underline-offset-2"
      >
        Mở trang chi tiết
      </Link>
    </>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-base">
        <div className="mx-auto flex min-h-full max-w-[480px] flex-col gap-4 px-gutter pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+1rem)]">
          {content}
        </div>
      </div>
    );
  }

  return (
    <>
      <Header title="Flashcard" subtitle={`${index + 1} / ${order.length}`} back />
      <Screen className="flex flex-col gap-4">{content}</Screen>
    </>
  );
}
