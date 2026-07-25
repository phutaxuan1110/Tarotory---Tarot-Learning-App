import { Button } from '@/components/ui';

/** Khối "đến hạn hôm nay" ở đầu trang Ôn tập. */
export function DueSummary({ count, onStart }: { count: number; onStart: () => void }) {
  return (
    <section className="panel p-4">
      <div className="flex items-baseline justify-between">
        <p className="label-eyebrow">Đến hạn hôm nay</p>
        <span className="font-numeral text-2xs text-muted">{count} lá</span>
      </div>
      <p className="mt-1 font-display text-4xl leading-none text-gold">{count}</p>
      {count > 0 ? (
        <Button block variant="gold" className="mt-3" onClick={onStart}>
          Bắt đầu ôn {count} lá
        </Button>
      ) : (
        <p className="mt-2 text-[0.875rem] text-muted">
          Không có lá nào đến hạn. Bạn có thể học thêm lá mới ở trang Học.
        </p>
      )}
    </section>
  );
}
