import React from 'react';
import { AlertCircle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { cn } from '@/src/components/ui/tokens';

interface LoadingIndicatorProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  label,
  size = 'md',
  className,
}) => {
  const iconSize =
    size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-6 w-6' : 'h-4 w-4';
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn('inline-flex items-center gap-2 text-xs text-[#B6B2C7]', className)}
    >
      <Loader2 className={cn(iconSize, 'animate-spin text-[#C084FC]')} aria-hidden="true" />
      {label && <span>{label}</span>}
    </span>
  );
};

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className }) => (
  <div
    aria-hidden="true"
    className={cn(
      'animate-pulse rounded-xl bg-gradient-to-r from-white/[0.04] via-white/[0.08] to-white/[0.04]',
      className
    )}
  />
);

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  compact?: boolean;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
  compact = false,
  className,
}) => (
  <div
    className={cn(
      'flex flex-col items-center justify-center text-center',
      compact ? 'px-4 py-6' : 'rounded-2xl bg-[#05040A]/70 px-6 py-10 ring-1 ring-white/5',
      className
    )}
  >
    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.05] text-[#8D899E] ring-1 ring-white/10">
      {icon ?? <Inbox className="h-4 w-4" aria-hidden="true" />}
    </div>
    <p className="mt-3 font-heading text-sm font-semibold text-[#E8E8F0]">{title}</p>
    {description && (
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#8D899E]">
        {description}
      </p>
    )}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

interface ErrorStateProps {
  message: string;
  id?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  message,
  id,
  onRetry,
  retryLabel = 'Retry',
  className,
}) => (
  <div
    id={id}
    role="alert"
    className={cn(
      'flex items-start justify-between gap-3 rounded-xl bg-[#D4AF37]/12 px-4 py-3 text-xs text-[#F3E5AB] ring-1 ring-[#D4AF37]/35',
      className
    )}
  >
    <div className="flex items-start gap-2.5">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
      <span className="leading-relaxed">{message}</span>
    </div>
    {onRetry && (
      <button
        type="button"
        data-cursor="cta"
        onClick={onRetry}
        className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37]/20 px-2.5 py-1 text-[11px] font-semibold text-[#F3E5AB] transition-colors hover:bg-[#D4AF37]/30 shrink-0"
      >
        <RefreshCw className="h-3 w-3" aria-hidden="true" />
        <span>{retryLabel}</span>
      </button>
    )}
  </div>
);
