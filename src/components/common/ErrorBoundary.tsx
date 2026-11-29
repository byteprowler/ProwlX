import React, { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ProwlX scene/component boundary caught error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="border border-white/10 bg-[#0B0A10] p-6 text-sm text-[#E8E8F0]">
            <p className="font-heading font-semibold">Module display unavailable</p>
            <p className="mt-1 text-[#777484]">
              Core exchange and marketplace controls remain active.
            </p>
          </div>
        )
      );
    }

    return this.props.children;
  }
}
