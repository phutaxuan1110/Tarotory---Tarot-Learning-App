import { useEffect, useRef } from 'react';
import { useAppStore } from '@/store/useAppStore';

/**
 * Đếm thời gian học cho một lá bài và ghi lại khi rời khỏi lá đó.
 * Tạm dừng khi tab bị ẩn để không tính thời gian người dùng không thực học.
 */
export function useStudyTimer(cardId: string | null | undefined): void {
  const logStudyTime = useAppStore((s) => s.logStudyTime);
  const accumulated = useRef(0);
  const startedAt = useRef<number | null>(null);

  useEffect(() => {
    if (!cardId) return undefined;

    accumulated.current = 0;
    startedAt.current = document.visibilityState === 'visible' ? Date.now() : null;

    const stop = () => {
      if (startedAt.current !== null) {
        accumulated.current += (Date.now() - startedAt.current) / 1000;
        startedAt.current = null;
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') startedAt.current = Date.now();
      else stop();
    };

    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      stop();
      const seconds = Math.round(accumulated.current);
      // Bỏ qua những lần chỉ ghé qua dưới 3 giây.
      if (seconds >= 3) logStudyTime(cardId, seconds);
    };
  }, [cardId, logStudyTime]);
}
