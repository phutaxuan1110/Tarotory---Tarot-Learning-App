import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CardImage } from '@/components/cards/CardImage';
import { GradeBar } from '@/components/flashcards/Flashcard';
import { Header, Screen } from '@/components/layout';
import { Button, EmptyState, ProgressBar } from '@/components/ui';
import { groupLabel, shortLabel } from '@/data/cards';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { useAppStore } from '@/store/useAppStore';
import { resolveScope, type ScopeKey } from './LearnPage';
import { formatDuration } from '@/utils';
import type { Grade } from '@/types';

export default function LearnSessionPage() {
  const [params] = useSearchParams();
  const scope = (params.get('scope') ?? 'major') as ScopeKey;

  const progress = useAppStore((s) => s.progress);
  const collections = useAppStore((s) => s.collections);
  const gradeCard = useAppStore((s) => s.gradeCard);
  const markLearned = useAppStore((s) => s.markLearned);

  // Danh sách được chốt khi mở phiên để việc chấm điểm không làm đổi thứ tự.
  const deck = useMemo(
    () => resolveScope(scope, progress as never, collections),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scope],
  );

  const [index, setIndex] = useState(0);
  const [graded, setGraded] = useState<Record<string, Grade>>({});
  const [startedAt] = useState(() => Date.now());
  const [finished, setFinished] = useState(false);

  const card = deck[index];
  useStudyTimer(card?.id);

  if (!deck.length) {
    return (
      <>
        <Header title="Phiên học" back />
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

  const doneCount = Object.keys(graded).length;
  const elapsed = Math.round((Date.now() - startedAt) / 1000);

  if (finished) {
    const counts = { again: 0, hard: 0, good: 0, mastered: 0 };
    for (const value of Object.values(graded)) counts[value] += 1;

    return (
      <>
        <Header title="Tổng kết phiên" back />
        <Screen className="flex flex-col gap-4">
          <section className="panel p-5 text-center">
            <p className="label-eyebrow">Đã học trong phiên này</p>
            <p className="mt-1 font-display text-5xl leading-none text-gold">{doneCount}</p>
            <p className="mt-2 text-[0.9375rem] text-ivory/85">
              trên {deck.length} lá · {formatDuration(elapsed)}
            </p>
          </section>

          <section className="panel p-4">
            <p className="label-eyebrow mb-2">Tự đánh giá</p>
            <dl className="grid grid-cols-4 gap-2 text-center">
              <div>
                <dt className="text-2xs text-faint">Làm lại</dt>
                <dd className="font-display text-xl text-red-200">{counts.again}</dd>
              </div>
              <div>
                <dt className="text-2xs text-faint">Khó</dt>
                <dd className="font-display text-xl text-amber-200">{counts.hard}</dd>
              </div>
              <div>
                <dt className="text-2xs text-faint">Tốt</dt>
                <dd className="font-display text-xl text-royal-soft">{counts.good}</dd>
              </div>
              <div>
                <dt className="text-2xs text-faint">Thành thạo</dt>
                <dd className="font-display text-xl text-gold">{counts.mastered}</dd>
              </div>
            </dl>
          </section>

          <div className="flex gap-2">
            <Link to="/learn" className="flex-1">
              <Button block variant="secondary">
                Phiên khác
              </Button>
            </Link>
            <Link to="/review" className="flex-1">
              <Button block>Sang Ôn tập</Button>
            </Link>
          </div>
        </Screen>
      </>
    );
  }

  function handleGrade(value: Grade) {
    if (!card) return;
    if ((progress[card.id]?.learningStatus ?? 'not_started') === 'not_started') {
      markLearned(card.id);
    }
    gradeCard(card.id, value);
    setGraded((map) => ({ ...map, [card.id]: value }));
    if (index + 1 < deck.length) setIndex((i) => i + 1);
    else setFinished(true);
  }

  return (
    <>
      <Header
        title="Phiên học"
        subtitle={`${index + 1} / ${deck.length} · còn ${deck.length - index - 1} lá`}
        back
        actions={
          <Button size="sm" variant="ghost" onClick={() => setFinished(true)}>
            Kết thúc
          </Button>
        }
      />

      <Screen className="flex flex-col gap-4">
        <ProgressBar value={index} max={deck.length} label="Tiến độ phiên học" />

        <section className="flex flex-col items-center gap-3">
          <div className="card-frame w-[54%] max-w-[190px]">
            <CardImage card={card} priority className="aspect-[250/429] w-full" />
          </div>
          <div className="text-center">
            <p className="label-eyebrow">{shortLabel(card)}</p>
            <h2 className="font-display text-xl leading-tight text-ivory">{card.nameEn}</h2>
            <p className="text-[0.8125rem] text-muted">
              {card.nameVi} · {groupLabel(card)}
            </p>
          </div>
        </section>

        <section className="panel p-4">
          <p className="label-eyebrow">Tổng quan</p>
          <p className="prose-vi mt-1.5">{card.overview}</p>
        </section>

        <section className="panel p-4">
          <p className="label-eyebrow">Ý nghĩa chính khi xuôi</p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {card.upright.keyPoints.slice(0, 5).map((point) => (
              <li key={point} className="prose-vi flex gap-2">
                <span aria-hidden="true" className="mt-[0.55rem] size-1 shrink-0 rounded-full bg-gold/70" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel border-gold/30 bg-gold/[0.06] p-4 text-center">
          <p className="font-display text-[1rem] italic leading-snug text-gold-soft">
            {card.shortMessage}
          </p>
        </section>

        <Link
          to={`/card/${card.slug}`}
          className="text-center text-[0.8125rem] text-royal-soft underline underline-offset-2"
        >
          Xem đầy đủ nội dung lá này
        </Link>

        <section>
          <p className="label-eyebrow mb-2">Bạn nhớ lá này ở mức nào?</p>
          <GradeBar onGrade={handleGrade} />
        </section>

        <nav className="flex items-center justify-between gap-2" aria-label="Chuyển lá">
          <Button
            variant="secondary"
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
            Trước
          </Button>
          <span className="font-numeral text-2xs text-faint">
            đã đánh giá {doneCount}/{deck.length}
          </span>
          <Button
            variant="secondary"
            disabled={index + 1 >= deck.length}
            onClick={() => setIndex((i) => Math.min(deck.length - 1, i + 1))}
          >
            Sau
            <ChevronRight aria-hidden="true" className="size-4" />
          </Button>
        </nav>
      </Screen>
    </>
  );
}
