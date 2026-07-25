import { motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { CardImage } from '@/components/cards/CardImage';
import { GRADE_HINTS, GRADE_LABELS, GRADES } from '@/services/srs';
import { groupLabel, shortLabel } from '@/data/cards';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useSwipe } from '@/hooks/useSwipe';
import type { Grade, TarotCard } from '@/types';
import { cn } from '@/utils';

interface FlashcardProps {
  card: TarotCard;
  reversed: boolean;
  flipped: boolean;
  hideName: boolean;
  onFlip: () => void;
  onNext: () => void;
  onPrev: () => void;
}

/**
 * Thẻ hai mặt. Chạm để lật, quẹt trái hoặc phải để chuyển thẻ.
 * Khi người dùng yêu cầu giảm chuyển động, thẻ đổi mặt bằng fade thay vì xoay 3D.
 */
export function Flashcard({
  card,
  reversed,
  flipped,
  hideName,
  onFlip,
  onNext,
  onPrev,
}: FlashcardProps) {
  const reduced = useReducedMotion();
  const swipe = useSwipe(onNext, onPrev);

  return (
    <div
      {...swipe}
      className="mx-auto w-full max-w-[320px] [perspective:1400px]"
    >
      <button
        type="button"
        onClick={onFlip}
        aria-label={flipped ? 'Lật lại mặt trước của thẻ' : 'Lật thẻ để xem ý nghĩa'}
        aria-pressed={flipped}
        className="relative block w-full text-left"
        style={{ aspectRatio: '250 / 429' }}
      >
        <motion.div
          className="preserve-3d relative h-full w-full"
          animate={{ rotateY: flipped ? 180 : 0, opacity: reduced ? 1 : 1 }}
          transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 220, damping: 26 }}
        >
          {/* Mặt trước */}
          <div className="backface-hidden card-frame absolute inset-0">
            <CardImage card={card} reversed={reversed} priority className="h-full w-full" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-3 pb-3 pt-8">
              <p className="label-eyebrow">{reversed ? 'Lá đảo ngược' : 'Lá xuôi'}</p>
              {hideName ? (
                <p className="font-display text-base text-ivory/60">Tên đang được ẩn</p>
              ) : (
                <>
                  <p className="font-display text-[1.0625rem] leading-tight text-ivory">
                    {card.nameEn}
                  </p>
                  <p className="text-2xs text-muted">{card.nameVi}</p>
                </>
              )}
            </div>
          </div>

          {/* Mặt sau */}
          <div
            className="backface-hidden panel absolute inset-0 overflow-y-auto p-4"
            style={{ transform: 'rotateY(180deg)' }}
          >
            <p className="label-eyebrow">{shortLabel(card)}</p>
            <h3 className="mt-0.5 font-display text-lg leading-tight text-ivory">{card.nameEn}</h3>
            <p className="text-[0.8125rem] text-muted">
              {card.nameVi} · {groupLabel(card)}
            </p>

            <p className="mt-2.5 text-2xs uppercase tracking-wider text-gold/80">Từ khóa</p>
            <p className="text-[0.8125rem] leading-snug text-ivory/85">
              {(card.quickKeywords.length ? card.quickKeywords : card.keywords)
                .slice(0, 5)
                .join(' · ')}
            </p>

            <p className="mt-2.5 text-2xs uppercase tracking-wider text-gold/80">
              {reversed ? 'Khi đảo ngược' : 'Ý nghĩa chính'}
            </p>
            <ul className="mt-0.5 space-y-1">
              {(reversed ? card.reversed.keyPoints : card.upright.keyPoints)
                .slice(0, 3)
                .map((point) => (
                  <li key={point} className="text-[0.8125rem] leading-snug text-ivory/85">
                    · {point}
                  </li>
                ))}
            </ul>

            {card.symbols.length ? (
              <>
                <p className="mt-2.5 text-2xs uppercase tracking-wider text-gold/80">
                  Biểu tượng quan trọng
                </p>
                <p className="text-[0.8125rem] leading-snug text-ivory/85">
                  {card.symbols.slice(0, 3).map((s) => s.name).join(' · ')}
                </p>
              </>
            ) : null}

            <p className="mt-3 border-t border-line/50 pt-2.5 font-display text-[0.875rem] italic leading-snug text-gold-soft">
              {card.shortMessage}
            </p>
          </div>
        </motion.div>
      </button>

      <p className="mt-3 flex items-center justify-center gap-1.5 text-2xs text-faint">
        <RotateCcw aria-hidden="true" className="size-3" />
        Chạm để lật · quẹt ngang để chuyển thẻ
      </p>
    </div>
  );
}

const GRADE_STYLES: Record<Grade, string> = {
  again: 'border-red-400/40 bg-red-500/10 text-red-200',
  hard: 'border-amber-400/40 bg-amber-500/10 text-amber-200',
  good: 'border-royal/50 bg-royal/20 text-royal-soft',
  mastered: 'border-gold/50 bg-gold/15 text-gold-soft',
};

/** Bốn mức tự đánh giá, dùng chung cho Flashcard và Review. */
export function GradeBar({
  onGrade,
  disabled,
}: {
  onGrade: (grade: Grade) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {GRADES.map((grade) => (
        <button
          key={grade}
          type="button"
          disabled={disabled}
          onClick={() => onGrade(grade)}
          title={GRADE_HINTS[grade]}
          className={cn(
            'tap flex flex-col items-center justify-center rounded-xl border px-1 py-2 text-center transition-colors disabled:opacity-50',
            GRADE_STYLES[grade],
          )}
        >
          <span className="text-[0.8125rem] font-medium leading-tight">{GRADE_LABELS[grade]}</span>
          <span className="mt-0.5 text-[0.5625rem] leading-tight opacity-70">
            {GRADE_HINTS[grade]}
          </span>
        </button>
      ))}
    </div>
  );
}
