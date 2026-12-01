import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { MOTION_TOKENS } from '@/src/animation/motionTokens';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { useFloatingPosition } from '@/src/components/ui/hooks/useFloatingPosition';
import {
  useBodyScrollLock,
  useFocusTrap,
} from '@/src/components/ui/hooks/useOverlayLifecycle';
import { Button } from '@/src/components/ui/controls/Controls';
import { cn, FLOATING_PANEL_CLASS } from '@/src/components/ui/tokens';

/* ------------------------------ MODAL / DIALOG ------------------------------ */

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  closeLabel?: string;
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const Dialog: React.FC<DialogProps> = ({
  open,
  onClose,
  title,
  eyebrow,
  closeLabel = 'Close dialog',
  size = 'md',
  children,
  footer,
}) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useBodyScrollLock(open);
  useFocusTrap(panelRef, open);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  const maxW =
    size === 'sm' ? 'max-w-md' : size === 'lg' ? 'max-w-2xl' : 'max-w-lg';

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          data-prowlx-floating="true"
          data-prowlx-overlay-backdrop="true"
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="pointer-events-auto fixed inset-0 z-[60] flex items-center justify-center bg-[#030206]/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            initial={
              reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.97, y: 10 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }
            }
            transition={{
              duration: reducedMotion ? 0 : MOTION_TOKENS.duration.micro,
              ease: MOTION_TOKENS.ease.predator,
            }}
            className={cn(
              'prowlx-scrollbar max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-3xl bg-[#0B0A10] p-6 ring-1 ring-white/12 shadow-[0_28px_72px_rgba(0,0,0,0.88)] focus:outline-none sm:p-8',
              maxW
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div className="min-w-0">
                {eyebrow && (
                  <p className="text-xs font-medium text-[#A855F7]">{eyebrow}</p>
                )}
                <h2
                  id={titleId}
                  className="mt-1 font-display text-xl font-semibold text-white"
                >
                  {title}
                </h2>
              </div>
              <button
                type="button"
                data-cursor="navigation"
                onClick={onClose}
                aria-label={closeLabel}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/5 text-[#8D899E] transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4">{children}</div>

            {footer && <div className="mt-6 flex flex-wrap items-center justify-end gap-3">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

interface ConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'destructive';
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
}) => (
  <Dialog
    open={open}
    onClose={onClose}
    eyebrow="Action Confirmation"
    title={title}
    size="sm"
    footer={
      <>
        <Button variant="secondary" onClick={onClose}>
          {cancelLabel}
        </Button>
        <Button
          variant={tone === 'destructive' ? 'destructive' : 'primary'}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </>
    }
  >
    <p className="text-sm leading-relaxed text-[#B6B2C7]">{description}</p>
  </Dialog>
);

/* ------------------------------ TOOLTIP ------------------------------ */

interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactElement<React.HTMLAttributes<HTMLElement>>;
  preferredPlacement?: 'top' | 'bottom';
  delayMs?: number;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  preferredPlacement = 'top',
  delayMs = 140,
}) => {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const tooltipId = useId();
  const reducedMotion = useReducedMotion();

  const coords = useFloatingPosition({
    open,
    anchorRef,
    floatingRef: tipRef,
    preferredPlacement,
    offset: 8,
    viewportPadding: 10,
    minSpaceBeforeFlip: 48,
    maxHeightCap: 96,
    matchAnchorWidth: false,
    minWidth: 110,
    maxWidth: 260,
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const show = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setOpen(true), delayMs);
  };

  const hide = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setOpen(false);
  };

  return (
    <span
      ref={anchorRef}
      className="inline-flex"
      onPointerEnter={(e) => {
        if (e.pointerType !== 'touch') show();
      }}
      onPointerLeave={hide}
      onFocus={show}
      onBlur={hide}
      aria-describedby={open ? tooltipId : undefined}
    >
      {children}
      {typeof document !== 'undefined' &&
        open &&
        createPortal(
          <div
            ref={tipRef}
            id={tooltipId}
            role="tooltip"
            data-prowlx-floating="true"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              transformOrigin: coords.transformOrigin,
            }}
            className="pointer-events-none z-[75]"
          >
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 4, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: reducedMotion ? 0 : 0.12 }}
              className="rounded-lg bg-[#0E0C17]/98 px-2.5 py-1.5 text-[11px] font-medium text-[#E8E8F0] ring-1 ring-white/15 shadow-[0_12px_28px_rgba(0,0,0,0.75)] whitespace-nowrap"
            >
              {content}
            </motion.div>
          </div>,
          document.body
        )}
    </span>
  );
};

/* ------------------------------ POPOVER ------------------------------ */

interface PopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: React.ReactElement;
  children: React.ReactNode;
  minWidth?: number;
  maxWidth?: number;
}

export const Popover: React.FC<PopoverProps> = ({
  open,
  onOpenChange,
  trigger,
  children,
  minWidth = 240,
  maxWidth = 340,
}) => {
  const anchorRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const coords = useFloatingPosition({
    open,
    anchorRef,
    floatingRef: panelRef,
    preferredPlacement: 'bottom',
    offset: 8,
    minWidth,
    maxWidth,
    matchAnchorWidth: false,
  });

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        anchorRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      onOpenChange(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onOpenChange(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, onOpenChange]);

  return (
    <>
      <div ref={anchorRef} className="inline-flex">
        {trigger}
      </div>
      {typeof document !== 'undefined' &&
        open &&
        createPortal(
          <motion.div
            ref={panelRef}
            data-prowlx-floating="true"
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              duration: reducedMotion ? 0 : MOTION_TOKENS.duration.micro,
              ease: MOTION_TOKENS.ease.predator,
            }}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              minWidth: coords.width,
              maxWidth,
              maxHeight: coords.maxHeight,
              transformOrigin: coords.transformOrigin,
            }}
            className={cn(FLOATING_PANEL_CLASS, 'z-[70] prowlx-scrollbar overflow-y-auto p-4')}
          >
            {children}
          </motion.div>,
          document.body
        )}
    </>
  );
};

/* ------------------------------ BOTTOM SHEET & DRAWER ------------------------------ */

interface SheetOrDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
}

export const BottomSheet: React.FC<SheetOrDrawerProps> = ({
  open,
  onClose,
  title,
  children,
  className,
}) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useBodyScrollLock(open);
  useFocusTrap(panelRef, open);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          data-prowlx-floating="true"
          data-prowlx-overlay-backdrop="true"
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="pointer-events-auto fixed inset-0 z-[72] flex items-end justify-center bg-[#030206]/78 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            initial={reducedMotion ? { y: 0 } : { y: 40, opacity: 0.5 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { y: 40, opacity: 0 }}
            transition={{
              duration: reducedMotion ? 0 : MOTION_TOKENS.duration.micro,
              ease: MOTION_TOKENS.ease.predator,
            }}
            className={cn(
              'flex max-h-[82dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-[#0B0A10] ring-1 ring-white/12 shadow-[0_-18px_56px_rgba(0,0,0,0.86)] focus:outline-none',
              className
            )}
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
              <h3 id={titleId} className="font-heading text-sm font-semibold text-white">
                {title}
              </h3>
              <button
                type="button"
                data-cursor="navigation"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-[#E8E8F0] transition-colors hover:bg-white/20"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="prowlx-scrollbar flex-1 overflow-y-auto overscroll-contain p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export const Drawer: React.FC<SheetOrDrawerProps> = ({
  open,
  onClose,
  title,
  children,
  className,
}) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useBodyScrollLock(open);
  useFocusTrap(panelRef, open);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          data-prowlx-floating="true"
          data-prowlx-overlay-backdrop="true"
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="pointer-events-auto fixed inset-0 z-[72] flex justify-end bg-[#030206]/78 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            initial={reducedMotion ? { x: 0 } : { x: 48, opacity: 0.5 }}
            animate={{ x: 0, opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { x: 48, opacity: 0 }}
            transition={{
              duration: reducedMotion ? 0 : MOTION_TOKENS.duration.micro,
              ease: MOTION_TOKENS.ease.predator,
            }}
            className={cn(
              'flex h-full w-full max-w-md flex-col bg-[#0B0A10] ring-1 ring-white/12 shadow-[-20px_0_60px_rgba(0,0,0,0.85)] focus:outline-none',
              className
            )}
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-6 py-5">
              <h3 id={titleId} className="font-display text-lg font-semibold text-white">
                {title}
              </h3>
              <button
                type="button"
                data-cursor="navigation"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-[#E8E8F0] transition-colors hover:bg-white/20"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="prowlx-scrollbar flex-1 overflow-y-auto overscroll-contain p-6">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
