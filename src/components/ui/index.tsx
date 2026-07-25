import { useId, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  block?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-royal text-white active:bg-royal/80 disabled:bg-royal/40',
  secondary: 'border border-line bg-surface/80 text-ivory active:bg-raised',
  ghost: 'text-ivory/80 active:bg-white/5',
  danger: 'border border-red-500/40 bg-red-500/10 text-red-200 active:bg-red-500/20',
  gold: 'bg-gold text-[#241c07] font-semibold active:bg-gold/85 disabled:bg-gold/40',
};

const SIZES = {
  sm: 'px-3 py-2 text-sm',
  md: 'px-4 py-2.5 text-[0.9375rem]',
  lg: 'px-5 py-3.5 text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  block,
  className,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className={cn(
        'tap inline-flex items-center justify-center gap-2 rounded-xl transition-colors disabled:cursor-not-allowed disabled:opacity-60',
        VARIANTS[variant],
        SIZES[size],
        block && 'w-full',
        className,
      )}
    />
  );
}

export function Chip({
  active,
  children,
  onClick,
  ariaLabel,
}: {
  active?: boolean;
  children: ReactNode;
  onClick?: () => void;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'shrink-0 rounded-full border px-3 py-2 text-[0.8125rem] leading-none transition-colors',
        active
          ? 'border-gold/70 bg-gold/15 text-gold-soft'
          : 'border-line/70 bg-surface/60 text-muted active:bg-raised',
      )}
    >
      {children}
    </button>
  );
}

export function ProgressBar({
  value,
  max = 100,
  label,
  tone = 'royal',
}: {
  value: number;
  max?: number;
  label?: string;
  tone?: 'royal' | 'gold';
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label={label ?? 'Tiến độ'}
      className="h-1.5 w-full overflow-hidden rounded-full bg-white/8"
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-500',
          tone === 'gold' ? 'bg-gold' : 'bg-royal-soft',
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('relative overflow-hidden rounded-lg bg-white/[0.06]', className)}
      aria-hidden="true"
    >
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl2 border border-dashed border-line/70 px-6 py-10 text-center">
      {icon ? <div className="text-gold/70">{icon}</div> : null}
      <h3 className="text-base text-ivory">{title}</h3>
      <p className="max-w-[16rem] text-sm text-muted">{description}</p>
      {action}
    </div>
  );
}

export function ErrorState({
  title,
  description,
  onRetry,
}: {
  title: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-xl2 border border-red-500/30 bg-red-500/[0.07] px-6 py-8 text-center"
    >
      <h3 className="text-base text-ivory">{title}</h3>
      <p className="max-w-[18rem] text-sm text-red-100/80">{description}</p>
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Thử lại
        </Button>
      ) : null}
    </div>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex gap-1 rounded-xl border border-line/60 bg-surface/70 p-1"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'tap flex-1 rounded-lg px-3 py-2 text-[0.8125rem] transition-colors',
              active ? 'bg-royal/80 text-white' : 'text-muted active:bg-white/5',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function Accordion({
  title,
  eyebrow,
  children,
  defaultOpen = false,
}: {
  title: string;
  eyebrow?: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();

  return (
    <section className="panel overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={id}
        className="tap flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
      >
        <span className="min-w-0">
          {eyebrow ? <span className="label-eyebrow block">{eyebrow}</span> : null}
          <span className="block font-display text-[1.0625rem] text-ivory">{title}</span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn('size-5 shrink-0 text-muted transition-transform', open && 'rotate-180')}
        />
      </button>
      <div id={id} hidden={!open} className="px-4 pb-4">
        {children}
      </div>
    </section>
  );
}

export function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="panel px-3.5 py-3">
      <span className="label-eyebrow">{label}</span>
      <p className="mt-1 font-display text-2xl leading-none text-ivory">{value}</p>
      {hint ? <p className="mt-1 text-2xs text-faint">{hint}</p> : null}
    </div>
  );
}
