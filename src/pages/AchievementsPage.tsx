import { Lock, Trophy } from 'lucide-react';
import { Header, Screen } from '@/components/layout';
import { ACHIEVEMENTS } from '@/services/achievements';
import { useAppStore } from '@/store/useAppStore';
import { cn, formatDate } from '@/utils';

export default function AchievementsPage() {
  const achievements = useAppStore((s) => s.achievements);
  const unlocked = new Map(achievements.map((a) => [a.id, a.unlockedAt]));

  return (
    <>
      <Header
        title="Thành tựu"
        subtitle={`${achievements.length}/${ACHIEVEMENTS.length} đã mở`}
        back
      />
      <Screen>
        <ul className="flex flex-col gap-2">
          {ACHIEVEMENTS.map((achievement) => {
            const at = unlocked.get(achievement.id);
            const isUnlocked = Boolean(at);
            return (
              <li
                key={achievement.id}
                className={cn(
                  'panel flex items-center gap-3 p-3.5',
                  !isUnlocked && 'opacity-60',
                )}
              >
                <span
                  className={cn(
                    'grid size-10 shrink-0 place-items-center rounded-full',
                    isUnlocked ? 'bg-gold/15' : 'bg-white/[0.06]',
                  )}
                >
                  {isUnlocked ? (
                    <Trophy aria-hidden="true" className="size-5 text-gold" />
                  ) : (
                    <Lock aria-hidden="true" className="size-4 text-faint" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[1.0625rem] leading-tight text-ivory">
                    {achievement.name}
                  </p>
                  <p className="text-[0.8125rem] leading-snug text-muted">
                    {achievement.description}
                  </p>
                  {isUnlocked ? (
                    <p className="mt-0.5 text-2xs text-gold/80">Mở ngày {formatDate(at!)}</p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </Screen>
    </>
  );
}
