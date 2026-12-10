import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { BUSINESS_CONFIG } from '@/src/config/business';
import { SHOW_DEVELOPMENT_INSPECTION_CONTROLS } from '@/src/config/devFlags';
import {
  formatCompactCurrencyUsd,
  formatCurrencyValue,
  formatTimestamp,
} from '@/src/services/marketData';
import { CryptoAssetConfig, MarketPriceEntry, MarketFeedStatus } from '@/src/types';
import { Button, Tooltip } from '@/src/components/ui';
import { AssetNameTransition, FinancialNumber } from '@/src/components/typography';

interface MarketObservatorySpotlightProps {
  asset: CryptoAssetConfig;
  entry: MarketPriceEntry | undefined;
  feedStatus: MarketFeedStatus;
  spotSourceLabel: string;
  isStale: boolean;
  onResetOrientation: () => void;
}

export const MarketObservatorySpotlight: React.FC<MarketObservatorySpotlightProps> = ({
  asset,
  entry,
  feedStatus,
  spotSourceLabel,
  isStale,
  onResetOrientation,
}) => {
  const isLoading = feedStatus === 'loading' && entry?.priceUsd == null;
  const change = entry?.change24h ?? null;
  const hasChange = typeof change === 'number' && Number.isFinite(change);
  const isNeutral = hasChange && Math.abs(change) < 0.05;
  const isPositive = hasChange && change >= 0.05;

  const assetIndex = BUSINESS_CONFIG.cryptoAssets.findIndex(
    (a) => a.symbol === asset.symbol
  );

  const networkLabels = asset.supportedNetworks
    .map(
      (netId) =>
        BUSINESS_CONFIG.networks[netId]?.shortLabel ?? netId.toUpperCase()
    )
    .join(' · ');

  return (
    <section
      aria-label={`${asset.name} Asset Details`}
      className="pointer-events-auto rounded-3xl bg-[#0B0A10]/90 p-5 ring-1 ring-white/10 shadow-[0_20px_56px_rgba(0,0,0,0.65)] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-[#A855F7]">
            <span>ASSET DETAILS</span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span className="text-[#9A96AA]">
              {asset.category === 'layer1' ? 'Cryptocurrency' : 'USD Stablecoin'}
            </span>
            {entry?.spotPair && (
              <>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span className="font-mono-tabular text-[#B6B2C7]">{entry.spotPair}</span>
              </>
            )}
          </div>

          <h2 className="mt-1.5 font-display text-2xl font-bold text-white sm:text-3xl">
            <AssetNameTransition assetKey={asset.symbol} orderIndex={Math.max(0, assetIndex)}>
              {asset.name}{' '}
              <span className="font-mono-tabular text-lg font-semibold text-[#C084FC] sm:text-xl">
                {asset.symbol}
              </span>
            </AssetNameTransition>
          </h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#8D899E]">
            {asset.description}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="font-mono-tabular text-[11px] text-[#8D899E]">
            {spotSourceLabel}
            {isStale ? ' · Cached' : ''}
            {entry?.lastUpdated ? ` · ${formatTimestamp(entry.lastUpdated)}` : ''}
          </span>
          {SHOW_DEVELOPMENT_INSPECTION_CONTROLS && (
            <Tooltip content="Reset 3D orientation">
              <Button
                variant="icon"
                size="sm"
                cursorLabel="Reset 3D"
                aria-label={`Reset ${asset.symbol} 3D spotlight orientation`}
                onClick={onResetOrientation}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Tooltip>
          )}
        </div>
      </div>

      {/* Reference Valuation & Key Metrics */}
      <div className="mt-5 grid grid-cols-1 gap-4 border-y border-white/10 py-4 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-5">
          <p className="text-[11px] font-medium text-[#8D899E]">Reference Price</p>
          <div className="mt-1 flex flex-wrap items-baseline gap-3">
            <p className="font-mono-tabular text-2xl font-bold text-white sm:text-3xl">
              <FinancialNumber
                value={
                  isLoading ? '—' : formatCurrencyValue(entry?.priceUsd ?? null, 'USD')
                }
              />
            </p>
            {hasChange ? (
              <span
                className={`font-mono-tabular text-xs font-semibold ${
                  isNeutral
                    ? 'text-[#B6B2C7]'
                    : isPositive
                      ? 'text-[#34D399]'
                      : 'text-[#F59E0B]'
                }`}
              >
                <FinancialNumber
                  direction={isNeutral ? 'neutral' : isPositive ? 'up' : 'down'}
                  value={`${isNeutral ? '—' : isPositive ? '▲' : '▼'} ${
                    change! >= 0 ? '+' : '-'
                  }${Math.abs(change!).toFixed(2)}% (24h)`}
                />
              </span>
            ) : (
              <span className="font-mono-tabular text-xs text-[#777484]">
                {isLoading ? '—' : '24h unavailable'}
              </span>
            )}
          </div>
          <p className="mt-1 font-mono-tabular text-xs text-[#C084FC]">
            Equivalence:{' '}
            <FinancialNumber
              value={
                isLoading ? '—' : formatCurrencyValue(entry?.priceUsdt ?? null, 'USDT')
              }
            />
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:col-span-7 sm:grid-cols-3">
          <div className="rounded-2xl bg-[#05040A]/75 px-3.5 py-2.5 ring-1 ring-white/8">
            <p className="text-[10px] font-medium uppercase tracking-wider text-[#8D899E]">
              Market Cap
            </p>
            <p className="mt-1 font-mono-tabular text-sm font-semibold text-white">
              <FinancialNumber
                value={
                  isLoading
                    ? '—'
                    : formatCompactCurrencyUsd(entry?.marketCapUsd ?? null)
                }
              />
            </p>
          </div>

          <div className="rounded-2xl bg-[#05040A]/75 px-3.5 py-2.5 ring-1 ring-white/8">
            <p className="text-[10px] font-medium uppercase tracking-wider text-[#8D899E]">
              24h Volume
            </p>
            <p className="mt-1 font-mono-tabular text-sm font-semibold text-white">
              <FinancialNumber
                value={
                  isLoading
                    ? '—'
                    : formatCompactCurrencyUsd(entry?.volume24hUsd ?? null)
                }
              />
            </p>
          </div>

          <div className="col-span-2 rounded-2xl bg-[#05040A]/75 px-3.5 py-2.5 ring-1 ring-white/8 sm:col-span-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-[#8D899E]">
              Trade Limits
            </p>
            <p className="mt-1 font-mono-tabular text-xs font-semibold text-[#E8E8F0]">
              {asset.minAmount}–{asset.maxAmount} {asset.symbol}
            </p>
          </div>
        </div>
      </div>

      {/* Networks + Direct Trade Continuity */}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[#8D899E]">
          Networks: <span className="font-mono-tabular text-[#D6D3E3]">{networkLabels}</span>
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to={`/exchange?asset=${asset.symbol}&direction=sell`}
            data-cursor="cta"
            data-cursor-label={`Sell ${asset.symbol}`}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white ring-1 ring-white/10 transition-colors hover:bg-white/18"
          >
            <span>Sell {asset.symbol}</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#8D899E]" aria-hidden="true" />
          </Link>
          <Link
            to={`/exchange?asset=${asset.symbol}&direction=buy`}
            data-cursor="cta"
            data-cursor-label={`Buy ${asset.symbol}`}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-[#7C3AED]/20 transition-colors hover:bg-[#6D28D9]"
          >
            <span>Buy {asset.symbol}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
};
