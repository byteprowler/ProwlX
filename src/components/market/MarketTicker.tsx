import React, { useCallback, useEffect, useRef } from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';
import { BUSINESS_CONFIG } from '@/src/config/business';
import {
  formatCurrencyValue,
  formatTimestamp,
} from '@/src/services/marketData';
import { CryptoSymbol, MarketFeedState } from '@/src/types';
import { FinancialNumber } from '@/src/components/typography';

interface MarketTickerProps {
  market: MarketFeedState;
  onRefresh: () => void;
  onSelectAsset?: (asset: CryptoSymbol) => void;
}

export const MarketTicker: React.FC<MarketTickerProps> = ({
  market,
  onRefresh,
  onSelectAsset,
}) => {
  const assets = BUSINESS_CONFIG.cryptoAssets;
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });
  const suppressClickRef = useRef(false);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const state = dragStateRef.current;
      const track = trackRef.current;
      if (!state.active || !track) return;

      const dx = e.clientX - state.startX;
      if (!state.moved && Math.abs(dx) >= 6) {
        state.moved = true;
      }

      if (state.moved) {
        track.scrollLeft = state.startScrollLeft - dx;
      }
    };

    const handlePointerEnd = () => {
      const state = dragStateRef.current;
      if (!state.active) return;

      if (state.moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }

      state.active = false;
      state.moved = false;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerEnd);
      window.removeEventListener('pointercancel', handlePointerEnd);
    };
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const handleWheel = (e: WheelEvent) => {
      if (track.scrollWidth <= track.clientWidth + 1) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || e.deltaY === 0) return;

      const maxScrollLeft = track.scrollWidth - track.clientWidth;
      const canScrollRight = e.deltaY > 0 && track.scrollLeft < maxScrollLeft - 1;
      const canScrollLeft = e.deltaY < 0 && track.scrollLeft > 1;

      if (canScrollRight || canScrollLeft) {
        e.preventDefault();
        track.scrollLeft += e.deltaY;
      }
    };

    track.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      track.removeEventListener('wheel', handleWheel);
    };
  }, [market.status]);

  const handleTrackPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      const track = trackRef.current;
      if (!track || track.scrollWidth <= track.clientWidth + 1) return;

      suppressClickRef.current = false;
      dragStateRef.current = {
        active: true,
        startX: e.clientX,
        startScrollLeft: track.scrollLeft,
        moved: false,
      };
    },
    [],
  );

  const handleTrackClickCapture = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!suppressClickRef.current) return;
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
    },
    [],
  );

  if (market.status === 'unavailable') {
    return (
      <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#09080E]/88 px-4 py-3 text-xs text-[#E8E8F0] sm:px-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <AlertTriangle
            className="h-4 w-4 text-[#D4AF37] shrink-0"
            aria-hidden="true"
          />
          <span className="leading-snug">
            Live market prices are temporarily unavailable — open Buy &amp; Sell
            Crypto to request a confirmed quote on WhatsApp.
          </span>
        </div>
        <button
          type="button"
          data-cursor="cta"
          data-cursor-label="Retry"
          onClick={onRefresh}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
        >
          <RefreshCw className="h-3 w-3" aria-hidden="true" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Public cryptocurrency spot market ticker"
      className="pointer-events-auto w-full max-w-full rounded-2xl bg-[#09080E]/88 px-4 py-3 sm:px-5 sm:py-3.5"
    >
      <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between xl:gap-5">
        {/* Source Attribution & Last Update */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#9A96AA] xl:flex-nowrap xl:shrink-0">
          <span className="font-medium text-[#E8E8F0] whitespace-nowrap">
            {market.status === 'loading' ? 'Connecting…' : market.spotSourceLabel}
          </span>
          {market.isStale && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#F59E0B] whitespace-nowrap">
                Stale
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap">Not ProwlX Rate</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular text-[#C084FC] whitespace-nowrap">
            <FinancialNumber
              value={
                market.status === 'loading'
                  ? 'Updating…'
                  : formatTimestamp(market.fetchedAt)
              }
            />
          </span>
        </div>

        {/* Single Horizontal Asset Track */}
        <div
          ref={trackRef}
          onPointerDown={handleTrackPointerDown}
          onClickCapture={handleTrackClickCapture}
          aria-label="Tracked cryptocurrency spot prices"
          className="w-full max-w-full min-w-0 overflow-x-auto overscroll-x-contain touch-pan-x select-none no-scrollbar -mx-1 px-1 -my-1 py-1 xl:flex-1"
        >
          <div className="flex w-max min-w-full flex-nowrap items-center justify-between gap-4 sm:gap-5 lg:gap-2.5 min-[1100px]:gap-3.5 xl:justify-end xl:gap-3.5 min-[1380px]:gap-4.5">
            {assets.map((asset) => {
              const entry = market.prices[asset.symbol];
              const change = entry?.change24h;
              const isPositive = typeof change === 'number' && change >= 0;

              return (
                <button
                  key={asset.symbol}
                  type="button"
                  data-cursor="token-inspect"
                  data-cursor-label={`View ${asset.symbol}`}
                  onClick={() => onSelectAsset?.(asset.symbol)}
                  className="group inline-flex min-h-[32px] items-baseline gap-1.5 text-[11px] sm:text-xs lg:text-[11px] min-[1120px]:text-xs xl:text-[11px] min-[1380px]:text-xs transition-colors whitespace-nowrap shrink-0"
                >
                  <span className="font-heading font-semibold text-white group-hover:text-[#C084FC]">
                    {asset.symbol}
                  </span>
                  <span className="font-mono-tabular text-[#E8E8F0]">
                    <FinancialNumber
                      value={
                        market.status === 'loading'
                          ? '—'
                          : formatCurrencyValue(entry?.priceUsd ?? null, 'USD')
                      }
                    />
                  </span>
                  {typeof change === 'number' && (
                    <span
                      className={`font-mono-tabular text-[11px] ${
                        isPositive ? 'text-[#34D399]' : 'text-[#F59E0B]'
                      }`}
                    >
                      <FinancialNumber
                        direction={isPositive ? 'up' : 'down'}
                        value={`${isPositive ? '▲' : '▼'} ${Math.abs(change).toFixed(2)}%`}
                      />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

