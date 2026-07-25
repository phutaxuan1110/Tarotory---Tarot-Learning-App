import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Flame, Search, Settings, Sparkles, Target, Trophy } from 'lucide-react';
import { CardImage } from '@/components/cards/CardImage';
import { DailyCardPanel } from '@/components/dashboard/DailyCardPanel';
import { Header, HeaderIconLink, Screen } from '@/components/layout';
import { Button, ProgressBar, StatTile } from '@/components/ui';
import { getAchievement } from '@/services/achievements';
import { pickDailyFact } from '@/services/daily';
import { computeStatistics } from '@/services/statistics';
import { getCard } from '@/data/cards';
import { useAppStore } from '@/store/useAppStore';
import { formatDuration, localDateKey } from '@/utils';

export default function HomePage() {
  const state = useAppStore();

  const today = localDateKey();
  const stats = useMemo(() => computeStatistics(state), [state]);
  const fact = useMemo(() => pickDailyFact(), []);

  const dailyCard = state.dailyCard ? getCard(state.dailyCard.cardId) : undefined;
  const dailyReversed = state.dailyCard?.reversed ?? false;

  const continueCard = state.lastOpenedCardId ? getCard(state.lastOpenedCardId) : undefined;

  const todayStudied = state.studyDays[today]?.cardsStudied ?? 0;
  const goal = state.settings.dailyGoalCards;

  const lastAchievement = state.achievements.at(-1);
  const lastAchievementDef = lastAchievement ? getAchievement(lastAchievement.id) : undefined;

  return (
    <>
      <Header
        title="Tarot 78"
        subtitle="Rider–Waite–Smith"
        actions={
          <>
            <HeaderIconLink to="/search" label="Tìm kiếm">
              <Search aria-hidden="true" className="size-5" />
            </HeaderIconLink>
            <HeaderIconLink to="/settings" label="Cài đặt">
              <Settings aria-hidden="true" className="size-5" />
            </HeaderIconLink>
          </>
        }
      />

      <Screen className="flex flex-col gap-4">
        <DailyCardPanel card={dailyCard} reversed={dailyReversed} />

        {/* Streak và mục tiêu */}
        <section className="grid grid-cols-2 gap-2.5">
          <div className="panel px-3.5 py-3">
            <span className="label-eyebrow flex items-center gap-1">
              <Flame aria-hidden="true" className="size-3" />
              Chuỗi ngày học
            </span>
            <p className="mt-1 font-display text-2xl leading-none text-ivory">
              {stats.studyStreak}
              <span className="ml-1 text-sm text-muted">ngày</span>
            </p>
            <p className="mt-1 text-2xs text-faint">
              Tổng {formatDuration(stats.totalStudySeconds)}
            </p>
          </div>

          <div className="panel px-3.5 py-3">
            <span className="label-eyebrow flex items-center gap-1">
              <Target aria-hidden="true" className="size-3" />
              Mục tiêu hôm nay
            </span>
            <p className="mt-1 font-display text-2xl leading-none text-ivory">
              {Math.min(todayStudied, goal)}
              <span className="text-sm text-muted">/{goal}</span>
            </p>
            <div className="mt-2">
              <ProgressBar value={todayStudied} max={goal} tone="gold" label="Mục tiêu hôm nay" />
            </div>
          </div>
        </section>

        {/* Cần ôn hôm nay */}
        <section className="panel flex items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="label-eyebrow">Cần ôn hôm nay</p>
            <p className="mt-0.5 font-display text-[1.375rem] leading-none text-ivory">
              {stats.dueToday} lá
            </p>
            <p className="mt-1 text-2xs text-faint">
              {stats.dueToday > 0
                ? 'Ôn đúng hạn giúp giãn cách lần sau dài hơn.'
                : 'Hôm nay không có lá nào đến hạn.'}
            </p>
          </div>
          <Link to="/review" className="shrink-0">
            <Button variant={stats.dueToday > 0 ? 'gold' : 'secondary'}>
              {stats.dueToday > 0 ? 'Ôn ngay' : 'Mở Ôn tập'}
            </Button>
          </Link>
        </section>

        {/* Tiến độ tổng thể */}
        <section className="panel p-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-base text-ivory">Tiến độ học</h2>
            <span className="font-numeral text-2xs text-muted">
              {stats.cardsLearned}/78 lá
            </span>
          </div>
          <div className="mt-2">
            <ProgressBar value={stats.cardsLearned} max={78} label="Tiến độ toàn bộ bài" />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <StatTile label="Thành thạo" value={stats.cardsMastered} />
            <StatTile label="Cấp độ" value={stats.level} hint={`${stats.xp} XP`} />
            <StatTile label="Chưa học" value={stats.notStarted} />
          </div>
        </section>

        {/* Tiếp tục học */}
        {continueCard ? (
          <section className="panel flex items-center gap-3 p-3.5">
            <div className="card-frame w-[52px] shrink-0">
              <CardImage card={continueCard} thumb className="aspect-[250/429] w-full" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="label-eyebrow">Tiếp tục học</p>
              <p className="truncate font-display text-[1.0625rem] text-ivory">
                {continueCard.nameEn}
              </p>
              <p className="truncate text-2xs text-muted">{continueCard.nameVi}</p>
            </div>
            <Link to={`/card/${continueCard.slug}`} className="shrink-0">
              <Button size="sm" variant="secondary">
                Mở
              </Button>
            </Link>
          </section>
        ) : (
          <section className="panel flex items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="label-eyebrow">Bắt đầu từ đâu</p>
              <p className="mt-0.5 text-[0.9375rem] text-ivory">
                Học 22 lá Ẩn Chính trước là cách vào nhanh nhất.
              </p>
            </div>
            <Link to="/learn" className="shrink-0">
              <Button>Bắt đầu</Button>
            </Link>
          </section>
        )}

        {/* Điều thú vị của ngày */}
        <section className="panel p-4">
          <p className="label-eyebrow flex items-center gap-1">
            <Sparkles aria-hidden="true" className="size-3" />
            Điều thú vị hôm nay
          </p>
          <p className="mt-1.5 text-[0.6875rem] uppercase tracking-wider text-royal-soft">
            {fact.label}
          </p>
          <p className="prose-vi mt-1">{fact.text}</p>
          <Link
            to={`/card/${fact.cardId}`}
            className="mt-2.5 inline-block text-[0.8125rem] text-royal-soft underline underline-offset-2"
          >
            Trích từ lá {fact.cardName}
          </Link>
        </section>

        {/* Thành tựu gần nhất */}
        {lastAchievementDef ? (
          <section className="panel flex items-center gap-3 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold/15">
              <Trophy aria-hidden="true" className="size-5 text-gold" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="label-eyebrow">Thành tựu gần nhất</p>
              <p className="truncate font-display text-[1.0625rem] text-ivory">
                {lastAchievementDef.name}
              </p>
              <p className="text-2xs text-muted">{lastAchievementDef.description}</p>
            </div>
            <Link to="/achievements" className="shrink-0">
              <Button size="sm" variant="ghost">
                Tất cả
              </Button>
            </Link>
          </section>
        ) : null}
      </Screen>
    </>
  );
}
