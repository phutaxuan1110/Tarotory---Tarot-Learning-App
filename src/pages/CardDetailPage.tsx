import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { FolderPlus, Heart, RotateCw } from 'lucide-react';
import { CardImage } from '@/components/cards/CardImage';
import { CollectionPicker } from '@/components/collections/CollectionPicker';
import { Header, Screen } from '@/components/layout';
import { NotesPanel } from '@/components/notes/NotesPanel';
import { Accordion, Button, ProgressBar, SegmentedControl } from '@/components/ui';
import { useToast } from '@/components/ui/Overlays';
import { STATUS_LABELS, StatusBadge } from '@/components/cards/CardPreview';
import { getCard, groupLabel, shortLabel } from '@/data/cards';
import { IMAGE_CREDIT, IMAGE_LICENSE } from '@/data/imageManifest';
import { GRADE_LABELS, daysUntilDue } from '@/services/srs';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { useAppStore } from '@/store/useAppStore';
import { cn, formatDate, formatDuration, percent } from '@/utils';
import type { Grade } from '@/types';

type Orientation = 'upright' | 'reversed';

export default function CardDetailPage() {
  const { slug = '' } = useParams();
  const card = getCard(slug);

  const toast = useToast();
  const [orientation, setOrientation] = useState<Orientation>('upright');
  const [pickerOpen, setPickerOpen] = useState(false);

  const progress = useAppStore((s) => (card ? s.progress[card.id] : undefined));
  const collections = useAppStore((s) => s.collections);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const gradeCard = useAppStore((s) => s.gradeCard);
  const markLearned = useAppStore((s) => s.markLearned);
  const setLastOpenedCard = useAppStore((s) => s.setLastOpenedCard);

  useStudyTimer(card?.id);

  useEffect(() => {
    if (card) setLastOpenedCard(card.id);
  }, [card, setLastOpenedCard]);

  if (!card) return <Navigate to="/library" replace />;

  const status = progress?.learningStatus ?? 'not_started';
  const favorite = progress?.favorite ?? false;
  const reversed = orientation === 'reversed';
  const attempts = (progress?.correctCount ?? 0) + (progress?.incorrectCount ?? 0);
  const accuracy = percent(progress?.correctCount ?? 0, attempts);
  const dueIn = progress ? daysUntilDue(progress) : null;
  const inCollections = collections.filter((c) => c.cardIds.includes(card.id));

  function grade(value: Grade) {
    gradeCard(card!.id, value);
    toast.show(`Đã ghi nhận: ${GRADE_LABELS[value]}`, 'success');
  }

  return (
    <>
      <Header
        title={card.nameEn}
        subtitle={`${card.nameVi} · ${groupLabel(card)}`}
        back
        actions={
          <>
            <button
              type="button"
              aria-label={favorite ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
              aria-pressed={favorite}
              onClick={() => toggleFavorite(card.id)}
              className="tap grid place-items-center rounded-lg active:bg-white/5"
            >
              <Heart
                aria-hidden="true"
                className={cn('size-5', favorite ? 'fill-gold text-gold' : 'text-ivory/85')}
              />
            </button>
            <button
              type="button"
              aria-label="Thêm vào bộ sưu tập"
              onClick={() => setPickerOpen(true)}
              className="tap grid place-items-center rounded-lg text-ivory/85 active:bg-white/5"
            >
              <FolderPlus aria-hidden="true" className="size-5" />
            </button>
          </>
        }
      />

      <Screen className="flex flex-col gap-4">
        {/* Ảnh và định danh */}
        <section className="flex flex-col items-center gap-3">
          <div className="card-frame w-[62%] max-w-[220px]">
            <CardImage
              card={card}
              reversed={reversed}
              priority
              className="aspect-[250/429] w-full"
            />
          </div>

          <button
            type="button"
            onClick={() => setOrientation((o) => (o === 'upright' ? 'reversed' : 'upright'))}
            className="tap inline-flex items-center gap-1.5 rounded-full border border-line/70 bg-surface/70 px-3 py-2 text-[0.8125rem] text-muted active:bg-raised"
          >
            <RotateCw aria-hidden="true" className="size-3.5" />
            Xoay lá bài
          </button>

          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center">
            <span className="label-eyebrow">{shortLabel(card)}</span>
            <span className="text-2xs text-faint">·</span>
            <span className="text-2xs text-muted">{groupLabel(card)}</span>
            <span className="text-2xs text-faint">·</span>
            <StatusBadge status={status} />
          </div>
        </section>

        <div className="w-full">
          <SegmentedControl
            ariaLabel="Chọn chiều lá bài"
            value={orientation}
            onChange={setOrientation}
            options={[
              { value: 'upright', label: 'Lá xuôi' },
              { value: 'reversed', label: 'Lá đảo ngược' },
            ]}
          />
        </div>

        {/* Tổng quan */}
        <section className="panel p-4">
          <p className="label-eyebrow">Tổng quan</p>
          <p className="prose-vi mt-1.5 whitespace-pre-line">{card.overview}</p>
        </section>

        {/* Từ khóa */}
        <section className="panel p-4">
          <p className="label-eyebrow">
            {reversed ? 'Từ khóa lá đảo ngược' : 'Từ khóa lá xuôi'}
          </p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {(reversed
              ? card.reversedKeywords.length
                ? card.reversedKeywords
                : card.keywords
              : card.keywords
            ).map((keyword) => (
              <li
                key={keyword}
                className="rounded-full border border-royal/40 bg-royal/12 px-2.5 py-1 text-[0.8125rem] text-royal-soft"
              >
                {keyword}
              </li>
            ))}
          </ul>
        </section>

        {/* Ý nghĩa theo chiều đang chọn */}
        {reversed ? (
          <section className="panel p-4">
            <p className="label-eyebrow">Khi lá bài đảo ngược</p>
            <ul className="mt-2 flex flex-col gap-2">
              {card.reversed.keyPoints.map((point) => (
                <li key={point} className="prose-vi flex gap-2">
                  <span aria-hidden="true" className="mt-[0.55rem] size-1 shrink-0 rounded-full bg-gold/70" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <p className="prose-vi mt-3 border-t border-line/50 pt-3">{card.reversed.coreIssue}</p>
            {card.reversed.adjustment ? (
              <p className="prose-vi mt-3">{card.reversed.adjustment}</p>
            ) : null}
          </section>
        ) : (
          <>
            <section className="panel p-4">
              <p className="label-eyebrow">Khi lá bài xuôi</p>
              <ul className="mt-2 flex flex-col gap-2">
                {card.upright.keyPoints.map((point) => (
                  <li key={point} className="prose-vi flex gap-2">
                    <span aria-hidden="true" className="mt-[0.55rem] size-1 shrink-0 rounded-full bg-gold/70" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </section>

            <Accordion title="Tình cảm" eyebrow="Phương diện" defaultOpen>
              <p className="prose-vi">{card.upright.love}</p>
            </Accordion>
            <Accordion title="Công việc và học tập" eyebrow="Phương diện">
              <p className="prose-vi">{card.upright.careerStudy}</p>
            </Accordion>
            <Accordion title="Tài chính" eyebrow="Phương diện">
              <p className="prose-vi">{card.upright.finance}</p>
            </Accordion>
            <Accordion title="Phát triển bản thân" eyebrow="Phương diện">
              <p className="prose-vi">{card.upright.personalGrowth}</p>
            </Accordion>
          </>
        )}

        {/* Biểu tượng */}
        <Accordion title="Các biểu tượng chính" eyebrow={`${card.symbols.length} biểu tượng`}>
          <ul className="flex flex-col gap-3">
            {card.symbols.map((symbol) => (
              <li key={symbol.name}>
                <p className="font-display text-[0.9375rem] text-gold-soft">{symbol.name}</p>
                <p className="prose-vi mt-0.5">{symbol.meaning}</p>
              </li>
            ))}
          </ul>
        </Accordion>

        {/* Bài học và suy ngẫm */}
        <Accordion title="Bài học của lá bài" eyebrow="Chiêm nghiệm">
          <p className="prose-vi whitespace-pre-line">{card.lesson}</p>
        </Accordion>

        <Accordion title="Câu hỏi tự suy ngẫm" eyebrow={`${card.reflectionQuestions.length} câu`}>
          <ul className="flex flex-col gap-2">
            {card.reflectionQuestions.map((question) => (
              <li key={question} className="prose-vi flex gap-2">
                <span aria-hidden="true" className="mt-[0.55rem] size-1 shrink-0 rounded-full bg-royal-soft" />
                <span>{question}</span>
              </li>
            ))}
          </ul>
        </Accordion>

        {/* Thông điệp */}
        <section className="panel border-gold/30 bg-gold/[0.06] p-4 text-center">
          <p className="label-eyebrow">Thông điệp ngắn gọn</p>
          <p className="mt-1.5 font-display text-[1.0625rem] italic leading-snug text-gold-soft">
            {card.shortMessage}
          </p>
        </section>

        {/* Tiến độ ghi nhớ */}
        <section className="panel p-4">
          <p className="label-eyebrow">Tiến độ ghi nhớ</p>
          <div className="mt-2">
            <ProgressBar
              value={progress?.memoryLevel ?? 0}
              max={5}
              tone="gold"
              label="Mức ghi nhớ"
            />
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-[0.8125rem]">
            <div>
              <dt className="text-faint">Trạng thái</dt>
              <dd className="text-ivory">{STATUS_LABELS[status]}</dd>
            </div>
            <div>
              <dt className="text-faint">Mức ghi nhớ</dt>
              <dd className="text-ivory">{progress?.memoryLevel ?? 0}/5</dd>
            </div>
            <div>
              <dt className="text-faint">Số lần ôn</dt>
              <dd className="text-ivory">{progress?.reviewCount ?? 0}</dd>
            </div>
            <div>
              <dt className="text-faint">Độ chính xác</dt>
              <dd className="text-ivory">{attempts ? `${accuracy}%` : '—'}</dd>
            </div>
            <div>
              <dt className="text-faint">Ôn lần cuối</dt>
              <dd className="text-ivory">{formatDate(progress?.lastReviewed ?? null)}</dd>
            </div>
            <div>
              <dt className="text-faint">Ôn kế tiếp</dt>
              <dd className="text-ivory">
                {progress?.nextReview
                  ? dueIn === 0
                    ? 'Hôm nay'
                    : `sau ${dueIn} ngày`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-faint">Đúng / sai</dt>
              <dd className="text-ivory">
                {progress?.correctCount ?? 0} / {progress?.incorrectCount ?? 0}
              </dd>
            </div>
            <div>
              <dt className="text-faint">Thời gian học</dt>
              <dd className="text-ivory">
                {formatDuration(progress?.totalStudySeconds ?? 0)}
              </dd>
            </div>
          </dl>

          {status === 'not_started' ? (
            <Button block className="mt-3" onClick={() => markLearned(card.id)}>
              Đánh dấu đã học lá này
            </Button>
          ) : (
            <div className="mt-3 grid grid-cols-4 gap-1.5">
              {(['again', 'hard', 'good', 'mastered'] as Grade[]).map((value) => (
                <Button key={value} size="sm" variant="secondary" onClick={() => grade(value)}>
                  {GRADE_LABELS[value]}
                </Button>
              ))}
            </div>
          )}
        </section>

        {/* Bộ sưu tập đang chứa lá này */}
        {inCollections.length ? (
          <section className="panel p-4">
            <p className="label-eyebrow">Thuộc bộ sưu tập</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {inCollections.map((collection) => (
                <li key={collection.id}>
                  <Link
                    to="/collections"
                    className="inline-block rounded-full border border-line/70 bg-surface/70 px-2.5 py-1 text-[0.8125rem] text-ivory/85"
                  >
                    {collection.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Ghi chú cá nhân */}
        <Accordion title="Ghi chú cá nhân" eyebrow="Của bạn">
          <NotesPanel cardId={card.id} />
        </Accordion>

        {/* Nguồn */}
        <section className="panel p-4">
          <p className="label-eyebrow">Nguồn tham khảo</p>
          <ul className="mt-1.5 flex flex-col gap-1">
            {card.sourceReferences.map((reference) => (
              <li key={reference} className="text-[0.8125rem] text-muted">
                {reference}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-2xs leading-relaxed text-faint">
            Nội dung đúc kết từ A. E. Waite, The Pictorial Key to the Tarot (1911).
            <br />
            Ảnh: {IMAGE_CREDIT}. {IMAGE_LICENSE}.
          </p>
        </section>
      </Screen>

      <CollectionPicker cardId={card.id} open={pickerOpen} onClose={() => setPickerOpen(false)} />
    </>
  );
}
