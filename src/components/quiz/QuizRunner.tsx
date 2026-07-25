import { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import { CardImage } from '@/components/cards/CardImage';
import { Button, ProgressBar } from '@/components/ui';
import { QUIZ_MODE_LABELS, type QuizQuestion } from '@/services/quiz';
import { getCard } from '@/data/cards';
import type { QuizMode } from '@/types';
import { cn, percent } from '@/utils';
import { Link } from 'react-router-dom';

interface QuizRunnerProps {
  questions: QuizQuestion[];
  onFinish: (result: { correct: number; wrongCardIds: string[]; cardIds: string[] }) => void;
}

export function QuizRunner({ questions, onFinish }: QuizRunnerProps) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);

  const question = questions[index];
  const answered = picked !== null;
  const pickedOption = question?.options.find((o) => o.id === picked) ?? null;
  const isCorrect = pickedOption?.correct ?? false;
  const imageOptions = question?.options.some((o) => o.imageSlug) ?? false;

  function choose(optionId: string) {
    if (answered || !question) return;
    setPicked(optionId);
    const option = question.options.find((o) => o.id === optionId);
    if (option?.correct) setCorrectCount((n) => n + 1);
    else setWrong((list) => (list.includes(question.cardId) ? list : [...list, question.cardId]));
  }

  function advance() {
    if (!question) return;
    if (index + 1 >= questions.length) {
      onFinish({
        correct: correctCount,
        wrongCardIds: wrong,
        cardIds: [...new Set(questions.map((q) => q.cardId))],
      });
      return;
    }
    setIndex((i) => i + 1);
    setPicked(null);
  }

  if (!question) return null;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-1.5 flex items-baseline justify-between">
          <span className="label-eyebrow">
            {QUIZ_MODE_LABELS[question.mode as QuizMode]}
          </span>
          <span className="font-numeral text-2xs text-muted">
            {index + 1}/{questions.length}
          </span>
        </div>
        <ProgressBar value={index + (answered ? 1 : 0)} max={questions.length} label="Tiến độ bài quiz" />
      </div>

      <div className="panel p-4">
        <h2 className="font-display text-[1.0625rem] leading-snug text-ivory">{question.prompt}</h2>
        {question.promptDetail ? (
          <p className="mt-1.5 rounded-lg bg-white/[0.04] px-3 py-2 text-[0.875rem] leading-snug text-ivory/85">
            {question.promptDetail}
          </p>
        ) : null}

        {question.promptImageSlug ? (
          <div className="mt-3 flex justify-center">
            <div className="card-frame w-[46%] max-w-[150px]">
              {(() => {
                const card = getCard(question.promptImageSlug!);
                return card ? (
                  <CardImage card={card} priority className="aspect-[250/429] w-full" />
                ) : null;
              })()}
            </div>
          </div>
        ) : null}
      </div>

      <ul className={cn('gap-2', imageOptions ? 'grid grid-cols-2' : 'flex flex-col')}>
        {question.options.map((option) => {
          const chosen = option.id === picked;
          const revealCorrect = answered && option.correct;
          const revealWrong = chosen && !option.correct;
          const card = option.imageSlug ? getCard(option.imageSlug) : null;

          return (
            <li key={option.id}>
              <button
                type="button"
                disabled={answered}
                onClick={() => choose(option.id)}
                aria-label={option.label ?? card?.displayName ?? 'Phương án'}
                className={cn(
                  'tap flex w-full items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors',
                  !answered && 'border-line/70 bg-surface/70 active:bg-raised',
                  revealCorrect && 'border-gold/70 bg-gold/15',
                  revealWrong && 'border-red-400/60 bg-red-500/15',
                  answered && !revealCorrect && !revealWrong && 'border-line/40 opacity-55',
                  imageOptions && 'flex-col items-stretch',
                )}
              >
                {card ? (
                  <div className="card-frame w-full">
                    <CardImage card={card} thumb className="aspect-[250/429] w-full" />
                  </div>
                ) : (
                  <span className="flex-1 text-[0.875rem] leading-snug text-ivory">
                    {option.label}
                  </span>
                )}
                {answered && (revealCorrect || revealWrong) ? (
                  <span
                    className={cn(
                      'grid size-5 shrink-0 place-items-center self-center rounded-full',
                      revealCorrect ? 'bg-gold text-[#241c07]' : 'bg-red-400 text-white',
                    )}
                  >
                    {revealCorrect ? (
                      <Check aria-hidden="true" className="size-3.5" />
                    ) : (
                      <X aria-hidden="true" className="size-3.5" />
                    )}
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>

      {answered ? (
        <div
          role="status"
          className={cn(
            'rounded-xl2 border p-4',
            isCorrect ? 'border-gold/40 bg-gold/10' : 'border-red-400/40 bg-red-500/10',
          )}
        >
          <p
            className={cn(
              'font-display text-[0.9375rem]',
              isCorrect ? 'text-gold-soft' : 'text-red-200',
            )}
          >
            {isCorrect ? 'Chính xác' : 'Chưa đúng'}
          </p>
          <p className="mt-1 text-[0.875rem] leading-snug text-ivory/85">{question.explanation}</p>
          <Button block className="mt-3" onClick={advance}>
            {index + 1 >= questions.length ? 'Xem kết quả' : 'Câu tiếp theo'}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function QuizResult({
  total,
  correct,
  wrongCardIds,
  onRestart,
}: {
  total: number;
  correct: number;
  wrongCardIds: string[];
  onRestart: () => void;
}) {
  const accuracy = percent(correct, total);
  const weakCards = useMemo(
    () => wrongCardIds.map((id) => getCard(id)).filter((c) => c !== undefined),
    [wrongCardIds],
  );

  return (
    <div className="flex flex-col gap-4">
      <section className="panel p-5 text-center">
        <p className="label-eyebrow">Kết quả</p>
        <p className="mt-1 font-display text-5xl leading-none text-gold">{accuracy}%</p>
        <p className="mt-2 text-[0.9375rem] text-ivory/85">
          Đúng {correct} trên {total} câu
        </p>
      </section>

      {weakCards.length ? (
        <section className="panel p-4">
          <h2 className="font-display text-base text-ivory">Lá cần ôn lại</h2>
          <p className="mt-0.5 text-2xs text-muted">
            Những lá này đã được ghi nhận vào danh sách lá còn yếu.
          </p>
          <ul className="mt-3 flex flex-col gap-1.5">
            {weakCards.map((card) => (
              <li key={card.id}>
                <Link
                  to={`/card/${card.slug}`}
                  className="flex items-center gap-2.5 rounded-lg bg-white/[0.04] p-2 active:bg-white/[0.08]"
                >
                  <div className="card-frame w-9 shrink-0">
                    <CardImage card={card} thumb className="aspect-[250/429] w-full" />
                  </div>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.875rem] text-ivory">{card.nameEn}</span>
                    <span className="block truncate text-2xs text-muted">{card.nameVi}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="rounded-xl2 border border-gold/30 bg-gold/[0.08] p-4 text-center text-[0.9375rem] text-gold-soft">
          Không sai câu nào. Bộ này bạn đã nắm chắc.
        </p>
      )}

      <div className="flex gap-2">
        <Button variant="secondary" block onClick={onRestart}>
          Làm bài khác
        </Button>
        <Link to="/progress" className="flex-1">
          <Button block>Xem tiến độ</Button>
        </Link>
      </div>
    </div>
  );
}
