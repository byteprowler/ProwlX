import React, { useMemo } from 'react';
import { BUSINESS_CONFIG } from '@/src/config/business';
import { formatCompactCurrencyUsd } from '@/src/services/marketData';
import { CryptoSymbol, MarketFeedState } from '@/src/types';

interface MarketConstellationLegendProps {
  market: MarketFeedState;
  selectedAsset: CryptoSymbol;
  onSelectAsset: (symbol: CryptoSymbol) => void;
}

export const MarketConstellationLegend: React.FC<MarketConstellationLegendProps> = ({
  market,
  selectedAsset,
  onSelectAsset,
}) => {
  const collectionStats = useMemo(() => {
    let totalCap = 0;
    let capCount = 0;
    let totalVol = 0;
    let volCount = 0;
    let gainers = 0;
    let decliners = 0;

    for (const asset of BUSINESS_CONFIG.cryptoAssets) {
      const entry = market.prices[asset.symbol];
      if (!entry) continue;
      if (
        typeof entry.marketCapUsd === 'number' &&
        Number.isFinite(entry.marketCapUsd) &&
        entry.marketCapUsd > 0
      ) {
        totalCap += entry.marketCapUsd;
        capCount += 1;
      }
      if (
        typeof entry.volume24hUsd === 'number' &&
        Number.isFinite(entry.volume24hUsd) &&
        entry.volume24hUsd > 0
      ) {
        totalVol += entry.volume24hUsd;
        volCount += 1;
      }
      if (typeof entry.change24h === 'number' && Number.isFinite(entry.change24h)) {
        if (entry.change24h >= 0.05) gainers += 1;
        else if (entry.change24h <= -0.05) decliners += 1;
      }
    }

    return {
      totalCapUsd: capCount > 0 ? totalCap : null,
      totalVolUsd: volCount > 0 ? totalVol : null,
      gainers,
      decliners,
      hasBreadth: gainers + decliners > 0,
    };
  }, [market.prices]);

  return (
    <aside
      aria-label="Market Constellation Legend and Collection Scope"
      className="pointer-events-auto rounded-3xl bg-[#0B0A10]/85 p-5 ring-1 ring-white/10 backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold tracking-wider text-[#A855F7]">
          SPATIAL CONSTELLATION
        </p>
        <span className="font-mono-tabular text-[11px] text-[#8D899E]">
          6 Tracked Assets
        </span>
      </div>

      {/* Quick Asset Constellation Switcher (accessible non-WebGL & touch selector) */}
      <div
        role="group"
        aria-label="Quick focus constellation asset"
        className="mt-3 grid grid-cols-3 gap-1.5"
      >
        {BUSINESS_CONFIG.cryptoAssets.map((asset) => {
          const entry = market.prices[asset.symbol];
          const ch = entry?.change24h;
          const hasCh = typeof ch === 'number' && Number.isFinite(ch);
          const signSymbol = !hasCh
            ? '·'
            : Math.abs(ch) < 0.05
              ? '—'
              : ch > 0
                ? '▲'
                : '▼';
          const signTone = !hasCh
            ? 'text-[#777484]'
            : Math.abs(ch) < 0.05
              ? 'text-[#B6B2C7]'
              : ch > 0
                ? 'text-[#34D399]'
                : 'text-[#F59E0B]';
          const active = selectedAsset === asset.symbol;

          return (
            <button
              key={asset.symbol}
              type="button"
              data-cursor="token-inspect"
              data-cursor-label={`Focus ${asset.symbol}`}
              aria-pressed={active}
              onClick={() => onSelectAsset(asset.symbol)}
              className={`flex min-h-[38px] items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7] ${
                active
                  ? 'bg-[#7C3AED]/25 text-white ring-1 ring-[#A855F7]/65'
                  : 'bg-[#05040A]/75 text-[#B6B2C7] ring-1 ring-white/8 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <span className="font-heading font-semibold">{asset.symbol}</span>
              <span className={`font-mono-tabular text-[10px] ${signTone}`} aria-hidden="true">
                {signSymbol}
              </span>
            </button>
          );
        })}
      </div>

      {/* Encoding Legend */}
      <div className="mt-4 space-y-2 border-t border-white/10 pt-3.5 text-[11px] text-[#8D899E]">
        <div className="flex items-center justify-between gap-3">
          <span>Token Scale</span>
          <span className="font-mono-tabular text-[#D6D3E3]">Bounded log Market Cap</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span>Spatial Grouping</span>
          <span className="font-mono-tabular text-[#D6D3E3]">L1 Arc · Stablecoin Rail</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span>24h Ring Marker</span>
          <span className="font-mono-tabular text-[#D6D3E3]">
            <span className="text-[#34D399]">▲ Up</span> ·{' '}
            <span className="text-[#F59E0B]">▼ Down</span> ·{' '}
            <span className="text-[#8D899E]">— Flat</span>
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span>Orbital Cadence</span>
          <span className="font-mono-tabular text-[#D6D3E3]">24h Turnover Activity</span>
        </div>
      </div>

      {/* Strictly Scoped 6-Asset Collection Totals */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-3.5">
        <div className="rounded-xl bg-[#05040A]/70 px-3 py-2 ring-1 ring-white/6">
          <p className="text-[10px] text-[#8D899E]">ProwlX Set Cap</p>
          <p className="mt-0.5 font-mono-tabular text-xs font-semibold text-white">
            {formatCompactCurrencyUsd(collectionStats.totalCapUsd)}
          </p>
        </div>
        <div className="rounded-xl bg-[#05040A]/70 px-3 py-2 ring-1 ring-white/6">
          <p className="text-[10px] text-[#8D899E]">ProwlX 24h Vol</p>
          <p className="mt-0.5 font-mono-tabular text-xs font-semibold text-white">
            {formatCompactCurrencyUsd(collectionStats.totalVolUsd)}
          </p>
        </div>
      </div>
      <p className="mt-2.5 text-[10px] leading-relaxed text-[#777484]">
        Collection breadth (6 assets):{' '}
        {collectionStats.hasBreadth
          ? `${collectionStats.gainers} up · ${collectionStats.decliners} down`
          : 'Unavailable'}
        . Drag spotlight sculpture or click any orbiter to inspect.
      </p>
    </aside>
  );
};
