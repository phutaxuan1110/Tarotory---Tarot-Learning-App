import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn, createId } from '@/utils';
import { Button } from './index';

/* ------------------------------- Bottom sheet ------------------------------ */

export function BottomSheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="absolute inset-0 bg-black/65"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 420, damping: 38 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.4 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110) onClose();
            }}
            className="relative w-full max-w-[480px] rounded-t-xl3 border-t border-line/70 bg-deep shadow-lift"
          >
            <div className="flex items-center justify-between gap-3 px-4 pt-3">
              <div aria-hidden="true" className="mx-auto h-1 w-10 rounded-full bg-white/20" />
            </div>
            <div className="flex items-start justify-between gap-3 px-4 pb-2 pt-3">
              <h2 className="font-display text-lg text-ivory">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="tap -mr-2 -mt-2 grid place-items-center rounded-lg text-muted active:bg-white/5"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>
            <div className="max-h-[65dvh] overflow-y-auto px-4 pb-2">{children}</div>
            <div className="px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3">{footer}</div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/* ------------------------------ Confirm dialog ----------------------------- */

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Xác nhận',
  destructive,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <BottomSheet
      open={open}
      onClose={onCancel}
      title={title}
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" block onClick={onCancel}>
            Hủy
          </Button>
          <Button variant={destructive ? 'danger' : 'primary'} block onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <p className="prose-vi">{message}</p>
    </BottomSheet>
  );
}

/* ---------------------------------- Toast --------------------------------- */

type ToastTone = 'info' | 'success' | 'error';

interface Toast {
  id: string;
  message: string;
  tone: ToastTone;
}

interface ToastApi {
  show: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<number[]>([]);

  const show = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = createId('toast');
    setToasts((list) => [...list.slice(-2), { id, message, tone }]);
    const timer = window.setTimeout(() => {
      setToasts((list) => list.filter((t) => t.id !== id));
    }, 2800);
    timers.current.push(timer);
  }, []);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const api = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="above-app-nav pointer-events-none fixed inset-x-0 z-[60] mx-auto flex max-w-[480px] flex-col items-center gap-2 px-4"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              className={cn(
                'glass max-w-full rounded-xl px-4 py-2.5 text-center text-sm shadow-card',
                toast.tone === 'success' && 'border-gold/40 text-gold-soft',
                toast.tone === 'error' && 'border-red-400/40 text-red-100',
                toast.tone === 'info' && 'text-ivory',
              )}
            >
              {toast.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast phải được dùng bên trong ToastProvider');
  return ctx;
}
