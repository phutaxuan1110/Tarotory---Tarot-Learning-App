import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Header, Screen } from '@/components/layout';
import { Button, Chip, EmptyState } from '@/components/ui';
import { QuizResult, QuizRunner } from '@/components/quiz/QuizRunner';
import { QUIZ_MODES, QUIZ_MODE_LABELS, buildQuiz, type QuizQuestion } from '@/services/quiz';
import { useAppStore } from '@/store/useAppStore';
import { resolveScope, type ScopeKey } from './LearnPage';
import type { QuizMode } from '@/types';

const COUNT_CHOICES = [5, 10, 20, 30];

export default function QuizPage() {
  const [params] = useSearchParams();
  const scope = (params.get('scope') ?? 'major') as ScopeKey;

  const progress = useAppStore((s) => s.progress);
  const collections = useAppStore((s) => s.collections);
  const recordQuizAttempt = useAppStore((s) => s.recordQuizAttempt);

  const [modes, setModes] = useState<QuizMode[]>([...QUIZ_MODES]);
  const [count, setCount] = useState(10);
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [result, setResult] = useState<{ correct: number; total: number; wrongCardIds: string[] } | null>(
    null,
  );

  const pool = useMemo(
    () => resolveScope(scope, progress as never, collections),
    [scope, progress, collections],
  );

  function toggleMode(mode: QuizMode) {
    setModes((list) =>
      list.includes(mode) ? list.filter((m) => m !== mode) : [...list, mode],
    );
  }

  function start() {
    const built = buildQuiz({
      cardIds: pool.map((c) => c.id),
      modes: modes.length ? modes : [...QUIZ_MODES],
      questionCount: count,
    });
    setQuestions(built);
    setResult(null);
    setStartedAt(Date.now());
  }

  if (pool.length < 4) {
    return (
      <>
        <Header title="Quiz" back />
        <Screen>
          <EmptyState
            title="Chưa đủ lá để tạo đề"
            description="Quiz cần ít nhất 4 lá trong phạm vi để có phương án nhiễu. Hãy chọn phạm vi rộng hơn."
            action={
              <Link to="/learn">
                <Button size="sm">Chọn phạm vi khác</Button>
              </Link>
            }
          />
        </Screen>
      </>
    );
  }

  if (result && questions) {
    return (
      <>
        <Header title="Kết quả quiz" back />
        <Screen>
          <QuizResult
            total={result.total}
            correct={result.correct}
            wrongCardIds={result.wrongCardIds}
            onRestart={() => {
              setQuestions(null);
              setResult(null);
            }}
          />
        </Screen>
      </>
    );
  }

  if (questions) {
    return (
      <>
        <Header title="Quiz" subtitle={`${pool.length} lá trong phạm vi`} back />
        <Screen>
          <QuizRunner
            questions={questions}
            onFinish={({ correct, wrongCardIds, cardIds }) => {
              const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
              recordQuizAttempt({
                mode: questions[0]?.mode ?? 'image-to-name',
                total: questions.length,
                correct,
                cardIds,
                wrongCardIds,
                durationSeconds,
              });
              setResult({ correct, total: questions.length, wrongCardIds });
            }}
          />
        </Screen>
      </>
    );
  }

  const maxQuestions = pool.length * Math.max(modes.length, 1);

  return (
    <>
      <Header title="Quiz" subtitle={`${pool.length} lá trong phạm vi`} back />
      <Screen className="flex flex-col gap-4">
        <section>
          <p className="label-eyebrow mb-2">Dạng câu hỏi</p>
          <div className="flex flex-wrap gap-1.5">
            {QUIZ_MODES.map((mode) => (
              <Chip key={mode} active={modes.includes(mode)} onClick={() => toggleMode(mode)}>
                {QUIZ_MODE_LABELS[mode]}
              </Chip>
            ))}
          </div>
          {modes.length === 0 ? (
            <p className="mt-1.5 text-2xs text-faint">
              Chưa chọn dạng nào, bài quiz sẽ dùng cả bảy dạng.
            </p>
          ) : null}
        </section>

        <section>
          <p className="label-eyebrow mb-2">Số câu</p>
          <div className="flex flex-wrap gap-1.5">
            {COUNT_CHOICES.filter((choice) => choice <= maxQuestions || choice === 5).map((choice) => (
              <Chip key={choice} active={count === choice} onClick={() => setCount(choice)}>
                {choice} câu
              </Chip>
            ))}
          </div>
          <p className="mt-1.5 text-2xs text-faint">
            Phạm vi hiện tại tạo được tối đa {maxQuestions} câu không lặp.
          </p>
        </section>

        <Button block size="lg" onClick={start}>
          Bắt đầu làm bài
        </Button>
      </Screen>
    </>
  );
}
