import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, RotateCcw, Search, AlertTriangle } from 'lucide-react';
import { BUSINESS_CONFIG } from '@/src/config/business';
import { useExperience } from '@/src/context/ExperienceContext';
import {
  formatCurrencyValue,
  formatTimestamp,
} from '@/src/services/marketData';
import { MarketFeedState } from '@/src/types';
import {
  Button,
  EmptyState,
  SegmentedControl,
  TextInput,
  Tooltip,
} from '@/src/components/ui';
import {
  AssetNameTransition,
  FinancialNumber,
  KineticHeading,
} from '@/src/components/typography';

interface MarketExplorerPageProps {
  market: MarketFeedState;
  onRefresh: () => void;
}

const MARKET_CATEGORIES: Array<{
  value: 'all' | 'layer1' | 'stablecoin';
  label: string;
}> = [
  { value: 'all', label: 'All' },
  { value: 'layer1', label: 'Layer 1' },
  { value: 'stablecoin', label: 'Stablecoins' },
];

export const MarketExplorerPage: React.FC<MarketExplorerPageProps> = ({
  market,
  onRefresh,
}) => {
  const { setStage, selectedAsset, setSelectedAsset, resetTokenOrientation } =
    useExperience();
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'layer1' | 'stablecoin'>(
    'all'
  );

  useEffect(() => {
    setStage('markets');
  }, [setStage]);

  const filteredAssets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BUSINESS_CONFIG.cryptoAssets.filter((asset) => {
      const matchesCat =
        categoryFilter === 'all' || asset.category === categoryFilter;
      const matchesQuery =
        !q ||
        asset.symbol.toLowerCase().includes(q) ||
        asset.name.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [query, categoryFilter]);

  return (
    <div className="min-h-[100dvh] px-4 pb-16 pt-24 sm:px-8 sm:pt-28 lg:px-12 lg:pb-20 lg:pt-32">
      <div className="mx-auto max-w-[1440px]">
        <div className="pointer-events-auto flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <KineticHeading
            as="h1"
            trigger="mount"
            treatment="focus-depth"
            eyebrow="MARKET EXPLORER"
            eyebrowClassName="text-[11px] font-medium tracking-widest text-[#A855F7] sm:text-xs"
            title="Live Reference & 3D Inspector"
            titleClassName="mt-2 font-display text-3xl font-bold text-white sm:text-5xl"
            subtitle={BUSINESS_CONFIG.policies.indicativeRateDisclaimer}
            subtitleClassName="mt-2 max-w-xl text-sm text-[#8D899E]"
          />

          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono-tabular text-xs text-[#8D899E]">
              {market.spotSourceLabel}
              {market.isStale ? ' (Stale)' : ''} · Updated:{' '}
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
              cursorLabel="Refresh"
              onClick={onRefresh}
              leftIcon={
                <RefreshCw
                  className={`h-3.5 w-3.5 ${market.status === 'loading' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              }
            >
              Refresh
            </Button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:mt-10 lg:grid-cols-12 lg:gap-10">
          {/* Left 8 Columns: Searchable Spot Market Feed Table (Desktop) + Card List (Mobile) */}
          <div className="pointer-events-auto lg:col-span-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="w-full sm:max-w-xs">
                <TextInput
                  type="search"
                  rounded="full"
                  leadingIcon={<Search className="h-4 w-4" />}
                  clearable
                  onClear={() => setQuery('')}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter asset..."
                  aria-label="Search cryptocurrency assets"
                />
              </div>

              <SegmentedControl<'all' | 'layer1' | 'stablecoin'>
                value={categoryFilter}
                onChange={setCategoryFilter}
                options={MARKET_CATEGORIES}
                ariaLabel="Filter market assets by category"
                tone="violet"
                layoutId="market-category-pill"
                size="sm"
                className="self-start"
              />
            </div>

            {(market.status === 'unavailable' || market.status === 'stale') && (
              <div
                role="status"
                className="mt-6 flex items-start gap-3 rounded-2xl bg-[#D4AF37]/12 p-4 text-xs text-[#F3E5AB]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 text-[#D4AF37] shrink-0" aria-hidden="true" />
                <span>
                  {market.status === 'stale'
                    ? 'Showing last cached spot prices while live refresh retries. Open the Exchange Terminal for operator settlement quotes.'
                    : 'Live spot reference feed unavailable. ProwlX never shows fabricated numbers — open any asset in the Exchange Terminal for live operator quotes.'}
                </span>
              </div>
            )}

            {/* Mobile Card Feed (< md) */}
            <div className="mt-5 space-y-3 md:hidden">
              {filteredAssets.length === 0 ? (
                <EmptyState
                  title="No assets match your filter"
                  description="Clear your search filter or switch categories."
                  action={
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setQuery('');
                        setCategoryFilter('all');
                      }}
                    >
                      Reset Filters
                    </Button>
                  }
                />
              ) : (
                filteredAssets.map((asset) => {
                  const entry = market.prices[asset.symbol];
                  const change = entry?.change24h;
                  const isPositive = typeof change === 'number' && change >= 0;
                  const focused = selectedAsset === asset.symbol;

                  return (
                    <div
                      key={asset.symbol}
                      onClick={() => {
                        setSelectedAsset(asset.symbol);
                        resetTokenOrientation();
                      }}
                      className={`rounded-2xl bg-[#0B0A10]/90 p-4 transition-colors ${
                        focused ? 'ring-1 ring-[#A855F7]/70' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-heading text-base font-semibold text-white">
                              {asset.symbol}
                            </span>
                            {typeof change === 'number' && (
                              <span
                                className={`font-mono-tabular text-xs ${
                                  isPositive ? 'text-[#34D399]' : 'text-[#F59E0B]'
                                }`}
                              >
                                {isPositive ? '▲' : '▼'} {Math.abs(change).toFixed(2)}%
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#8D899E]">{asset.name}</p>
                        </div>

                        <div className="text-right">
                          <p className="font-mono-tabular text-sm font-semibold text-white">
                            <FinancialNumber
                              value={
                                market.status === 'loading'
                                  ? '—'
                                  : formatCurrencyValue(entry?.priceUsd ?? null, 'USD')
                              }
                            />
                          </p>
                          <p className="font-mono-tabular text-xs text-[#C084FC]">
                            <FinancialNumber
                              value={
                                market.status === 'loading'
                                  ? '—'
                                  : formatCurrencyValue(entry?.priceUsdt ?? null, 'USDT')
                              }
                            />
                          </p>
                        </div>
                      </div>

                      <div
                        className="mt-4 grid grid-cols-2 gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Link
                          to={`/exchange?asset=${asset.symbol}&direction=sell`}
                          className="flex min-h-[44px] items-center justify-center rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/20"
                        >
                          Sell {asset.symbol}
                        </Link>
                        <Link
                          to={`/exchange?asset=${asset.symbol}&direction=buy`}
                          className="flex min-h-[44px] items-center justify-center rounded-full bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6D28D9]"
                        >
                          Buy {asset.symbol}
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table (md+) */}
            <div className="mt-6 hidden overflow-x-auto rounded-3xl bg-[#0B0A10]/88 p-4 md:block">
              <table className="w-full min-w-[600px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-[#8D899E]">
                    <th className="px-4 py-3 font-medium">Asset</th>
                    <th className="px-4 py-3 font-medium">USD Spot</th>
                    <th className="px-4 py-3 font-medium">USDT Spot</th>
                    <th className="px-4 py-3 font-medium">24h</th>
                    <th className="px-4 py-3 text-right font-medium">Trade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm">
                  {filteredAssets.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6">
                        <EmptyState
                          compact
                          title="No assets match your filter"
                          description="Clear your search query or switch category tabs."
                        />
                      </td>
                    </tr>
                  ) : (
                    filteredAssets.map((asset) => {
                      const entry = market.prices[asset.symbol];
                      const change = entry?.change24h;
                      const isPositive = typeof change === 'number' && change >= 0;
                      const focused = selectedAsset === asset.symbol;

                      return (
                        <tr
                          key={asset.symbol}
                          data-cursor="token-inspect"
                          data-cursor-label={`Inspect ${asset.symbol}`}
                          onMouseEnter={() => setSelectedAsset(asset.symbol)}
                          onClick={() => {
                            setSelectedAsset(asset.symbol);
                            resetTokenOrientation();
                          }}
                          className={`transition-colors ${
                            focused ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                          }`}
                        >
                          <td className="px-4 py-4">
                            <div className="font-heading font-semibold text-white">
                              {asset.symbol}
                            </div>
                            <div className="text-xs text-[#8D899E]">{asset.name}</div>
                          </td>
                          <td className="px-4 py-4 font-mono-tabular text-white">
                            <FinancialNumber
                              value={
                                market.status === 'loading'
                                  ? '—'
                                  : formatCurrencyValue(entry?.priceUsd ?? null, 'USD')
                              }
                            />
                          </td>
                          <td className="px-4 py-4 font-mono-tabular text-[#C084FC]">
                            <FinancialNumber
                              value={
                                market.status === 'loading'
                                  ? '—'
                                  : formatCurrencyValue(entry?.priceUsdt ?? null, 'USDT')
                              }
                            />
                          </td>
                          <td className="px-4 py-4 font-mono-tabular">
                            {market.status === 'loading' ? (
                              <span className="text-[#777484]">—</span>
                            ) : typeof change === 'number' ? (
                              <span
                                className={
                                  isPositive ? 'text-[#34D399]' : 'text-[#F59E0B]'
                                }
                              >
                                <FinancialNumber
                                  direction={isPositive ? 'up' : 'down'}
                                  value={`${isPositive ? '▲' : '▼'} ${Math.abs(change).toFixed(2)}%`}
                                />
                              </span>
                            ) : (
                              <span className="text-[#777484]">Unavailable</span>
                            )}
                          </td>
                          <td
                            className="px-4 py-4 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-2">
                              <Link
                                to={`/exchange?asset=${asset.symbol}&direction=sell`}
                                data-cursor="cta"
                                data-cursor-label={`Sell ${asset.symbol}`}
                                className="rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20"
                              >
                                Sell
                              </Link>
                              <Link
                                to={`/exchange?asset=${asset.symbol}&direction=buy`}
                                data-cursor="cta"
                                data-cursor-label={`Buy ${asset.symbol}`}
                                className="rounded-full bg-[#7C3AED] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#6D28D9]"
                              >
                                Buy
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right 4 Columns: Open 3D Token Spotlight Space */}
          <div className="hidden lg:flex lg:col-span-4 lg:flex-col lg:justify-end">
            <div className="pointer-events-auto rounded-2xl bg-[#0B0A10]/78 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-[#A855F7]">3D Asset Spotlight</p>
                  <p className="mt-1 font-display text-2xl font-semibold text-white">
                    <AssetNameTransition
                      assetKey={selectedAsset}
                      orderIndex={BUSINESS_CONFIG.cryptoAssets.findIndex(
                        (a) => a.symbol === selectedAsset
                      )}
                    >
                      {selectedAsset}
                    </AssetNameTransition>
                  </p>
                </div>
                <Tooltip content="Reset orientation">
                  <button
                    type="button"
                    data-cursor="cta"
                    onClick={() => resetTokenOrientation()}
                    aria-label="Reset spotlight token orientation"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-[#E8E8F0] transition-colors hover:bg-white/20"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </Tooltip>
              </div>
              <p className="mt-1 text-xs text-[#8D899E]">
                Hover or select any row to inspect the 3D asset sculpture.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
