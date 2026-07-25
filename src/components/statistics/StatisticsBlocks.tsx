import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CardImage } from '@/components/cards/CardImage';
import { ProgressBar } from '@/components/ui';
import type { CardScore, GroupProgress } from '@/services/statistics';
import { cn, formatDuration } from '@/utils';

export function GroupProgressList({ groups }: { groups: GroupProgress[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {groups.map((group) => (
        <li key={group.key}>
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <span className="text-[0.875rem] text-ivory">{group.label}</span>
            <span className="font-numeral text-2xs text-muted">
              {group.mastered}/{group.total} thành thạo
            </span>
          </div>
          <ProgressBar
            value={group.mastered}
            max={group.total}
            tone="gold"
            label={`Tiến độ thành thạo ${group.label}`}
          />
          <p className="mt-1 text-2xs text-faint">
            Đã bắt đầu {group.learned}/{group.total} lá ({group.percentLearned}%)
          </p>
        </li>
      ))}
    </ul>
  );
}

export function CardScoreList({
  scores,
  emptyMessage,
  showAccuracy = true,
}: {
  scores: CardScore[];
  emptyMessage: string;
  showAccuracy?: boolean;
}) {
  if (!scores.length) return <p className="text-[0.875rem] text-faint">{emptyMessage}</p>;

  return (
    <ul className="flex flex-col gap-1.5">
      {scores.map(({ card, accuracy, reviewCount }) => (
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
            <span className="shrink-0 text-right">
              {showAccuracy ? (
                <span
                  className={cn(
                    'block font-numeral text-[0.875rem]',
                    accuracy >= 80
                      ? 'text-gold'
                      : accuracy >= 60
                        ? 'text-amber-300'
                        : 'text-red-300',
                  )}
                >
                  {accuracy}%
                </span>
              ) : null}
              <span className="block text-2xs text-faint">{reviewCount} lần ôn</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Lịch học 12 tuần gần nhất, mỗi ô là một ngày. */
export function LearningCalendar({
  days,
}: {
  days: Array<{ date: string; seconds: number; reviews: number }>;
}) {
  const weeks: Array<Array<{ date: string; seconds: number; reviews: number }>> = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));

  function level(seconds: number): string {
    if (seconds <= 0) return 'bg-white/[0.05]';
    if (seconds < 120) return 'bg-royal/35';
    if (seconds < 420) return 'bg-royal/60';
    if (seconds < 900) return 'bg-gold/60';
    return 'bg-gold';
  }

  return (
    <div>
      <div className="flex gap-[3px] overflow-x-auto pb-1">
        {weeks.map((week) => (
          <div key={week[0]?.date} className="flex flex-col gap-[3px]">
            {week.map((day) => (
              <span
                key={day.date}
                title={`${day.date}: ${day.seconds > 0 ? formatDuration(day.seconds) : 'không học'}`}
                className={cn('size-[11px] shrink-0 rounded-[3px]', level(day.seconds))}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-2xs text-faint">
        <span>Ít</span>
        <span className="size-[9px] rounded-[2px] bg-white/[0.05]" />
        <span className="size-[9px] rounded-[2px] bg-royal/35" />
        <span className="size-[9px] rounded-[2px] bg-royal/60" />
        <span className="size-[9px] rounded-[2px] bg-gold/60" />
        <span className="size-[9px] rounded-[2px] bg-gold" />
        <span>Nhiều</span>
      </div>
    </div>
  );
}

const AXIS = { stroke: '#6C7699', fontSize: 10 };

const TOOLTIP_STYLE = {
  background: '#141C3A',
  border: '1px solid #2A3563',
  borderRadius: 10,
  fontSize: 12,
};

export function AccuracyTrendChart({
  data,
}: {
  data: Array<{ label: string; accuracy: number }>;
}) {
  if (data.length < 2) {
    return (
      <p className="text-[0.875rem] text-faint">
        Cần ít nhất hai bài quiz để vẽ được biểu đồ độ chính xác.
      </p>
    );
  }

  return (
    <div className="h-40 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: -22 }}>
          <CartesianGrid stroke="#2A3563" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={AXIS} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={{ color: '#9AA3C0' }}
            formatter={(value: number) => [`${value}%`, 'Độ chính xác']}
          />
          <Line
            type="monotone"
            dataKey="accuracy"
            stroke="#C9A24B"
            strokeWidth={2}
            dot={{ r: 3, fill: '#C9A24B' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DueForecastChart({ data }: { data: Array<{ date: string; count: number }> }) {
  const shaped = data.map((d) => ({ label: d.date.slice(5).replace('-', '/'), count: d.count }));

  return (
    <div className="h-36 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={shaped} margin={{ top: 6, right: 6, bottom: 0, left: -26 }}>
          <CartesianGrid stroke="#2A3563" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelStyle={{ color: '#9AA3C0' }}
            formatter={(value: number) => [`${value} lá`, 'Đến hạn']}
          />
          <Bar dataKey="count" fill="#6D4AC4" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
