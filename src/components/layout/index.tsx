import { NavLink, useNavigate } from 'react-router-dom';
import { BookOpen, ChevronLeft, GraduationCap, Home, RefreshCw, Search, User } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { dueCardIds } from '@/services/srs';
import { cn } from '@/utils';

/**
 * Vỏ ứng dụng. Trên điện thoại chiếm toàn màn hình; trên desktop nội dung
 * nằm giữa trong khung rộng tối đa 480px, không có sidebar hay dashboard riêng.
 */
export function MobileShell({ children }: { children: ReactNode }) {
  return <div className="phone-shell">{children}</div>;
}

export function Header({
  title,
  subtitle,
  back,
  actions,
  sticky = true,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  actions?: ReactNode;
  sticky?: boolean;
}) {
  const navigate = useNavigate();

  return (
    <header
      className={cn(
        'z-30 px-edge',
        sticky && 'sticky top-0',
        'border-b border-line/40 bg-deep/85 backdrop-blur-md',
      )}
    >
      <div className="flex items-center gap-2 px-3 pb-2.5 pt-[calc(env(safe-area-inset-top)+0.625rem)]">
        {back ? (
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Quay lại"
            className="tap -ml-1 grid place-items-center rounded-lg text-ivory active:bg-white/5"
          >
            <ChevronLeft aria-hidden="true" className="size-6" />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-[1.1875rem] leading-tight text-ivory">
            {title}
          </h1>
          {subtitle ? <p className="truncate text-2xs text-muted">{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
      </div>
    </header>
  );
}

export function HeaderIconLink({
  to,
  label,
  children,
}: {
  to: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <NavLink
      to={to}
      aria-label={label}
      className="tap grid place-items-center rounded-lg text-ivory/85 active:bg-white/5"
    >
      {children}
    </NavLink>
  );
}

const NAV_ITEMS = [
  { to: '/', label: 'Trang chủ', Icon: Home },
  { to: '/library', label: 'Thư viện', Icon: BookOpen },
  { to: '/learn', label: 'Học', Icon: GraduationCap },
  { to: '/review', label: 'Ôn tập', Icon: RefreshCw },
  { to: '/progress', label: 'Tiến độ', Icon: User },
] as const;

/**
 * Bottom navigation cố định. Luôn nằm trên vùng an toàn của iPhone nhờ
 * padding theo env(safe-area-inset-bottom).
 */
export function BottomNav() {
  const progress = useAppStore((s) => s.progress);
  const due = dueCardIds(progress).length;

  return (
    <nav
      aria-label="Điều hướng chính"
      className="app-nav-bar border-t border-line/50 bg-deep/95 backdrop-blur-lg"
    >
      <ul className="flex items-stretch justify-around">
        {NAV_ITEMS.map(({ to, label, Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'app-nav-bar__item tap relative flex flex-col items-center justify-center gap-1',
                  isActive ? 'text-gold' : 'text-muted',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className="relative">
                    <Icon aria-hidden="true" className="size-[1.375rem]" strokeWidth={isActive ? 2.2 : 1.7} />
                    {to === '/review' && due > 0 ? (
                      <span
                        aria-hidden="true"
                        className="absolute -right-2.5 -top-1.5 min-w-[1.05rem] rounded-full bg-gold px-1 text-center font-numeral text-[0.5625rem] font-bold leading-[1.05rem] text-[#241c07]"
                      >
                        {due > 99 ? '99+' : due}
                      </span>
                    ) : null}
                  </span>
                  <span className="text-[0.625rem] leading-none">{label}</span>
                  {to === '/review' && due > 0 ? (
                    <span className="sr-only">{due} lá đến hạn ôn</span>
                  ) : null}
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 h-[2px] w-8 rounded-full bg-gold"
                    />
                  ) : null}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Vùng nội dung có chừa chỗ cho bottom navigation. */
export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return <main className={cn('flex-1 px-gutter pad-for-nav pt-4', className)}>{children}</main>;
}

export { Search as SearchIcon };
