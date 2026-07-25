import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellRing, CheckCircle2 } from 'lucide-react';
import { CardImage } from '@/components/cards/CardImage';
import { GradeBar } from '@/components/flashcards/Flashcard';
import { Header, Screen } from '@/components/layout';
import { Button, EmptyState, ProgressBar } from '@/components/ui';
import { useToast } from '@/components/ui/Overlays';
import { DueSummary } from '@/components/review/DueSummary';
import { DueForecastChart } from '@/components/statistics/StatisticsBlocks';
import { getCard, groupLabel, shortLabel } from '@/data/cards';
import { GRADE_LABELS, dueCardIds, nextReviewSummary } from '@/services/srs';
import { useNotifications } from '@/hooks/useNotifications';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { useAppStore } from '@/store/useAppStore';
import type { Grade } from '@/types';

export default function ReviewPage() {
  const toast = useToast();
  const progress = useAppStore((s) => s.progress);
  const gradeCard = useAppStore((s) => s.gradeCard);
  const notificationsEnabled = useAppStore((s) => s.settings.notificationsEnabled);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const { permission, request, notify } = useNotifications();

  const [queue, setQueue] = useState<string[] | null>(null);
  const [done, setDone] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const due = useMemo(() => dueCardIds(progress), [progress]);
  const forecast = useMemo(() => nextReviewSummary(progress, 7), [progress]);

  const activeQueue = queue ?? [];
  const currentId = activeQueue[0];
  const card = currentId ? getCard(currentId) : undefined;
  useStudyTimer(card?.id);

  async function enableReminders() {
    const result = await request();
    if (result === 'granted') {
      updateSettings({ notificationsEnabled: true });
      notify('Đã bật nhắc ôn tập', 'Bạn sẽ được nhắc khi có lá đến hạn.');
      toast.show('Đã bật thông báo nhắc ôn', 'success');
    } else if (result === 'denied') {
      toast.show('Trình duyệt đã từ chối quyền thông báo', 'error');
    } else {
      toast.show('Thiết bị này không hỗ trợ thông báo', 'error');
    }
  }

  function handleGrade(value: Grade) {
    if (!currentId) return;
    gradeCard(currentId, value);
    toast.show(`${GRADE_LABELS[value]} · đã cập nhật lịch ôn`, 'success');
    setQueue((list) => (list ?? []).slice(1));
    setDone((n) => n + 1);
    setRevealed(false);
  }

  // Đang trong phiên ôn
  if (queue !== null && card) {
    const total = done + activeQueue.length;
    return (
      <>
        <Header
          title="Đang ôn"
          subtitle={`còn ${activeQueue.length} lá`}
          back
          actions={
            <Button size="sm" variant="ghost" onClick={() => setQueue(null)}>
              Dừng
            </Button>
          }
        />
        <Screen className="flex flex-col gap-4">
          <ProgressBar value={done} max={total} label="Tiến độ phiên ôn" tone="gold" />

          <section className="flex flex-col items-center gap-3">
            <div className="card-frame w-[54%] max-w-[190px]">
              <CardImage card={card} priority className="aspect-[250/429] w-full" />
            </div>
            {revealed ? (
              <div className="text-center">
                <p className="label-eyebrow">{shortLabel(card)}</p>
                <h2 className="font-display text-xl leading-tight text-ivory">{card.nameEn}</h2>
                <p className="text-[0.8125rem] text-muted">
                  {card.nameVi} · {groupLabel(card)}
                </p>
              </div>
            ) : (
              <Button variant="secondary" onClick={() => setRevealed(true)}>
                Hiện tên và ý nghĩa
              </Button>
            )}
          </section>

          {revealed ? (
            <>
              <section className="panel p-4">
                <p className="label-eyebrow">Từ khóa</p>
                <p className="prose-vi mt-1">
                  {(card.quickKeywords.length ? card.quickKeywords : card.keywords)
                    .slice(0, 6)
                    .join(' · ')}
                </p>
              </section>
              <section className="panel p-4">
                <p className="label-eyebrow">Ý nghĩa chính</p>
                <ul className="mt-1.5 flex flex-col gap-1.5">
                  {card.upright.keyPoints.slice(0, 4).map((point) => (
                    <li key={point} className="prose-vi flex gap-2">
                      <span aria-hidden="true" className="mt-[0.55rem] size-1 shrink-0 rounded-full bg-gold/70" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </section>
              <Link
                to={`/card/${card.slug}`}
                className="text-center text-[0.8125rem] text-royal-soft underline underline-offset-2"
              >
                Mở trang chi tiết
              </Link>
            </>
          ) : null}

          <section>
            <p className="label-eyebrow mb-2 text-center">Bạn nhớ lá này ở mức nào?</p>
            <GradeBar onGrade={handleGrade} />
          </section>
        </Screen>
      </>
    );
  }

  // Vừa ôn xong hết hàng đợi
  if (queue !== null && !card) {
    return (
      <>
        <Header title="Xong phiên ôn" back />
        <Screen className="flex flex-col gap-4">
          <section className="panel p-6 text-center">
            <CheckCircle2 aria-hidden="true" className="mx-auto size-10 text-gold" />
            <p className="mt-3 font-display text-xl text-ivory">Đã ôn xong {done} lá</p>
            <p className="mt-1 text-[0.875rem] text-muted">
              Lịch ôn kế tiếp của từng lá đã được cập nhật theo mức bạn tự đánh giá.
            </p>
          </section>
          <div className="flex gap-2">
            <Button variant="secondary" block onClick={() => { setQueue(null); setDone(0); }}>
              Về trang Ôn tập
            </Button>
            <Link to="/progress" className="flex-1">
              <Button block>Xem tiến độ</Button>
            </Link>
          </div>
        </Screen>
      </>
    );
  }

  return (
    <>
      <Header title="Ôn tập" subtitle="Lịch ôn giãn cách theo SM-2" />
      <Screen className="flex flex-col gap-4">
        <DueSummary
          count={due.length}
          onStart={() => {
            setQueue(due);
            setDone(0);
            setRevealed(false);
          }}
        />

        <section className="panel p-4">
          <p className="label-eyebrow mb-2">Dự báo 7 ngày tới</p>
          <DueForecastChart data={forecast} />
        </section>

        <section className="panel p-4">
          <p className="label-eyebrow">Nhắc ôn tập</p>
          <p className="mt-1.5 text-[0.875rem] leading-relaxed text-muted">
            Trong ứng dụng, số lá đến hạn luôn hiện trên tab Ôn tập. Nếu muốn nhận thông báo của
            trình duyệt, bạn cần tự cấp quyền.
          </p>
          {notificationsEnabled && permission === 'granted' ? (
            <p className="mt-2.5 inline-flex items-center gap-1.5 text-[0.875rem] text-gold-soft">
              <BellRing aria-hidden="true" className="size-4" />
              Thông báo đang bật
            </p>
          ) : (
            <Button
              variant="secondary"
              className="mt-2.5"
              disabled={permission === 'unsupported'}
              onClick={() => void enableReminders()}
            >
              <Bell aria-hidden="true" className="size-4" />
              {permission === 'unsupported' ? 'Thiết bị không hỗ trợ' : 'Cấp quyền thông báo'}
            </Button>
          )}
        </section>

        {due.length === 0 && Object.keys(progress).length === 0 ? (
          <EmptyState
            title="Chưa có lá nào trong lịch ôn"
            description="Học một vài lá trước, sau đó chúng sẽ tự xuất hiện ở đây theo lịch giãn cách."
            action={
              <Link to="/learn">
                <Button size="sm">Bắt đầu học</Button>
              </Link>
            }
          />
        ) : null}
      </Screen>
    </>
  );
}
