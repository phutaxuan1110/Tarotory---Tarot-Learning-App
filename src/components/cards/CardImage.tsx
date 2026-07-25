import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { getCardImage, getCardThumb } from '@/data/imageManifest';
import type { TarotCard } from '@/types';
import { cn } from '@/utils';

interface CardImageProps {
  card: TarotCard;
  reversed?: boolean;
  thumb?: boolean;
  /** Ảnh đầu tiên trên màn hình nên tải ngay, phần còn lại tải lười. */
  priority?: boolean;
  className?: string;
  rounded?: string;
}

/**
 * Ảnh lá bài. Lá đảo ngược được thể hiện bằng cách xoay ảnh 180 độ bằng CSS,
 * kèm chuyển động mượt; nội dung alt luôn có cả tên tiếng Anh và tiếng Việt.
 */
export function CardImage({
  card,
  reversed = false,
  thumb = false,
  priority = false,
  className,
  rounded = 'rounded-lg',
}: CardImageProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const src = thumb ? getCardThumb(card.slug) : getCardImage(card.slug);

  const alt = `${card.nameEn} – ${card.nameVi}${reversed ? ' (lá đảo ngược)' : ''}`;

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={`Không tải được ảnh lá ${alt}`}
        className={cn(
          'flex flex-col items-center justify-center gap-1.5 bg-surface/80 p-2 text-center',
          rounded,
          className,
        )}
      >
        <ImageOff aria-hidden="true" className="size-5 text-gold/60" />
        <span className="font-display text-[0.6875rem] leading-tight text-muted">
          {card.nameEn}
        </span>
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden bg-black/30', rounded, className)}>
      {!loaded ? <div aria-hidden="true" className="absolute inset-0 animate-pulse bg-white/5" /> : null}
      <img
        src={src}
        alt={alt}
        width={thumb ? 140 : 250}
        height={thumb ? 240 : 429}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={cn(
          'h-full w-full object-cover transition-[transform,opacity] duration-500',
          reversed && 'rotate-180',
          loaded ? 'opacity-100' : 'opacity-0',
        )}
      />
    </div>
  );
}

/** Lá bài trong khung vàng mảnh — chi tiết nhận diện dùng lại ở nhiều màn hình. */
export function FramedCard({
  card,
  reversed,
  priority,
  className,
}: {
  card: TarotCard;
  reversed?: boolean;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('card-frame aspect-[250/429]', className)}>
      <CardImage card={card} reversed={reversed} priority={priority} className="h-full w-full" />
    </div>
  );
}
