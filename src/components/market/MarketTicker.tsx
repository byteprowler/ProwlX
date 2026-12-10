import React, { useState } from 'react';
import { RefreshCw, AlertTriangle, Pause, Play } from 'lucide-react';
import { BUSINESS_CONFIG } from '@/src/config/business';
import {
  formatCurrencyValue,
  formatTimestamp,
} from '@/src/services/marketData';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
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
  const reducedMotion = useReducedMotion();
  const [marqueePaused, setMarqueePaused] = useState(false);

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

  const renderAssetButton = (asset: (typeof assets)[number], keySuffix = '') => {
    const entry = market.prices[asset.symbol];
    const change = entry?.change24h;
    const isPositive = typeof change === 'number' && change >= 0;

    return (
      <button
        key={`${asset.symbol}${keySuffix}`}
        type="button"
        data-cursor="token-inspect"
        data-cursor-label={`View ${asset.symbol}`}
        onClick={() => onSelectAsset?.(asset.symbol)}
        className="group inline-flex min-h-[32px] items-baseline gap-2 text-xs transition-colors whitespace-nowrap shrink-0"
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
  };

  const animateMobile = !reducedMotion && !marqueePaused;

  return (
    <div
      aria-label="Public cryptocurrency spot market ticker"
      className="pointer-events-auto w-full max-w-full overflow-hidden rounded-2xl bg-[#09080E]/88 px-4 py-3 sm:px-5 sm:py-3.5"
    >
      {/* Desktop Single-Row Spot Ticker (Preserved Approved Composition) */}
      <div className="hidden lg:flex lg:items-center lg:justify-between lg:gap-6">
        <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-[#9A96AA] shrink-0">
          <span className="font-medium text-[#E8E8F0]">
            {market.status === 'loading' ? 'Connecting…' : market.spotSourceLabel}
          </span>
          {market.isStale && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#F59E0B]">Stale</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>Not ProwlX Rate</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular text-[#C084FC]">
            <FinancialNumber
              value={
                market.status === 'loading'
                  ? 'Updating…'
                  : formatTimestamp(market.fetchedAt)
              }
            />
          </span>
        </div>

        <div className="flex flex-1 flex-wrap items-center justify-end gap-x-6 gap-y-2">
          {assets.map((asset) => renderAssetButton(asset))}
        </div>
      </div>

      {/* Compact Mobile & Tablet Spot Ticker: zero overflow, controllable marquee */}
      <div className="flex flex-col gap-2 lg:hidden">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#9A96AA]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
            <span className="font-medium text-[#E8E8F0] truncate">
              {market.status === 'loading' ? 'Connecting…' : market.spotSourceLabel}
            </span>
            {market.isStale && (
              <span className="font-medium text-[#F59E0B]">· Stale</span>
            )}
            <span>· Not ProwlX Rate</span>
            <span className="font-mono-tabular text-[#C084FC]">
              ·{' '}
              {market.status === 'loading'
                ? 'Updating…'
                : formatTimestamp(market.fetchedAt)}
            </span>
          </div>

          {!reducedMotion && (
            <button
              type="button"
              onClick={() => setMarqueePaused((p) => !p)}
              aria-label={
                marqueePaused
                  ? 'Resume spot market ticker stream'
                  : 'Pause spot market ticker stream'
              }
              aria-pressed={marqueePaused}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-[#E8E8F0] transition-colors hover:bg-white/20 shrink-0"
            >
              {marqueePaused ? (
                <Play className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Pause className="h-3 w-3" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        <div
          className={`w-full max-w-full ${
            animateMobile
              ? 'overflow-hidden'
              : 'overflow-x-auto no-scrollbar touch-pan-x'
          }`}
        >
          <div
            className={`flex w-max items-center gap-5 ${
              animateMobile ? 'animate-prowl-ticker' : ''
            }`}
          >
            {assets.map((asset) => renderAssetButton(asset, '-a'))}
            {animateMobile &&
              assets.map((asset) => renderAssetButton(asset, '-b'))}
          </div>
        </div>
      </div>
    </div>
  );
};
