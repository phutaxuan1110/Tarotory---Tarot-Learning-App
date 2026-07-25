import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { FolderOpen, Settings, Trophy } from 'lucide-react';
import { Header, HeaderIconLink, Screen } from '@/components/layout';
import { ProgressBar, StatTile } from '@/components/ui';
import {
  AccuracyTrendChart,
  CardScoreList,
  GroupProgressList,
  LearningCalendar,
} from '@/components/statistics/StatisticsBlocks';
import { computeStatistics } from '@/services/statistics';
import { useAppStore } from '@/store/useAppStore';
import { formatDuration, localDateKey } from '@/utils';

export default function ProgressPage() {
  const state = useAppStore();
  const stats = useMemo(() => computeStatistics(state), [state]);

  const today = localDateKey();
  const todayCards = state.studyDays[today]?.cardsStudied ?? 0;

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);
  const weekCards = Object.values(state.studyDays)
    .filter((day) => day.date >= localDateKey(weekStart))
    .reduce((n, day) => n + day.cardsStudied, 0);

  return (
    <>
      <Header
        title="Tiến độ"
        subtitle={`Cấp ${stats.level} · ${stats.xp} XP`}
        actions={
          <>
            <HeaderIconLink to="/collections" label="Bộ sưu tập">
              <FolderOpen aria-hidden="true" className="size-5" />
            </HeaderIconLink>
            <HeaderIconLink to="/settings" label="Cài đặt">
              <Settings aria-hidden="true" className="size-5" />
            </HeaderIconLink>
          </>
        }
      />

      <Screen className="flex flex-col gap-4">
        <section className="panel p-4">
          <div className="flex items-baseline justify-between">
            <p className="label-eyebrow">Cấp độ {stats.level}</p>
            <span className="font-numeral text-2xs text-muted">
              {stats.xpIntoLevel}/{stats.xpForNextLevel} XP
            </span>
          </div>
          <div className="mt-2">
            <ProgressBar
              value={stats.xpIntoLevel}
              max={stats.xpForNextLevel}
              tone="gold"
              label="Tiến độ lên cấp"
            />
          </div>
        </section>

        <section className="grid grid-cols-2 gap-2.5">
          <StatTile label="Đã học" value={`${stats.cardsLearned}/78`} />
          <StatTile label="Thành thạo" value={`${stats.cardsMastered}/78`} />
          <StatTile
            label="Chính xác khi ôn"
            value={stats.totalReviews ? `${stats.reviewAccuracy}%` : '—'}
            hint={`${stats.totalReviews} lần ôn`}
          />
          <StatTile
            label="Chính xác quiz"
            value={stats.totalQuizQuestions ? `${stats.quizAccuracy}%` : '—'}
            hint={`${stats.totalQuizQuestions} câu`}
          />
          <StatTile label="Chuỗi ngày" value={`${stats.studyStreak}`} hint="ngày liên tiếp" />
          <StatTile label="Tổng thời gian" value={formatDuration(stats.totalStudySeconds)} />
        </section>

        <section className="panel p-4">
          <p className="label-eyebrow mb-2">Mục tiêu</p>
          <div className="flex flex-col gap-3">
            <div>
              <div className="mb-1 flex items-baseline justify-between">
                <span className="text-[0.875rem] text-ivory">Hôm nay</span>
                <span className="font-numeral text-2xs text-muted">
                  {todayCards}/{state.settings.dailyGoalCards} lá
                </span>
              </div>
              <ProgressBar
                value={todayCards}
                max={state.settings.dailyGoalCards}
                tone="gold"
                label="Mục tiêu hôm nay"
              />
            </div>
            <div>
              <div className="mb-1 flex items-baseline justify-between">
                <span className="text-[0.875rem] text-ivory">Bảy ngày gần nhất</span>
                <span className="font-numeral text-2xs text-muted">
                  {weekCards}/{state.settings.weeklyGoalCards} lá
                </span>
              </div>
              <ProgressBar
                value={weekCards}
                max={state.settings.weeklyGoalCards}
                label="Mục tiêu tuần"
              />
            </div>
          </div>
        </section>

        <section className="panel p-4">
          <p className="label-eyebrow mb-3">Tiến độ theo nhóm</p>
          <GroupProgressList groups={[stats.majorProgress, ...stats.suitProgress]} />
        </section>

        <section className="panel p-4">
          <p className="label-eyebrow mb-2">Lịch học 12 tuần</p>
          <LearningCalendar days={stats.calendar} />
        </section>

        <section className="panel p-4">
          <p className="label-eyebrow mb-2">Độ chính xác các bài quiz</p>
          <AccuracyTrendChart data={stats.accuracyTrend} />
        </section>

        <section className="panel p-4">
          <p className="label-eyebrow mb-2">Lá còn yếu</p>
          <CardScoreList
            scores={stats.weakCards}
            emptyMessage="Chưa có lá nào dưới 70% độ chính xác."
          />
        </section>

        <section className="panel p-4">
          <p className="label-eyebrow mb-2">Lá đã nắm chắc</p>
          <CardScoreList
            scores={stats.strongCards}
            emptyMessage="Chưa có lá nào đạt từ 80% độ chính xác."
          />
        </section>

        <section className="panel p-4">
          <p className="label-eyebrow mb-2">Ôn nhiều nhất</p>
          <CardScoreList
            scores={stats.mostReviewed}
            showAccuracy={false}
            emptyMessage="Chưa có lá nào được ôn."
          />
        </section>

        <Link to="/achievements" className="panel flex items-center gap-3 p-4 active:bg-raised/60">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold/15">
            <Trophy aria-hidden="true" className="size-5 text-gold" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="label-eyebrow block">Thành tựu</span>
            <span className="block font-display text-[1.0625rem] text-ivory">
              Đã mở {state.achievements.length} mốc
            </span>
          </span>
        </Link>
      </Screen>
    </>
  );
}
