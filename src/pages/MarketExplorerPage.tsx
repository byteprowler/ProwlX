import React, { useEffect } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { BUSINESS_CONFIG } from '@/src/config/business';
import { useExperience } from '@/src/context/ExperienceContext';
import { formatTimestamp } from '@/src/services/marketData';
import { CryptoSymbol, MarketFeedState } from '@/src/types';
import { Button } from '@/src/components/ui';
import { FinancialNumber, KineticHeading } from '@/src/components/typography';
import { MarketObservatorySpotlight } from '@/src/components/market/MarketObservatorySpotlight';
import { HistoricalPriceExplorer } from '@/src/components/market/HistoricalPriceExplorer';
import { MarketConstellationLegend } from '@/src/components/market/MarketConstellationLegend';
import { MarketScanner } from '@/src/components/market/MarketScanner';

interface MarketExplorerPageProps {
  market: MarketFeedState;
  onRefresh: () => void;
}

export const MarketExplorerPage: React.FC<MarketExplorerPageProps> = ({
  market,
  onRefresh,
}) => {
  const { setStage, selectedAsset, setSelectedAsset, resetTokenOrientation } =
    useExperience();

  useEffect(() => {
    setStage('markets');
  }, [setStage]);

  const activeAssetConfig =
    BUSINESS_CONFIG.cryptoAssets.find((a) => a.symbol === selectedAsset) ??
    BUSINESS_CONFIG.cryptoAssets[0];

  const handleSelectAsset = (symbol: CryptoSymbol) => {
    setSelectedAsset(symbol);
    resetTokenOrientation(symbol);
  };

  return (
    <div className="min-h-[100dvh] px-4 pb-16 pt-24 sm:px-8 sm:pt-28 lg:px-12 lg:pb-20 lg:pt-32">
      <div className="mx-auto max-w-[1440px]">
        {/* Observatory Header & Freshness Bar */}
        <div className="pointer-events-auto max-w-2xl">
          <KineticHeading
            as="h1"
            trigger="mount"
            treatment="focus-depth"
            eyebrow="MARKET OBSERVATORY"
            eyebrowClassName="text-[11px] font-medium tracking-widest text-[#A855F7] sm:text-xs"
            title="Live Spot Observatory & Asset Telemetry"
            titleClassName="mt-2 font-display text-3xl font-bold text-white sm:text-5xl"
            subtitle="Live USD/USDT spot valuations, observed historical series, and 3D spatial asset telemetry. Indicative only — open the Exchange Terminal for manual operator quotes."
            subtitleClassName="mt-2 text-sm text-[#8D899E]"
          />

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="font-mono-tabular text-xs text-[#8D899E]">
              {market.spotSourceLabel}
              {market.isStale ? ' (Cached Snapshot)' : ''} · Updated:{' '}
              <span className="text-white">
                <FinancialNumber
                  value={
                    market.status === 'loading'
                      ? 'Fetching…'
                      : formatTimestamp(market.fetchedAt)
                  }
                />
              </span>
            </span>
            <Button
              variant="secondary"
              size="sm"
              cursorLabel="Refresh"
              onClick={onRefresh}
              leftIcon={
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    market.status === 'loading' ? 'animate-spin' : ''
                  }`}
                  aria-hidden="true"
                />
              }
            >
              Refresh Feed
            </Button>
          </div>
        </div>

        {/* Feed Warning / Unavailable Banner */}
        {(market.status === 'unavailable' || market.status === 'stale') && (
          <div
            role="status"
            className="pointer-events-auto mt-6 flex items-start gap-3 rounded-2xl bg-[#D4AF37]/12 p-4 text-xs text-[#F3E5AB] ring-1 ring-[#D4AF37]/30"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]"
              aria-hidden="true"
            />
            <span>
              {market.status === 'stale'
                ? 'Showing last verified cached spot snapshot while live refresh retries. Open the Exchange Terminal for operator settlement quotes.'
                : 'Live spot reference feed is currently unreachable. ProwlX never shows fabricated rates — retry refresh or open any asset in the Exchange Terminal.'}
            </span>
          </div>
        )}

        {/* Mobile Open Constellation Stage Window (< lg) */}
        <div className="h-[155px] sm:h-[185px] lg:hidden" aria-hidden="true" />

        {/* Primary Observatory Row: Spotlight + Chart (Left 8) & Spatial Constellation Stage + Legend (Right 4) */}
        <div className="mt-2 grid grid-cols-1 gap-6 lg:mt-8 lg:grid-cols-12 lg:gap-8">
          <div className="space-y-6 lg:col-span-8">
            <MarketObservatorySpotlight
              asset={activeAssetConfig}
              entry={market.prices[activeAssetConfig.symbol]}
              feedStatus={market.status}
              spotSourceLabel={market.spotSourceLabel}
              isStale={market.isStale}
              onResetOrientation={() => resetTokenOrientation(activeAssetConfig.symbol)}
            />

            <HistoricalPriceExplorer selectedAsset={activeAssetConfig.symbol} />
          </div>

          <div className="flex flex-col justify-end lg:col-span-4">
            {/* Open Spatial Observatory Window for 3D Market Constellation on Desktop */}
            <div className="hidden lg:block lg:min-h-[260px]" aria-hidden="true" />
            <MarketConstellationLegend
              market={market}
              selectedAsset={activeAssetConfig.symbol}
              onSelectAsset={handleSelectAsset}
            />
          </div>
        </div>

        {/* Lower Full-Width Searchable, Sortable Market Scanner */}
        <MarketScanner
          market={market}
          selectedAsset={activeAssetConfig.symbol}
          onSelectAsset={handleSelectAsset}
        />
      </div>
    </div>
  );
};
