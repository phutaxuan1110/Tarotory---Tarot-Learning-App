import { useCallback, useEffect, useState } from 'react';

type Permission = 'default' | 'granted' | 'denied' | 'unsupported';

/**
 * Thông báo trình duyệt chỉ được gửi sau khi người dùng chủ động cấp quyền.
 * Hook này không tự gọi requestPermission ở lần tải trang đầu.
 */
export function useNotifications() {
  const [permission, setPermission] = useState<Permission>('unsupported');

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return;
    }
    setPermission(Notification.permission as Permission);
  }, []);

  const request = useCallback(async (): Promise<Permission> => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    const result = (await Notification.requestPermission()) as Permission;
    setPermission(result);
    return result;
  }, []);

  const notify = useCallback(
    (title: string, body: string) => {
      if (permission !== 'granted') return false;
      try {
        new Notification(title, { body, icon: '/icons/icon-192.png' });
        return true;
      } catch (error) {
        console.error('Không gửi được thông báo.', error);
        return false;
      }
    },
    [permission],
  );

  return { permission, request, notify };
}
