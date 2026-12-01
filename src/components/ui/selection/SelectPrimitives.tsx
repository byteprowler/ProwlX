import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react';
import { MOTION_TOKENS } from '@/src/animation/motionTokens';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { useFloatingPosition } from '@/src/components/ui/hooks/useFloatingPosition';
import { BottomSheet } from '@/src/components/ui/overlays/Overlays';
import { EmptyState, LoadingIndicator } from '@/src/components/ui/feedback/Feedback';
import {
  cn,
  CONTROL_SURFACE_CLASS,
  FieldVisualState,
  FLOATING_PANEL_CLASS,
  getControlRingClass,
} from '@/src/components/ui/tokens';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  badge?: string;
  keywords?: string[];
  icon?: React.ReactNode;
  thumbnailSrc?: string;
  disabled?: boolean;
}

interface SharedSelectProps<T extends string = string> {
  id?: string;
  value: T;
  onChange: (value: T) => void;
  options: Array<SelectOption<T>>;
  placeholder?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  leadingIcon?: React.ReactNode;
  state?: FieldVisualState;
  disabled?: boolean;
  loading?: boolean;
  emptyText?: string;
  maxMenuHeightPx?: number;
  minMenuWidth?: number;
  mobileBottomSheet?: boolean;
  mobileSheetTitle?: string;
  className?: string;
  triggerClassName?: string;
}

function useCompactMobileQuery(enabled: boolean): boolean {
  const [compact, setCompact] = useState<boolean>(() =>
    typeof window !== 'undefined' && enabled ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      setCompact(false);
      return;
    }
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setCompact(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [enabled]);

  return compact;
}

/* ============================== BESPOKE SELECT ============================== */

export function Select<T extends string = string>({
  id,
  value,
  onChange,
  options,
  placeholder = 'Select an option…',
  ariaLabel,
  ariaLabelledBy,
  leadingIcon,
  state = 'default',
  disabled = false,
  loading = false,
  emptyText = 'No options available.',
  maxMenuHeightPx = 300,
  minMenuWidth = 220,
  mobileBottomSheet = false,
  mobileSheetTitle = 'Select option',
  className,
  triggerClassName,
}: SharedSelectProps<T>) {
  const autoId = useId();
  const triggerId = id ?? `prowlx-select-${autoId}`;
  const listboxId = `${triggerId}-listbox`;
  const reducedMotion = useReducedMotion();
  const useSheet = useCompactMobileQuery(mobileBottomSheet);

  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const typeaheadRef = useRef<{ buffer: string; timer: number | null }>({
    buffer: '',
    timer: null,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);

  const coords = useFloatingPosition({
    open: open && !useSheet,
    anchorRef: triggerRef,
    floatingRef: panelRef,
    preferredPlacement: 'bottom',
    offset: 8,
    maxHeightCap: maxMenuHeightPx,
    minWidth: minMenuWidth,
    matchAnchorWidth: true,
  });

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  const findNextEnabledIndex = useCallback(
    (startIdx: number, delta: 1 | -1) => {
      if (options.length === 0) return -1;
      for (let step = 0; step < options.length; step += 1) {
        const candidate =
          (startIdx + delta * step + options.length) % options.length;
        if (!options[candidate]?.disabled) return candidate;
      }
      return -1;
    },
    [options]
  );

  const openMenu = useCallback(
    (preferLast = false) => {
      if (disabled || loading) return;
      const selectedIdx = options.findIndex(
        (opt) => opt.value === value && !opt.disabled
      );
      const initialIdx =
        selectedIdx >= 0
          ? selectedIdx
          : preferLast
            ? findNextEnabledIndex(options.length - 1, -1)
            : findNextEnabledIndex(0, 1);
      setHighlightedIndex(initialIdx);
      setOpen(true);
    },
    [disabled, loading, options, value, findNextEnabledIndex]
  );

  const closeMenu = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) {
      window.requestAnimationFrame(() => {
        triggerRef.current?.focus({ preventScroll: true });
      });
    }
  }, []);

  const commitIndex = useCallback(
    (idx: number) => {
      const opt = options[idx];
      if (!opt || opt.disabled) return;
      onChange(opt.value);
      closeMenu(true);
    },
    [options, onChange, closeMenu]
  );

  useEffect(() => {
    if (!open || highlightedIndex < 0) return;
    optionRefs.current[highlightedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [open, highlightedIndex]);

  useEffect(() => {
    if (!open || useSheet) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeMenu(true);
      } else if (e.key === 'Tab') {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, useSheet, closeMenu]);

  useEffect(() => {
    const t = typeaheadRef.current;
    return () => {
      if (t.timer) window.clearTimeout(t.timer);
    };
  }, []);

  const handleTypeahead = (char: string) => {
    const stateBuf = typeaheadRef.current;
    if (stateBuf.timer) window.clearTimeout(stateBuf.timer);
    stateBuf.buffer += char.toLowerCase();
    stateBuf.timer = window.setTimeout(() => {
      stateBuf.buffer = '';
    }, 680);

    const start = highlightedIndex >= 0 ? highlightedIndex + 1 : 0;
    for (let offset = 0; offset < options.length; offset += 1) {
      const idx = (start + offset) % options.length;
      const opt = options[idx];
      if (!opt.disabled && opt.label.toLowerCase().startsWith(stateBuf.buffer)) {
        setHighlightedIndex(idx);
        return;
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        openMenu(false);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        openMenu(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        findNextEnabledIndex(prev >= 0 ? prev + 1 : 0, 1)
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        findNextEnabledIndex(prev >= 0 ? prev - 1 : options.length - 1, -1)
      );
    } else if (e.key === 'Home') {
      e.preventDefault();
      setHighlightedIndex(findNextEnabledIndex(0, 1));
    } else if (e.key === 'End') {
      e.preventDefault();
      setHighlightedIndex(findNextEnabledIndex(options.length - 1, -1));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (highlightedIndex >= 0) commitIndex(highlightedIndex);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu(true);
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      handleTypeahead(e.key);
    }
  };

  const activeDescendantId =
    open && highlightedIndex >= 0
      ? `${listboxId}-opt-${highlightedIndex}`
      : undefined;

  const renderOptionsList = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-8">
          <LoadingIndicator label="Loading options…" />
        </div>
      );
    }
    if (options.length === 0) {
      return <EmptyState compact title={emptyText} />;
    }
    return (
      <div className="space-y-1 p-1.5">
        {options.map((opt, idx) => {
          const selected = opt.value === value;
          const highlighted = idx === highlightedIndex;
          return (
            <div
              key={opt.value}
              ref={(el) => {
                optionRefs.current[idx] = el;
              }}
              id={`${listboxId}-opt-${idx}`}
              role="option"
              aria-selected={selected}
              aria-disabled={opt.disabled || undefined}
              data-highlighted={highlighted ? 'true' : undefined}
              data-cursor={opt.disabled ? 'disabled' : 'cta'}
              onPointerEnter={() => {
                if (!opt.disabled) setHighlightedIndex(idx);
              }}
              onClick={() => !opt.disabled && commitIndex(idx)}
              className={cn(
                'flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition-all select-none',
                opt.disabled
                  ? 'opacity-40 cursor-not-allowed text-[#777484]'
                  : 'cursor-pointer',
                selected && !opt.disabled
                  ? 'bg-[#7C3AED]/20 text-white ring-1 ring-[#A855F7]/45'
                  : highlighted && !opt.disabled
                    ? 'bg-white/[0.08] text-white ring-1 ring-white/20'
                    : !opt.disabled
                      ? 'text-[#D6D3E3] hover:bg-white/[0.06] hover:text-white'
                      : ''
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                {opt.thumbnailSrc ? (
                  <img
                    src={opt.thumbnailSrc}
                    alt=""
                    aria-hidden="true"
                    className="h-7 w-7 shrink-0 rounded-md object-cover ring-1 ring-white/15"
                  />
                ) : opt.icon ? (
                  <span className="shrink-0">{opt.icon}</span>
                ) : null}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{opt.label}</span>
                    {opt.badge && (
                      <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-[#C084FC]">
                        {opt.badge}
                      </span>
                    )}
                  </div>
                  {opt.description && (
                    <p className="mt-0.5 truncate text-[11px] text-[#8D899E]">
                      {opt.description}
                    </p>
                  )}
                </div>
              </div>
              {selected && (
                <Check className="h-4 w-4 shrink-0 text-[#C084FC]" aria-hidden="true" />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className={cn('relative', className)}>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={activeDescendantId}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        disabled={disabled}
        data-cursor={disabled ? 'disabled' : 'cta'}
        onClick={() => (open ? closeMenu(false) : openMenu(false))}
        onKeyDown={handleKeyDown}
        className={cn(
          'flex min-h-[46px] w-full items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left text-sm focus:outline-none',
          CONTROL_SURFACE_CLASS,
          getControlRingClass(open ? 'default' : state, disabled),
          open && 'ring-1 ring-[#A855F7]',
          triggerClassName
        )}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {selectedOption?.thumbnailSrc ? (
            <img
              src={selectedOption.thumbnailSrc}
              alt=""
              aria-hidden="true"
              className="h-5 w-5 shrink-0 rounded object-cover ring-1 ring-white/15"
            />
          ) : selectedOption?.icon ? (
            <span className="shrink-0">{selectedOption.icon}</span>
          ) : leadingIcon ? (
            <span className="shrink-0 text-[#8D899E]" aria-hidden="true">
              {leadingIcon}
            </span>
          ) : null}

          <span className="min-w-0 truncate">
            {selectedOption ? (
              <span className="font-medium text-white">{selectedOption.label}</span>
            ) : (
              <span className="text-[#777484]">{placeholder}</span>
            )}
          </span>
        </span>

        {loading ? (
          <Loader2
            className="h-4 w-4 shrink-0 animate-spin text-[#C084FC]"
            aria-hidden="true"
          />
        ) : (
          <ChevronDown
            className={cn(
              'h-4 w-4 shrink-0 transition-transform duration-200',
              open ? 'rotate-180 text-[#C084FC]' : 'text-[#8D899E]'
            )}
            aria-hidden="true"
          />
        )}
      </button>

      {useSheet ? (
        <BottomSheet
          open={open}
          onClose={() => closeMenu(true)}
          title={mobileSheetTitle}
        >
          <div id={listboxId} role="listbox" aria-label={ariaLabel ?? mobileSheetTitle}>
            {renderOptionsList()}
          </div>
        </BottomSheet>
      ) : (
        typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={panelRef}
                id={listboxId}
                role="listbox"
                aria-label={ariaLabel ?? mobileSheetTitle}
                data-prowlx-floating="true"
                initial={
                  reducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0.85, y: coords.placement === 'bottom' ? -5 : 5, scale: 0.985 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: coords.placement === 'bottom' ? -4 : 4, scale: 0.98 }
                }
                transition={{
                  duration: reducedMotion ? 0 : 0.14,
                  ease: MOTION_TOKENS.ease.predator,
                }}
                style={{
                  position: 'fixed',
                  top: coords.top,
                  left: coords.left,
                  width: coords.width,
                  maxHeight: coords.maxHeight,
                  transformOrigin: coords.transformOrigin,
                }}
                className={cn(
                  FLOATING_PANEL_CLASS,
                  'prowlx-scrollbar z-[70] overflow-y-auto overscroll-contain'
                )}
              >
                {renderOptionsList()}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      )}
    </div>
  );
}

/* ============================== BESPOKE SEARCHABLE COMBOBOX ============================== */

interface ComboboxProps<T extends string = string> extends SharedSelectProps<T> {
  searchPlaceholder?: string;
}

export function Combobox<T extends string = string>({
  id,
  value,
  onChange,
  options,
  placeholder = 'Select or search…',
  searchPlaceholder = 'Search…',
  ariaLabel,
  ariaLabelledBy,
  leadingIcon,
  state = 'default',
  disabled = false,
  loading = false,
  emptyText = 'No matching items found.',
  maxMenuHeightPx = 340,
  minMenuWidth = 260,
  mobileBottomSheet = true,
  mobileSheetTitle = 'Select item',
  className,
  triggerClassName,
}: ComboboxProps<T>) {
  const autoId = useId();
  const triggerId = id ?? `prowlx-combo-${autoId}`;
  const listboxId = `${triggerId}-listbox`;
  const searchInputId = `${triggerId}-search`;
  const reducedMotion = useReducedMotion();
  const useSheet = useCompactMobileQuery(mobileBottomSheet);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLDivElement | null>>([]);

  const coords = useFloatingPosition({
    open: open && !useSheet,
    anchorRef: triggerRef,
    floatingRef: panelRef,
    preferredPlacement: 'bottom',
    offset: 8,
    maxHeightCap: maxMenuHeightPx,
    minWidth: minMenuWidth,
    matchAnchorWidth: true,
  });

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      if (opt.label.toLowerCase().includes(q)) return true;
      if (opt.badge?.toLowerCase().includes(q)) return true;
      if (opt.description?.toLowerCase().includes(q)) return true;
      return Boolean(opt.keywords?.some((kw) => kw.toLowerCase().includes(q)));
    });
  }, [options, query]);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  const findNextEnabled = useCallback(
    (startIdx: number, delta: 1 | -1) => {
      if (filteredOptions.length === 0) return -1;
      for (let step = 0; step < filteredOptions.length; step += 1) {
        const candidate =
          (startIdx + delta * step + filteredOptions.length) %
          filteredOptions.length;
        if (!filteredOptions[candidate]?.disabled) return candidate;
      }
      return -1;
    },
    [filteredOptions]
  );

  const openPanel = useCallback(() => {
    if (disabled || loading) return;
    setQuery('');
    const idx = options.findIndex((opt) => opt.value === value && !opt.disabled);
    setHighlightedIndex(idx >= 0 ? idx : 0);
    setOpen(true);
  }, [disabled, loading, options, value]);

  const closePanel = useCallback((restoreFocus = true) => {
    setOpen(false);
    setQuery('');
    if (restoreFocus) {
      window.requestAnimationFrame(() => {
        triggerRef.current?.focus({ preventScroll: true });
      });
    }
  }, []);

  const commitFilteredIndex = useCallback(
    (idx: number) => {
      const opt = filteredOptions[idx];
      if (!opt || opt.disabled) return;
      onChange(opt.value);
      closePanel(true);
    },
    [filteredOptions, onChange, closePanel]
  );

  useEffect(() => {
    if (!open) return;
    const timer = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(timer);
  }, [open, useSheet]);

  useEffect(() => {
    setHighlightedIndex(findNextEnabled(0, 1));
  }, [query, findNextEnabled]);

  useEffect(() => {
    if (!open || highlightedIndex < 0) return;
    optionRefs.current[highlightedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [open, highlightedIndex]);

  useEffect(() => {
    if (!open || useSheet) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
      setQuery('');
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closePanel(true);
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, useSheet, closePanel]);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => findNextEnabled(prev >= 0 ? prev + 1 : 0, 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        findNextEnabled(prev >= 0 ? prev - 1 : filteredOptions.length - 1, -1)
      );
    } else if (e.key === 'Home') {
      e.preventDefault();
      setHighlightedIndex(findNextEnabled(0, 1));
    } else if (e.key === 'End') {
      e.preventDefault();
      setHighlightedIndex(findNextEnabled(filteredOptions.length - 1, -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex >= 0) commitFilteredIndex(highlightedIndex);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closePanel(true);
    } else if (e.key === 'Tab') {
      setOpen(false);
      setQuery('');
    }
  };

  const activeDescendantId =
    open && highlightedIndex >= 0
      ? `${listboxId}-opt-${highlightedIndex}`
      : undefined;

  const renderComboboxBody = () => (
    <>
      <div className="sticky top-0 z-10 border-b border-white/10 bg-[#0C0B13]/[0.98] p-2.5">
        <div className="flex items-center gap-2 rounded-xl bg-[#05040A]/92 px-3 py-2 ring-1 ring-white/10 focus-within:ring-[#A855F7]">
          <Search className="h-3.5 w-3.5 shrink-0 text-[#8D899E]" aria-hidden="true" />
          <input
            ref={searchInputRef}
            id={searchInputId}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-activedescendant={activeDescendantId}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder={searchPlaceholder}
            data-cursor="native-form"
            className="w-full min-w-0 bg-transparent text-xs text-white placeholder:text-[#777484] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              data-cursor="cta"
              aria-label="Clear filter"
              onClick={() => {
                setQuery('');
                searchInputRef.current?.focus();
              }}
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#9A96AA] hover:bg-white/20 hover:text-white"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div
        id={listboxId}
        role="listbox"
        aria-label={ariaLabel ?? mobileSheetTitle}
        className="prowlx-scrollbar flex-1 overflow-y-auto overscroll-contain p-1.5"
      >
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <LoadingIndicator label="Loading catalogue…" />
          </div>
        ) : filteredOptions.length === 0 ? (
          <EmptyState compact title={emptyText} description="Try another keyword or clear your filter." />
        ) : (
          <div className="space-y-1">
            {filteredOptions.map((opt, idx) => {
              const selected = opt.value === value;
              const highlighted = idx === highlightedIndex;
              return (
                <div
                  key={opt.value}
                  ref={(el) => {
                    optionRefs.current[idx] = el;
                  }}
                  id={`${listboxId}-opt-${idx}`}
                  role="option"
                  aria-selected={selected}
                  aria-disabled={opt.disabled || undefined}
                  data-highlighted={highlighted ? 'true' : undefined}
                  data-cursor={opt.disabled ? 'disabled' : 'cta'}
                  onPointerEnter={() => {
                    if (!opt.disabled) setHighlightedIndex(idx);
                  }}
                  onClick={() => !opt.disabled && commitFilteredIndex(idx)}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition-all select-none',
                    opt.disabled
                      ? 'opacity-40 cursor-not-allowed text-[#777484]'
                      : 'cursor-pointer',
                    selected && !opt.disabled
                      ? 'bg-[#7C3AED]/20 text-white ring-1 ring-[#A855F7]/45'
                      : highlighted && !opt.disabled
                        ? 'bg-white/[0.08] text-white ring-1 ring-white/20'
                        : !opt.disabled
                          ? 'text-[#D6D3E3] hover:bg-white/[0.06] hover:text-white'
                          : ''
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {opt.thumbnailSrc ? (
                      <img
                        src={opt.thumbnailSrc}
                        alt=""
                        aria-hidden="true"
                        className="h-8 w-8 shrink-0 rounded-lg object-cover ring-1 ring-white/15"
                      />
                    ) : opt.icon ? (
                      <span className="shrink-0">{opt.icon}</span>
                    ) : null}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-medium">{opt.label}</span>
                        {opt.badge && (
                          <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-[#C084FC]">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      {opt.description && (
                        <p className="mt-0.5 truncate text-[11px] text-[#8D899E]">
                          {opt.description}
                        </p>
                      )}
                    </div>
                  </div>
                  {selected && (
                    <Check className="h-4 w-4 shrink-0 text-[#C084FC]" aria-hidden="true" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className={cn('relative', className)}>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        disabled={disabled}
        data-cursor={disabled ? 'disabled' : 'cta'}
        onClick={() => (open ? closePanel(false) : openPanel())}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
            e.preventDefault();
            openPanel();
          }
        }}
        className={cn(
          'flex min-h-[46px] w-full items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left text-sm focus:outline-none',
          CONTROL_SURFACE_CLASS,
          getControlRingClass(open ? 'default' : state, disabled),
          open && 'ring-1 ring-[#A855F7]',
          triggerClassName
        )}
      >
        <span className="flex min-w-0 items-center gap-3">
          {selectedOption?.thumbnailSrc ? (
            <img
              src={selectedOption.thumbnailSrc}
              alt=""
              aria-hidden="true"
              className="h-6 w-6 shrink-0 rounded-md object-cover ring-1 ring-white/15"
            />
          ) : selectedOption?.icon ? (
            <span className="shrink-0">{selectedOption.icon}</span>
          ) : leadingIcon ? (
            <span className="shrink-0 text-[#8D899E]" aria-hidden="true">
              {leadingIcon}
            </span>
          ) : null}

          <span className="flex min-w-0 items-center gap-2">
            {selectedOption ? (
              <>
                <span className="truncate font-medium text-white">
                  {selectedOption.label}
                </span>
                {selectedOption.badge && (
                  <span className="rounded-md bg-white/[0.08] px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-[#C084FC] shrink-0">
                    {selectedOption.badge}
                  </span>
                )}
              </>
            ) : (
              <span className="truncate text-[#777484]">{placeholder}</span>
            )}
          </span>
        </span>

        {loading ? (
          <Loader2
            className="h-4 w-4 shrink-0 animate-spin text-[#C084FC]"
            aria-hidden="true"
          />
        ) : (
          <ChevronDown
            className={cn(
              'h-4 w-4 shrink-0 transition-transform duration-200',
              open ? 'rotate-180 text-[#C084FC]' : 'text-[#8D899E]'
            )}
            aria-hidden="true"
          />
        )}
      </button>

      {useSheet ? (
        <BottomSheet
          open={open}
          onClose={() => closePanel(true)}
          title={mobileSheetTitle}
        >
          <div className="flex max-h-[64dvh] flex-col overflow-hidden rounded-2xl bg-[#05040A]/70 ring-1 ring-white/10">
            {renderComboboxBody()}
          </div>
        </BottomSheet>
      ) : (
        typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={panelRef}
                data-prowlx-floating="true"
                initial={
                  reducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0.85, y: coords.placement === 'bottom' ? -5 : 5, scale: 0.985 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: coords.placement === 'bottom' ? -4 : 4, scale: 0.98 }
                }
                transition={{
                  duration: reducedMotion ? 0 : 0.14,
                  ease: MOTION_TOKENS.ease.predator,
                }}
                style={{
                  position: 'fixed',
                  top: coords.top,
                  left: coords.left,
                  width: coords.width,
                  maxHeight: coords.maxHeight,
                  transformOrigin: coords.transformOrigin,
                }}
                className={cn(
                  FLOATING_PANEL_CLASS,
                  'z-[70] flex flex-col overflow-hidden'
                )}
              >
                {renderComboboxBody()}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      )}
    </div>
  );
}
