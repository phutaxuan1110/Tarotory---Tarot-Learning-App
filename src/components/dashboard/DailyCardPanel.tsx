import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CardImage } from '@/components/cards/CardImage';
import { Button } from '@/components/ui';
import type { TarotCard } from '@/types';

/**
 * Lá bài của ngày. Thông điệp được che đến khi người dùng chủ động mở,
 * để việc rút lá vẫn giữ được cảm giác chờ đợi.
 */
export function DailyCardPanel({
  card,
  reversed,
}: {
  card: TarotCard | undefined;
  reversed: boolean;
}) {
  const [revealed, setRevealed] = useState(false);

  return (
    <section className="panel overflow-hidden">
      <div className="flex gap-3.5 p-4">
        <div className="card-frame w-[92px] shrink-0">
          {card ? (
            <CardImage
              card={card}
              reversed={reversed}
              priority
              className="aspect-[250/429] w-full"
            />
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="label-eyebrow">Lá bài của ngày</p>
          {card ? (
            <>
              <h2 className="mt-0.5 font-display text-[1.25rem] leading-tight text-ivory">
                {card.nameEn}
              </h2>
              <p className="text-[0.8125rem] text-muted">
                {card.nameVi} · {reversed ? 'lá đảo ngược' : 'lá xuôi'}
              </p>

              {revealed ? (
                <p className="mt-2 font-display text-[0.875rem] italic leading-snug text-gold-soft">
                  {card.shortMessage}
                </p>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-2.5"
                  onClick={() => setRevealed(true)}
                >
                  Xem thông điệp
                </Button>
              )}

              <Link
                to={`/card/${card.slug}`}
                className="mt-2 block text-[0.8125rem] text-royal-soft underline underline-offset-2"
              >
                Mở trang chi tiết
              </Link>
            </>
          ) : null}
        </div>
      </div>
      <p className="gold-rule" />
      <p className="px-4 py-2 text-2xs text-faint">
        Lá của ngày cố định theo ngày, tải lại trang không đổi lá.
      </p>
    </section>
  );
}
