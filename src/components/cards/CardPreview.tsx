import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { CardImage } from './CardImage';
import { groupLabel, shortLabel } from '@/data/cards';
import { useAppStore } from '@/store/useAppStore';
import type { LearningStatus, TarotCard } from '@/types';
import { cn, truncate } from '@/utils';

export const STATUS_LABELS: Record<LearningStatus, string> = {
  not_started: 'Chưa học',
  learning: 'Đang học',
  reviewing: 'Đang ôn',
  mastered: 'Thành thạo',
};

const STATUS_STYLES: Record<LearningStatus, string> = {
  not_started: 'bg-white/8 text-faint',
  learning: 'bg-royal/25 text-royal-soft',
  reviewing: 'bg-sky-400/15 text-sky-200',
  mastered: 'bg-gold/20 text-gold-soft',
};

export function StatusBadge({ status }: { status: LearningStatus }) {
  return (
    <span
      className={cn(
        'rounded-full px-1.5 py-0.5 text-[0.625rem] leading-tight',
        STATUS_STYLES[status],
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

function FavoriteButton({ card }: { card: TarotCard }) {
  const favorite = useAppStore((s) => s.progress[card.id]?.favorite ?? false);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);

  return (
    <button
      type="button"
      aria-label={
        favorite ? `Bỏ yêu thích lá ${card.nameEn}` : `Thêm lá ${card.nameEn} vào yêu thích`
      }
      aria-pressed={favorite}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleFavorite(card.id);
      }}
      className="tap absolute right-0 top-0 grid place-items-center rounded-bl-lg rounded-tr-lg bg-black/55 backdrop-blur-sm"
    >
      <Heart
        aria-hidden="true"
        className={cn('size-4', favorite ? 'fill-gold text-gold' : 'text-ivory/70')}
      />
    </button>
  );
}

export function CardPreview({
  card,
  priority,
  layout = 'grid',
}: {
  card: TarotCard;
  priority?: boolean;
  layout?: 'grid' | 'list';
}) {
  const status = useAppStore((s) => s.progress[card.id]?.learningStatus ?? 'not_started');
  const keywords = card.quickKeywords.length ? card.quickKeywords : card.keywords;

  if (layout === 'list') {
    return (
      <Link
        to={`/card/${card.slug}`}
        className="panel flex items-stretch gap-3 p-2.5 active:bg-raised/60"
      >
        <div className="card-frame w-[62px] shrink-0">
          <CardImage card={card} thumb priority={priority} className="aspect-[250/429] w-full" />
        </div>
        <div className="relative min-w-0 flex-1 py-0.5 pr-7">
          <p className="label-eyebrow">{shortLabel(card)}</p>
          <p className="truncate font-display text-[1.0625rem] text-ivory">{card.nameEn}</p>
          <p className="truncate text-[0.8125rem] text-muted">{card.nameVi}</p>
          <p className="mt-1 truncate text-2xs text-faint">{truncate(keywords.join(' · '), 46)}</p>
          <div className="mt-1.5">
            <StatusBadge status={status} />
          </div>
          <FavoriteButton card={card} />
        </div>
      </Link>
    );
  }

  return (
    <Link to={`/card/${card.slug}`} className="group block">
      <div className="card-frame relative aspect-[250/429] w-full">
        <CardImage card={card} thumb priority={priority} className="h-full w-full" />
        <FavoriteButton card={card} />
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-1.5 pb-1 pt-4">
          <span className="block font-numeral text-[0.5625rem] uppercase tracking-wider text-gold/85">
            {shortLabel(card)}
          </span>
        </span>
      </div>
      <p className="mt-1.5 truncate font-display text-[0.8125rem] leading-tight text-ivory">
        {card.nameEn}
      </p>
      <p className="truncate text-2xs text-muted">{card.nameVi}</p>
      <div className="mt-1">
        <StatusBadge status={status} />
      </div>
    </Link>
  );
}

export function CardGrid({ cards: list }: { cards: TarotCard[] }) {
  return (
    <ul className="grid grid-cols-3 gap-x-2.5 gap-y-4">
      {list.map((card, index) => (
        <li key={card.id}>
          <CardPreview card={card} priority={index < 6} />
        </li>
      ))}
    </ul>
  );
}

export function CardList({ cards: list }: { cards: TarotCard[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {list.map((card, index) => (
        <li key={card.id}>
          <CardPreview card={card} layout="list" priority={index < 5} />
        </li>
      ))}
    </ul>
  );
}

/** Dòng thẻ cuộn ngang, dùng ở trang chủ. */
export function CardRail({ cards: list, label }: { cards: TarotCard[]; label: string }) {
  return (
    <ul aria-label={label} className="scroll-x -mx-gutter px-gutter">
      {list.map((card) => (
        <li key={card.id} className="w-[86px] shrink-0 snap-start">
          <Link to={`/card/${card.slug}`}>
            <div className="card-frame aspect-[250/429] w-full">
              <CardImage card={card} thumb className="h-full w-full" />
            </div>
            <p className="mt-1 truncate text-2xs text-ivory/90">{card.nameEn}</p>
            <p className="truncate text-[0.625rem] text-faint">{groupLabel(card)}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
