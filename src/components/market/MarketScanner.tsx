import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownUp, Search } from 'lucide-react';
import { BUSINESS_CONFIG } from '@/src/config/business';
import {
  formatCompactCurrencyUsd,
  formatCurrencyValue,
} from '@/src/services/marketData';
import { CryptoAssetConfig, CryptoSymbol, MarketFeedState } from '@/src/types';
import {
  Button,
  EmptyState,
  SegmentedControl,
  Select,
  TextInput,
} from '@/src/components/ui';
import { FinancialNumber } from '@/src/components/typography';

export type MarketSortField =
  | 'default'
  | 'priceUsd'
  | 'change24h'
  | 'marketCapUsd'
  | 'volume24hUsd';

type MarketCategory = 'all' | 'layer1' | 'stablecoin';

interface MarketScannerProps {
  market: MarketFeedState;
  selectedAsset: CryptoSymbol;
  onSelectAsset: (symbol: CryptoSymbol) => void;
}

const MARKET_CATEGORIES: Array<{ value: MarketCategory; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'layer1', label: 'Cryptocurrencies' },
  { value: 'stablecoin', label: 'Stablecoins' },
];

const SORT_OPTIONS: Array<{ value: MarketSortField; label: string }> = [
  { value: 'default', label: 'Sort: Default Order' },
  { value: 'priceUsd', label: 'Sort: Price (USD)' },
  { value: 'change24h', label: 'Sort: 24h Change' },
  { value: 'marketCapUsd', label: 'Sort: Market Cap' },
  { value: 'volume24hUsd', label: 'Sort: 24h Volume' },
];

function getNumericMetric(
  asset: CryptoAssetConfig,
  market: MarketFeedState,
  field: MarketSortField
): number | null {
  const entry = market.prices[asset.symbol];
  if (!entry) return null;
  const val = entry[field as keyof typeof entry];
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

export const MarketScanner: React.FC<MarketScannerProps> = ({
  market,
  selectedAsset,
  onSelectAsset,
}) => {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<MarketCategory>('all');
  const [sortField, setSortField] = useState<MarketSortField>('default');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');

  const visibleAssets = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = BUSINESS_CONFIG.cryptoAssets.filter((asset) => {
      const matchesCat =
        categoryFilter === 'all' || asset.category === categoryFilter;
      const matchesQuery =
        !q ||
        asset.symbol.toLowerCase().includes(q) ||
        asset.name.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });

    if (sortField === 'default') return filtered;

    return [...filtered].sort((a, b) => {
      const va = getNumericMetric(a, market, sortField);
      const vb = getNumericMetric(b, market, sortField);
      if (va === null && vb === null) return 0;
      if (va === null) return 1;
      if (vb === null) return -1;
      return sortDir === 'desc' ? vb - va : va - vb;
    });
  }, [query, categoryFilter, sortField, sortDir, market]);

  const resetFilters = () => {
    setQuery('');
    setCategoryFilter('all');
    setSortField('default');
  };

  return (
    <section
      aria-label="Market Scanner"
      className="pointer-events-auto mt-8 rounded-3xl bg-[#0B0A10]/90 p-5 ring-1 ring-white/10 shadow-[0_20px_56px_rgba(0,0,0,0.65)] sm:p-6"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="w-full sm:w-64">
            <TextInput
              type="search"
              rounded="full"
              leadingIcon={<Search className="h-4 w-4" />}
              clearable
              onClear={() => setQuery('')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter ticker or name…"
              aria-label="Search cryptocurrency assets"
            />
          </div>

          <SegmentedControl<MarketCategory>
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={MARKET_CATEGORIES}
            ariaLabel="Filter market assets by category"
            tone="violet"
            layoutId="market-scanner-category"
            size="sm"
            className="self-start"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-52">
            <Select<MarketSortField>
              value={sortField}
              onChange={setSortField}
              options={SORT_OPTIONS}
              ariaLabel="Sort market scanner metric"
              triggerClassName="min-h-[38px] rounded-full px-3.5 py-1.5 text-xs"
            />
          </div>

          {sortField !== 'default' && (
            <Button
              variant="secondary"
              size="sm"
              aria-label={`Switch sort order, currently ${
                sortDir === 'desc' ? 'descending' : 'ascending'
              }`}
              onClick={() =>
                setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'))
              }
              leftIcon={<ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {sortDir === 'desc' ? 'High → Low' : 'Low → High'}
            </Button>
          )}
        </div>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="mt-5 space-y-3 md:hidden">
        {visibleAssets.length === 0 ? (
          <EmptyState
            title="No assets match your filter"
            description="Clear your search filter or switch categories."
            action={
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                Reset Filters
              </Button>
            }
          />
        ) : (
          visibleAssets.map((asset) => {
            const entry = market.prices[asset.symbol];
            const isLoading = market.status === 'loading' && entry?.priceUsd == null;
            const change = entry?.change24h;
            const hasChange = typeof change === 'number' && Number.isFinite(change);
            const isNeutral = hasChange && Math.abs(change) < 0.05;
            const isPositive = hasChange && change >= 0.05;
            const focused = selectedAsset === asset.symbol;

            return (
              <div
                key={asset.symbol}
                role="button"
                tabIndex={0}
                aria-pressed={focused}
                onClick={() => onSelectAsset(asset.symbol)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectAsset(asset.symbol);
                  }
                }}
                className={`rounded-2xl bg-[#05040A]/80 p-4 ring-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7] ${
                  focused ? 'ring-[#A855F7]/75 bg-[#7C3AED]/10' : 'ring-white/8'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-heading text-base font-semibold text-white">
                        {asset.symbol}
                      </span>
                      {hasChange && (
                        <span
                          className={`font-mono-tabular text-xs ${
                            isNeutral
                              ? 'text-[#B6B2C7]'
                              : isPositive
                                ? 'text-[#34D399]'
                                : 'text-[#F59E0B]'
                          }`}
                        >
                          {isNeutral ? '—' : isPositive ? '▲' : '▼'}{' '}
                          {change! >= 0 ? '+' : '-'}
                          {Math.abs(change!).toFixed(2)}%
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#8D899E]">{asset.name}</p>
                  </div>

                  <div className="text-right">
                    <p className="font-mono-tabular text-sm font-semibold text-white">
                      <FinancialNumber
                        value={
                          isLoading
                            ? '—'
                            : formatCurrencyValue(entry?.priceUsd ?? null, 'USD')
                        }
                      />
                    </p>
                    <p className="font-mono-tabular text-xs text-[#C084FC]">
                      <FinancialNumber
                        value={
                          isLoading
                            ? '—'
                            : formatCurrencyValue(entry?.priceUsdt ?? null, 'USDT')
                        }
                      />
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/8 pt-2.5 text-[11px]">
                  <div>
                    <span className="text-[#8D899E]">Mkt Cap: </span>
                    <span className="font-mono-tabular text-[#E8E8F0]">
                      {isLoading
                        ? '—'
                        : formatCompactCurrencyUsd(entry?.marketCapUsd ?? null)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[#8D899E]">24h Vol: </span>
                    <span className="font-mono-tabular text-[#E8E8F0]">
                      {isLoading
                        ? '—'
                        : formatCompactCurrencyUsd(entry?.volume24hUsd ?? null)}
                    </span>
                  </div>
                </div>

                <div
                  className="mt-3.5 grid grid-cols-2 gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Link
                    to={`/exchange?asset=${asset.symbol}&direction=sell`}
                    className="flex min-h-[42px] items-center justify-center rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/20"
                  >
                    Sell {asset.symbol}
                  </Link>
                  <Link
                    to={`/exchange?asset=${asset.symbol}&direction=buy`}
                    className="flex min-h-[42px] items-center justify-center rounded-full bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6D28D9]"
                  >
                    Buy {asset.symbol}
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Data Table (md+) */}
      <div className="mt-5 hidden overflow-x-auto md:block">
        <table className="w-full min-w-[740px] border-collapse text-left">
          <thead>
            <tr className="border-b border-white/10 text-xs text-[#8D899E]">
              <th className="px-3.5 py-3 font-medium">Asset</th>
              <th className="px-3.5 py-3 font-medium">USD Price</th>
              <th className="px-3.5 py-3 font-medium">USDT Value</th>
              <th className="px-3.5 py-3 font-medium">24h Change</th>
              <th className="px-3.5 py-3 font-medium">Market Cap</th>
              <th className="px-3.5 py-3 font-medium">24h Volume</th>
              <th className="px-3.5 py-3 text-right font-medium">Trade</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-sm">
            {visibleAssets.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-6">
                  <EmptyState
                    compact
                    title="No assets match your filter"
                    description="Clear your search query or switch category tabs."
                    action={
                      <Button variant="secondary" size="sm" onClick={resetFilters}>
                        Reset Filters
                      </Button>
                    }
                  />
                </td>
              </tr>
            ) : (
              visibleAssets.map((asset) => {
                const entry = market.prices[asset.symbol];
                const isLoading = market.status === 'loading' && entry?.priceUsd == null;
                const change = entry?.change24h;
                const hasChange = typeof change === 'number' && Number.isFinite(change);
                const isNeutral = hasChange && Math.abs(change) < 0.05;
                const isPositive = hasChange && change >= 0.05;
                const focused = selectedAsset === asset.symbol;

                return (
                  <tr
                    key={asset.symbol}
                    tabIndex={0}
                    aria-selected={focused}
                    data-cursor="token-inspect"
                    data-cursor-label={`Select ${asset.symbol}`}
                    onClick={() => onSelectAsset(asset.symbol)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectAsset(asset.symbol);
                      }
                    }}
                    className={`cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#A855F7] ${
                      focused
                        ? 'bg-[#7C3AED]/12 ring-1 ring-inset ring-[#A855F7]/35'
                        : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <td className="px-3.5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-semibold text-white">
                          {asset.symbol}
                        </span>
                        <span className="font-mono-tabular text-[10px] text-[#8D899E]">
                          {asset.category === 'layer1' ? 'L1' : 'USD'}
                        </span>
                      </div>
                      <div className="text-xs text-[#8D899E]">{asset.name}</div>
                    </td>
                    <td className="px-3.5 py-3.5 font-mono-tabular text-white">
                      <FinancialNumber
                        value={
                          isLoading
                            ? '—'
                            : formatCurrencyValue(entry?.priceUsd ?? null, 'USD')
                        }
                      />
                    </td>
                    <td className="px-3.5 py-3.5 font-mono-tabular text-[#C084FC]">
                      <FinancialNumber
                        value={
                          isLoading
                            ? '—'
                            : formatCurrencyValue(entry?.priceUsdt ?? null, 'USDT')
                        }
                      />
                    </td>
                    <td className="px-3.5 py-3.5 font-mono-tabular">
                      {isLoading ? (
                        <span className="text-[#777484]">—</span>
                      ) : hasChange ? (
                        <span
                          className={
                            isNeutral
                              ? 'text-[#B6B2C7]'
                              : isPositive
                                ? 'text-[#34D399]'
                                : 'text-[#F59E0B]'
                          }
                        >
                          <FinancialNumber
                            direction={isNeutral ? 'neutral' : isPositive ? 'up' : 'down'}
                            value={`${isNeutral ? '—' : isPositive ? '▲' : '▼'} ${
                              change! >= 0 ? '+' : '-'
                            }${Math.abs(change!).toFixed(2)}%`}
                          />
                        </span>
                      ) : (
                        <span className="text-[#777484]">Unavailable</span>
                      )}
                    </td>
                    <td className="px-3.5 py-3.5 font-mono-tabular text-[#D6D3E3]">
                      {isLoading
                        ? '—'
                        : formatCompactCurrencyUsd(entry?.marketCapUsd ?? null)}
                    </td>
                    <td className="px-3.5 py-3.5 font-mono-tabular text-[#D6D3E3]">
                      {isLoading
                        ? '—'
                        : formatCompactCurrencyUsd(entry?.volume24hUsd ?? null)}
                    </td>
                    <td
                      className="px-3.5 py-3.5 text-right"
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
    </section>
  );
};
