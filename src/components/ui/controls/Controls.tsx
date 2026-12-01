import React, { useId } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { MOTION_TOKENS } from '@/src/animation/motionTokens';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { cn } from '@/src/components/ui/tokens';

export type ButtonVariant = 'primary' | 'secondary' | 'violet' | 'ghost' | 'icon' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  cursorMode?: 'cta' | 'navigation' | 'external' | 'disabled';
  cursorLabel?: string;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled = false,
      leftIcon,
      rightIcon,
      children,
      className,
      cursorMode,
      cursorLabel,
      type = 'button',
      ...rest
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    const variantClass =
      variant === 'primary'
        ? 'bg-[#E8E8F0] text-[#05040A] font-semibold hover:bg-white shadow-sm'
        : variant === 'violet'
          ? 'bg-[#7C3AED] text-white font-semibold hover:bg-[#6D28D9] shadow-lg shadow-[#7C3AED]/20'
          : variant === 'secondary'
            ? 'bg-white/10 text-[#E8E8F0] font-medium hover:bg-white/18 ring-1 ring-white/10'
            : variant === 'destructive'
              ? 'bg-[#D4AF37]/15 text-[#F3E5AB] font-semibold ring-1 ring-[#D4AF37]/40 hover:bg-[#D4AF37]/25'
              : variant === 'icon'
                ? 'bg-white/10 text-[#E8E8F0] hover:bg-white/20 ring-1 ring-white/10 justify-center'
                : 'bg-transparent text-[#B6B2C7] hover:bg-white/[0.06] hover:text-white';

    const sizeClass =
      variant === 'icon'
        ? size === 'sm'
          ? 'h-8 w-8 p-0'
          : size === 'lg'
            ? 'h-11 w-11 p-0'
            : 'h-9 w-9 p-0'
        : size === 'sm'
          ? 'min-h-[36px] px-4 py-1.5 text-xs'
          : size === 'lg'
            ? 'min-h-[48px] px-7 py-3 text-sm'
            : 'min-h-[42px] px-5 py-2.5 text-xs';

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        data-cursor={isDisabled ? 'disabled' : cursorMode ?? 'cta'}
        data-cursor-label={isDisabled ? 'Unavailable' : cursorLabel}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-full transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]',
          variantClass,
          sizeClass,
          isDisabled && 'opacity-50 cursor-not-allowed pointer-events-auto',
          className
        )}
        {...rest}
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          leftIcon
        )}
        {children}
        {!loading && rightIcon}
      </button>
    );
  }
);
Button.displayName = 'Button';

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: string;
  badge?: string;
  disabled?: boolean;
}

interface SegmentedControlProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: Array<SegmentedOption<T>>;
  ariaLabel: string;
  tone?: 'moonlight' | 'violet' | 'gold';
  layoutId?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function SegmentedControl<T extends string = string>({
  value,
  onChange,
  options,
  ariaLabel,
  tone = 'moonlight',
  layoutId,
  size = 'md',
  className,
}: SegmentedControlProps<T>) {
  const autoId = useId();
  const indicatorId = layoutId ?? `prowlx-seg-${autoId}`;
  const reducedMotion = useReducedMotion();

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    const enabledIndices = options
      .map((opt, i) => (!opt.disabled ? i : -1))
      .filter((i) => i !== -1);
    if (enabledIndices.length === 0) return;

    const currentPos = enabledIndices.indexOf(idx);
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIdx = enabledIndices[(currentPos + 1) % enabledIndices.length];
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIdx =
        enabledIndices[(currentPos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (e.key === 'Home') {
      e.preventDefault();
      nextIdx = enabledIndices[0];
    } else if (e.key === 'End') {
      e.preventDefault();
      nextIdx = enabledIndices[enabledIndices.length - 1];
    }

    if (nextIdx !== null) {
      onChange(options[nextIdx].value);
      const container = (e.currentTarget as HTMLElement).parentElement;
      const buttons = container?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      buttons?.[nextIdx]?.focus();
    }
  };

  const pillColor =
    tone === 'violet'
      ? 'bg-[#7C3AED]'
      : tone === 'gold'
        ? 'bg-[#D4AF37]'
        : 'bg-[#E8E8F0]';
  const activeText = tone === 'violet' ? 'text-white' : 'text-[#05040A]';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex max-w-full items-center overflow-x-auto no-scrollbar rounded-full bg-[#05040A]/92 p-1 ring-1 ring-white/10',
        className
      )}
    >
      {options.map((opt, idx) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            tabIndex={active ? 0 : -1}
            disabled={opt.disabled}
            aria-selected={active}
            data-cursor={opt.disabled ? 'disabled' : 'cta'}
            onClick={() => !opt.disabled && onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              'relative inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]',
              size === 'sm' ? 'min-h-[34px] px-3.5 py-1 text-xs' : 'min-h-[38px] px-4 py-1.5 text-xs',
              active ? activeText : 'text-[#9A96AA] hover:text-white',
              opt.disabled && 'opacity-40 cursor-not-allowed'
            )}
          >
            {active && (
              <motion.span
                layoutId={indicatorId}
                transition={{
                  duration: reducedMotion ? 0 : MOTION_TOKENS.duration.micro,
                  ease: MOTION_TOKENS.ease.predator,
                }}
                className={cn('absolute inset-0 rounded-full', pillColor)}
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
            {opt.badge && (
              <span
                className={cn(
                  'relative z-10 font-mono-tabular text-[10px]',
                  active ? 'opacity-80' : 'text-[#777484]'
                )}
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const Tabs = SegmentedControl;

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: React.ReactNode;
  description?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
  className,
}) => {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <label
      htmlFor={inputId}
      data-cursor={disabled ? 'disabled' : 'cta'}
      className={cn(
        'group flex items-start gap-3 select-none',
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
        className
      )}
    >
      <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
        <input
          id={inputId}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={cn(
            'flex h-5 w-5 items-center justify-center rounded-md border transition-all duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-[#A855F7] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[#05040A]',
            checked
              ? 'border-[#A855F7] bg-[#7C3AED] text-white shadow-[0_0_12px_rgba(124,58,237,0.4)]'
              : 'border-white/20 bg-[#05040A]/90 group-hover:border-white/40'
          )}
        >
          {checked && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
        </span>
      </span>
      <span className="text-xs leading-relaxed">
        <span className="block font-medium text-[#E8E8F0]">{label}</span>
        {description && <span className="mt-0.5 block text-[11px] text-[#8D899E]">{description}</span>}
      </span>
    </label>
  );
};

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

export const Switch: React.FC<SwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
  className,
}) => {
  const autoId = useId();
  const switchId = id ?? autoId;

  return (
    <div className={cn('flex items-center justify-between gap-4', className)}>
      <div className="min-w-0">
        <label htmlFor={switchId} className="block text-xs font-medium text-[#E8E8F0]">
          {label}
        </label>
        {description && <p className="mt-0.5 text-[11px] text-[#8D899E]">{description}</p>}
      </div>
      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        data-cursor={disabled ? 'disabled' : 'cta'}
        onClick={() => !disabled && onChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]',
          checked ? 'bg-[#7C3AED]' : 'bg-white/15',
          disabled && 'opacity-45 cursor-not-allowed'
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'inline-block h-5 w-5 rounded-full bg-[#E8E8F0] shadow transition-transform duration-200',
            checked ? 'translate-x-5' : 'translate-x-0'
          )}
        />
      </button>
    </div>
  );
};

export interface RadioOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

interface RadioGroupProps<T extends string = string> {
  name: string;
  value: T;
  onChange: (value: T) => void;
  options: Array<RadioOption<T>>;
  ariaLabel: string;
  className?: string;
}

export function RadioGroup<T extends string = string>({
  name,
  value,
  onChange,
  options,
  ariaLabel,
  className,
}: RadioGroupProps<T>) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cn('space-y-2.5', className)}>
      {options.map((opt) => {
        const selected = value === opt.value;
        return (
          <label
            key={opt.value}
            data-cursor={opt.disabled ? 'disabled' : 'cta'}
            className={cn(
              'flex items-start gap-3 rounded-xl bg-[#05040A]/85 px-3.5 py-2.5 ring-1 transition-all',
              selected ? 'ring-[#A855F7]/70 bg-[#7C3AED]/10' : 'ring-white/8 hover:ring-white/20',
              opt.disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'
            )}
          >
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={selected}
              disabled={opt.disabled}
              onChange={() => onChange(opt.value)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className={cn(
                'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#A855F7]',
                selected ? 'border-[#C084FC]' : 'border-white/30'
              )}
            >
              {selected && <span className="h-2 w-2 rounded-full bg-[#C084FC]" />}
            </span>
            <span className="min-w-0 text-xs">
              <span className="block font-semibold text-[#E8E8F0]">{opt.label}</span>
              {opt.description && (
                <span className="mt-0.5 block text-[11px] text-[#8D899E]">{opt.description}</span>
              )}
            </span>
          </label>
        );
      })}
    </div>
  );
}

interface SliderProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label: string;
  formatValue?: (val: number) => string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

export const Slider: React.FC<SliderProps> = ({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  formatValue = (v) => String(v),
  disabled = false,
  id,
  className,
}) => {
  const autoId = useId();
  const sliderId = id ?? autoId;
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between text-xs">
        <label htmlFor={sliderId} className="text-[#8D899E]">
          {label}
        </label>
        <span className="font-mono-tabular font-semibold text-[#E8E8F0]">
          {formatValue(value)}
        </span>
      </div>
      <div className="relative flex h-6 items-center">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#D4AF37]"
            style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 rounded-full border-2 border-[#E8E8F0] bg-[#7C3AED] shadow-[0_0_12px_rgba(124,58,237,0.55)]"
          style={{ left: `${Math.max(0, Math.min(100, pct))}%` }}
        />
        <input
          id={sliderId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          data-cursor={disabled ? 'disabled' : 'cta'}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>
    </div>
  );
};
