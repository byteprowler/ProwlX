import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { MOTION_TOKENS } from '@/src/animation/motionTokens';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';

export type ToastTone = 'default' | 'success' | 'warning';

export interface ToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
}

interface ToastRecord extends ToastInput {
  id: string;
}

interface ToastContextValue {
  toast: (input: ToastInput) => string;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());
  const reducedMotion = useReducedMotion();

  const dismissToast = useCallback((id: string) => {
    const t = timersRef.current.get(id);
    if (t) {
      window.clearTimeout(t);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    ({ durationMs = 3400, tone = 'default', ...rest }: ToastInput) => {
      const id = `prowlx-toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, tone, durationMs, ...rest }]);
      if (typeof window !== 'undefined' && durationMs > 0) {
        const timer = window.setTimeout(() => {
          dismissToast(id);
        }, durationMs);
        timersRef.current.set(id, timer);
      }
      return id;
    },
    [dismissToast]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ toast, dismissToast }}>
      {children}
      {typeof document !== 'undefined' &&
        createPortal(
          <div
            data-prowlx-floating="true"
            aria-live="polite"
            aria-atomic="false"
            className="pointer-events-none fixed bottom-4 right-4 z-[85] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2.5 sm:bottom-6 sm:right-6"
          >
            <AnimatePresence initial={false}>
              {toasts.map((item) => {
                const isSuccess = item.tone === 'success';
                const isWarning = item.tone === 'warning';
                return (
                  <motion.div
                    key={item.id}
                    role="status"
                    initial={
                      reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.97 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }
                    }
                    transition={{
                      duration: reducedMotion ? 0 : MOTION_TOKENS.duration.micro,
                      ease: MOTION_TOKENS.ease.predator,
                    }}
                    className={`pointer-events-auto flex items-start gap-3 rounded-2xl bg-[#0C0B13]/[0.97] p-4 shadow-[0_18px_48px_rgba(0,0,0,0.82)] ring-1 backdrop-blur-xl ${
                      isSuccess
                        ? 'ring-[#34D399]/35'
                        : isWarning
                          ? 'ring-[#D4AF37]/40'
                          : 'ring-white/14'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {isSuccess ? (
                        <CheckCircle2 className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                      ) : isWarning ? (
                        <AlertCircle className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                      ) : (
                        <Info className="h-4 w-4 text-[#C084FC]" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-heading text-xs font-semibold text-white">
                        {item.title}
                      </p>
                      {item.description && (
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[#9A96AA]">
                          {item.description}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      data-cursor="cta"
                      onClick={() => dismissToast(item.id)}
                      aria-label="Dismiss notification"
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#777484] transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      toast: () => '',
      dismissToast: () => {},
    };
  }
  return ctx;
}
