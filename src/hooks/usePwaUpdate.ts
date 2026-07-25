import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

interface PwaUpdate {
  needRefresh: boolean;
  offlineReady: boolean;
  update: () => void;
  dismiss: () => void;
}

/**
 * Đăng ký service worker và theo dõi phiên bản mới.
 * Mỗi lần deploy trên Vercel sinh service worker mới, người dùng sẽ thấy
 * lời mời cập nhật thay vì bị kẹt ở bản cũ trong cache.
 */
export function usePwaUpdate(): PwaUpdate {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [updateSW, setUpdateSW] = useState<((reload?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const fn = registerSW({
      immediate: true,
      onNeedRefresh: () => setNeedRefresh(true),
      onOfflineReady: () => setOfflineReady(true),
    });
    setUpdateSW(() => fn);
  }, []);

  return {
    needRefresh,
    offlineReady,
    update: () => {
      setNeedRefresh(false);
      void updateSW?.(true);
    },
    dismiss: () => setNeedRefresh(false),
  };
}
