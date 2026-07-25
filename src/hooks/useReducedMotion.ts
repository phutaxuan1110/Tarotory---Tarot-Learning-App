import { useEffect, useState } from 'react';
import { useAppStore } from '@/store/useAppStore';

/**
 * Trả về true khi hệ điều hành yêu cầu giảm chuyển động, hoặc khi người dùng
 * tự bật tùy chọn đó trong Cài đặt.
 */
export function useReducedMotion(): boolean {
  const userPreference = useAppStore((s) => s.settings.reduceMotion);
  const [systemPreference, setSystemPreference] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setSystemPreference(query.matches);
    const onChange = (event: MediaQueryListEvent) => setSystemPreference(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return systemPreference || userPreference;
}
