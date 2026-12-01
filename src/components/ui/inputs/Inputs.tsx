import React, { useCallback, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  GripHorizontal,
  Loader2,
  X,
} from 'lucide-react';
import {
  cn,
  CONTROL_SURFACE_CLASS,
  FieldVisualState,
  getControlRingClass,
} from '@/src/components/ui/tokens';

/* ------------------------------ FIELD WRAPPER ------------------------------ */

interface FieldProps {
  label: React.ReactNode;
  htmlFor?: string;
  optionalTag?: string;
  helperText?: React.ReactNode;
  error?: string | null;
  errorId?: string;
  valid?: boolean;
  validLabel?: string;
  statusSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const Field: React.FC<FieldProps> = ({
  label,
  htmlFor,
  optionalTag,
  helperText,
  error,
  errorId,
  valid,
  validLabel = 'Ready',
  statusSlot,
  children,
  className,
}) => {
  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={htmlFor}
          className="inline-flex items-center gap-1.5 text-xs text-[#8D899E]"
        >
          <span>{label}</span>
          {optionalTag && (
            <span className="text-[11px] text-[#777484]">({optionalTag})</span>
          )}
        </label>

        {statusSlot ? (
          statusSlot
        ) : error ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F59E0B]">
            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Check input</span>
          </span>
        ) : valid ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#34D399]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{validLabel}</span>
          </span>
        ) : null}
      </div>

      {children}

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-2 text-xs text-[#D4AF37]"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p className="text-[11px] leading-relaxed text-[#777484]">{helperText}</p>
      ) : null}
    </div>
  );
};

/* ------------------------------ TEXT INPUT ------------------------------ */

export interface TextInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  leadingIcon?: React.ReactNode;
  trailingSlot?: React.ReactNode;
  clearable?: boolean;
  onClear?: () => void;
  state?: FieldVisualState;
  rounded?: 'xl' | 'full';
}

export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(
  (
    {
      leadingIcon,
      trailingSlot,
      clearable = false,
      onClear,
      state = 'default',
      rounded = 'xl',
      disabled,
      readOnly,
      className,
      value,
      onChange,
      type = 'text',
      ...rest
    },
    ref
  ) => {
    const hasValue =
      typeof value === 'string'
        ? value.length > 0
        : typeof value === 'number'
          ? true
          : false;

    return (
      <div
        className={cn(
          'relative flex min-h-[46px] w-full items-center gap-2.5 px-3.5',
          rounded === 'full' ? 'rounded-full px-4' : 'rounded-xl',
          CONTROL_SURFACE_CLASS,
          getControlRingClass(state, disabled),
          readOnly && 'bg-[#08070F]/80',
          className
        )}
      >
        {leadingIcon && (
          <span className="shrink-0 text-[#777484]" aria-hidden="true">
            {leadingIcon}
          </span>
        )}
        <input
          ref={ref}
          type={type}
          value={value}
          onChange={onChange}
          disabled={disabled}
          readOnly={readOnly}
          data-cursor={disabled ? 'disabled' : 'native-form'}
          className="w-full min-w-0 bg-transparent py-2.5 text-sm text-[#E8E8F0] placeholder:text-[#777484]/75 focus:outline-none disabled:cursor-not-allowed"
          {...rest}
        />
        {clearable && hasValue && !disabled && !readOnly && (
          <button
            type="button"
            data-cursor="cta"
            onClick={() => {
              onClear?.();
            }}
            aria-label="Clear text"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/5 text-[#9A96AA] transition-colors hover:bg-white/15 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
        {trailingSlot && <span className="shrink-0">{trailingSlot}</span>}
      </div>
    );
  }
);
TextInput.displayName = 'TextInput';

/* ------------------------------ CURRENCY / AMOUNT INPUT ------------------------------ */

export interface CurrencyAmountInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  assetCode: string;
  assetAccentClass?: string;
  footerText?: React.ReactNode;
  state?: FieldVisualState;
  statusLabel?: string;
  loading?: boolean;
  onValueChange?: (value: string) => void;
}

export const CurrencyAmountInput = React.forwardRef<
  HTMLInputElement,
  CurrencyAmountInputProps
>(
  (
    {
      id,
      label,
      assetCode,
      assetAccentClass = 'text-[#C084FC]',
      footerText,
      state = 'default',
      statusLabel,
      loading = false,
      disabled = false,
      value,
      onChange,
      onValueChange,
      className,
      ...rest
    },
    ref
  ) => {
    const autoId = useId();
    const inputId = id ?? autoId;

    return (
      <div
        data-cursor={disabled ? 'disabled' : 'native-form'}
        className={cn(
          'rounded-2xl bg-[#05040A]/92 p-4 transition-all duration-150',
          getControlRingClass(state, disabled),
          disabled && 'opacity-90',
          className
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={inputId} className="block text-xs text-[#8D899E]">
            {label}
          </label>
          {loading ? (
            <Loader2
              className="h-3.5 w-3.5 animate-spin text-[#D4AF37]"
              aria-label="Loading reference rate"
            />
          ) : state === 'error' && statusLabel ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F59E0B]">
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{statusLabel}</span>
            </span>
          ) : state === 'success' && statusLabel ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#34D399]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{statusLabel}</span>
            </span>
          ) : null}
        </div>

        <div className="mt-2 flex items-baseline justify-between gap-2">
          <input
            ref={ref}
            id={inputId}
            type="text"
            inputMode="decimal"
            disabled={disabled}
            value={value}
            onChange={(e) => {
              onChange?.(e);
              onValueChange?.(e.target.value);
            }}
            data-cursor={disabled ? 'disabled' : 'native-form'}
            className="w-full min-w-0 bg-transparent font-mono-tabular text-2xl font-semibold text-white placeholder:text-sm placeholder:text-white/30 focus:outline-none disabled:cursor-not-allowed disabled:opacity-75"
            {...rest}
          />
          <span
            className={cn(
              'font-heading text-xs font-semibold shrink-0',
              assetAccentClass
            )}
          >
            {assetCode}
          </span>
        </div>

        {footerText && (
          <p className="mt-2 font-mono-tabular text-[11px] text-[#777484]">
            {footerText}
          </p>
        )}
      </div>
    );
  }
);
CurrencyAmountInput.displayName = 'CurrencyAmountInput';

/* ------------------------------ BESPOKE AUTO-EXPANDING TEXTAREA ------------------------------ */

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  minHeightPx?: number;
  maxHeightPx?: number;
  autoResize?: boolean;
  customResizable?: boolean;
  showCount?: boolean;
  state?: FieldVisualState;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      minHeightPx = 124,
      maxHeightPx = 280,
      autoResize = true,
      customResizable = false,
      showCount = false,
      state = 'default',
      disabled,
      readOnly,
      maxLength,
      value,
      onChange,
      className,
      rows = 4,
      ...rest
    },
    forwardedRef
  ) => {
    const innerRef = useRef<HTMLTextAreaElement | null>(null);
    const [manualHeight, setManualHeight] = useState<number | null>(null);
    const [isScrollable, setIsScrollable] = useState(false);

    const assignRef = useCallback(
      (node: HTMLTextAreaElement | null) => {
        innerRef.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef]
    );

    useLayoutEffect(() => {
      const el = innerRef.current;
      if (!el || !autoResize || manualHeight !== null) return;
      el.style.height = 'auto';
      const contentHeight = el.scrollHeight;
      const clamped = Math.max(minHeightPx, Math.min(maxHeightPx, contentHeight));
      el.style.height = `${clamped}px`;
      setIsScrollable(contentHeight > maxHeightPx);
    }, [value, autoResize, minHeightPx, maxHeightPx, manualHeight]);

    const handleDragStart = (e: React.PointerEvent<HTMLButtonElement>) => {
      if (disabled) return;
      e.preventDefault();
      const startY = e.clientY;
      const startH =
        innerRef.current?.getBoundingClientRect().height ?? minHeightPx;

      const onMove = (ev: PointerEvent) => {
        const next = Math.max(
          minHeightPx,
          Math.min(440, Math.round(startH + (ev.clientY - startY)))
        );
        setManualHeight(next);
        if (innerRef.current) {
          innerRef.current.style.height = `${next}px`;
          setIsScrollable(innerRef.current.scrollHeight > next);
        }
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    };

    const currentLength = typeof value === 'string' ? value.length : 0;

    return (
      <div
        className={cn(
          'overflow-hidden rounded-xl',
          CONTROL_SURFACE_CLASS,
          getControlRingClass(state, disabled),
          readOnly && 'bg-[#08070F]/80',
          className
        )}
      >
        <textarea
          ref={assignRef}
          rows={rows}
          maxLength={maxLength}
          disabled={disabled}
          readOnly={readOnly}
          value={value}
          onChange={onChange}
          data-cursor={disabled ? 'disabled' : 'native-form'}
          style={{
            minHeight: `${minHeightPx}px`,
            maxHeight: manualHeight ? `${manualHeight}px` : `${maxHeightPx}px`,
            height: manualHeight ? `${manualHeight}px` : undefined,
          }}
          className={cn(
            'prowlx-scrollbar block w-full resize-none bg-transparent px-4 py-3 text-sm leading-relaxed text-[#E8E8F0] placeholder:text-[#777484]/75 focus:outline-none disabled:cursor-not-allowed',
            isScrollable || manualHeight !== null ? 'overflow-y-auto' : 'overflow-y-hidden'
          )}
          {...rest}
        />

        {(showCount || customResizable) && (
          <div className="flex items-center justify-between border-t border-white/5 px-3.5 py-1.5 text-[11px] text-[#777484]">
            {showCount && maxLength ? (
              <span className="font-mono-tabular">
                {currentLength} / {maxLength}
              </span>
            ) : (
              <span />
            )}

            {customResizable && !disabled && (
              <button
                type="button"
                data-cursor="cta"
                aria-label="Drag or click to adjust field height"
                onPointerDown={handleDragStart}
                onClick={() => {
                  const current =
                    innerRef.current?.getBoundingClientRect().height ?? minHeightPx;
                  const next = current >= 240 ? minHeightPx : current + 48;
                  setManualHeight(next);
                  if (innerRef.current) {
                    innerRef.current.style.height = `${next}px`;
                    setIsScrollable(innerRef.current.scrollHeight > next);
                  }
                }}
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] text-[#8D899E] transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <GripHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Resize</span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';
