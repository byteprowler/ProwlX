import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { GitCompare, RefreshCw, X } from 'lucide-react';
import { BUSINESS_CONFIG } from '@/src/config/business';
import {
  buildNormalizedComparisonSeries,
  fetchAssetHistoricalSeries,
  MARKET_TIMEFRAMES,
} from '@/src/services/marketHistoryProvider';
import { formatCurrencyValue } from '@/src/services/marketData';
import {
  CryptoSymbol,
  HistoricalSeriesResult,
  MarketTimeframe,
} from '@/src/types';
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingIndicator,
  SegmentedControl,
  Select,
  Skeleton,
} from '@/src/components/ui';
import { FinancialNumber } from '@/src/components/typography';

interface HistoricalPriceExplorerProps {
  selectedAsset: CryptoSymbol;
}

const COMPARE_PALETTE: Array<{ stroke: string; badgeClass: string }> = [
  { stroke: '#D4AF37', badgeClass: 'text-[#F3E5AB]' },
  { stroke: '#34D399', badgeClass: 'text-[#34D399]' },
];

const CHART_WIDTH = 760;
const CHART_HEIGHT = 250;
const PAD_LEFT = 64;
const PAD_RIGHT = 18;
const PAD_TOP = 18;
const PAD_BOTTOM = 34;
const PLOT_W = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_H = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

function formatAxisPrice(price: number): string {
  if (!Number.isFinite(price)) return '';
  if (price >= 10000) return `$${(price / 1000).toFixed(1)}k`;
  if (price >= 1000) return `$${price.toFixed(0)}`;
  if (price >= 10) return `$${price.toFixed(2)}`;
  return `$${price.toFixed(4)}`;
}

function formatAxisDate(tsMs: number, timeframe: MarketTimeframe): string {
  const d = new Date(tsMs);
  if (Number.isNaN(d.getTime())) return '';
  if (timeframe === '24H') {
    return d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function formatInspectTimestamp(tsMs: number): string {
  const d = new Date(tsMs);
  if (Number.isNaN(d.getTime())) return 'Timestamp unavailable';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export const HistoricalPriceExplorer: React.FC<HistoricalPriceExplorerProps> = ({
  selectedAsset,
}) => {
  const chartId = useId();
  const [timeframe, setTimeframe] = useState<MarketTimeframe>('7D');
  const [seriesState, setSeriesState] = useState<HistoricalSeriesResult | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [compareAssets, setCompareAssets] = useState<CryptoSymbol[]>([]);
  const [compareData, setCompareData] = useState<Record<string, HistoricalSeriesResult>>({});
  const [compareLoading, setCompareLoading] = useState<boolean>(false);
  const [retryToken, setRetryToken] = useState<number>(0);

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Clean out primary asset if it matches an existing compare selection
  useEffect(() => {
    setCompareAssets((prev) => prev.filter((sym) => sym !== selectedAsset));
    setHoveredIdx(null);
  }, [selectedAsset]);

  // Fetch primary asset historical series with AbortController stale-response protection
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setHoveredIdx(null);

    fetchAssetHistoricalSeries(selectedAsset, timeframe, {
      signal: controller.signal,
      force: retryToken > 0,
    })
      .then((res) => {
        if (!active || controller.signal.aborted) return;
        setSeriesState(res);
        setLoading(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!active) return;
        setSeriesState({
          symbol: selectedAsset,
          coingeckoId: selectedAsset.toLowerCase(),
          timeframe,
          points: [],
          periodHighUsd: null,
          periodLowUsd: null,
          periodChangePct: null,
          fetchedAtIso: new Date().toISOString(),
          sourceLabel: 'CoinGecko Market Chart',
          isCachedFallback: false,
          cacheAgeMs: 0,
          status: 'error',
          errorMessage: 'Historical chart request failed unexpectedly.',
        });
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedAsset, timeframe, retryToken]);

  // Fetch optional comparison assets strictly synced to the active timeframe
  useEffect(() => {
    if (compareAssets.length === 0) {
      setCompareData({});
      setCompareLoading(false);
      return;
    }

    const controller = new AbortController();
    let active = true;
    setCompareLoading(true);

    Promise.all(
      compareAssets.map((sym) =>
        fetchAssetHistoricalSeries(sym, timeframe, {
          signal: controller.signal,
        })
      )
    )
      .then((results) => {
        if (!active || controller.signal.aborted) return;
        const map: Record<string, HistoricalSeriesResult> = {};
        for (const r of results) {
          map[r.symbol] = r;
        }
        setCompareData(map);
        setCompareLoading(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!active) return;
        setCompareLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [compareAssets, timeframe]);

  const compareDropdownOptions = useMemo(() => {
    const baseOptions = BUSINESS_CONFIG.cryptoAssets
      .filter((a) => a.symbol !== selectedAsset && !compareAssets.includes(a.symbol))
      .map((a) => ({
        value: a.symbol as string,
        label: `Compare + ${a.symbol}`,
        description: a.name,
        badge: a.category === 'layer1' ? 'L1' : 'USD',
      }));
    return [
      {
        value: '__none__',
        label: compareAssets.length >= 2 ? 'Max 2 Peers' : 'Compare',
        disabled: true,
      },
      ...baseOptions,
    ];
  }, [selectedAsset, compareAssets]);

  const points = seriesState?.points ?? [];
  const isCompareMode = compareAssets.length > 0 && points.length >= 2;

  const comparison = useMemo(() => {
    if (!isCompareMode) return null;
    const rawEntries = [
      { symbol: selectedAsset, color: '#C084FC', points },
      ...compareAssets
        .map((sym, idx) => ({
          symbol: sym,
          color: COMPARE_PALETTE[idx]?.stroke ?? '#D4AF37',
          points: compareData[sym]?.points ?? [],
        }))
        .filter((e) => e.points.length >= 2),
    ];
    return buildNormalizedComparisonSeries(rawEntries);
  }, [isCompareMode, selectedAsset, points, compareAssets, compareData]);

  // Single-asset coordinate geometry
  const singleGeom = useMemo(() => {
    if (points.length < 2) return null;
    const minTs = points[0].timestampMs;
    const maxTs = points[points.length - 1].timestampMs;
    const tsSpan = Math.max(1, maxTs - minTs);

    let minP = Infinity;
    let maxP = -Infinity;
    for (const pt of points) {
      if (pt.priceUsd < minP) minP = pt.priceUsd;
      if (pt.priceUsd > maxP) maxP = pt.priceUsd;
    }
    const rawSpan = maxP - minP;
    const pad = rawSpan > 0 ? rawSpan * 0.08 : Math.max(0.001, maxP * 0.01);
    const yMin = Math.max(0, minP - pad);
    const yMax = maxP + pad;
    const ySpan = Math.max(1e-9, yMax - yMin);

    const coords = points.map((pt) => {
      const x = PAD_LEFT + ((pt.timestampMs - minTs) / tsSpan) * PLOT_W;
      const y = PAD_TOP + (1 - (pt.priceUsd - yMin) / ySpan) * PLOT_H;
      return { x, y, pt };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'}${c.x.toFixed(2)},${c.y.toFixed(2)}`)
      .join(' ');
    const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(2)},${(
      PAD_TOP + PLOT_H
    ).toFixed(2)} L${coords[0].x.toFixed(2)},${(PAD_TOP + PLOT_H).toFixed(2)} Z`;

    const yTicks = [0, 0.333, 0.666, 1].map((frac) => ({
      y: PAD_TOP + frac * PLOT_H,
      value: yMax - frac * ySpan,
    }));

    const xTickIndices = [
      0,
      Math.floor(coords.length * 0.33),
      Math.floor(coords.length * 0.66),
      coords.length - 1,
    ];

    const changePct = seriesState?.periodChangePct ?? 0;
    const strokeHex =
      Math.abs(changePct) < 0.05
        ? '#C084FC'
        : changePct > 0
          ? '#34D399'
          : '#F59E0B';

    return {
      coords,
      linePath,
      areaPath,
      yTicks,
      xTicks: xTickIndices.map((idx) => ({
        x: coords[idx].x,
        label: formatAxisDate(coords[idx].pt.timestampMs, timeframe),
      })),
      strokeHex,
    };
  }, [points, seriesState?.periodChangePct, timeframe]);

  // Comparison-mode coordinate geometry (% return scale)
  const compareGeom = useMemo(() => {
    if (!comparison || comparison.series.length === 0) return null;
    const primary = comparison.series[0];
    if (!primary || primary.points.length < 2) return null;

    const minTs = comparison.overlapStartMs ?? primary.points[0].timestampMs;
    const maxTs =
      comparison.overlapEndMs ?? primary.points[primary.points.length - 1].timestampMs;
    const tsSpan = Math.max(1, maxTs - minTs);

    let minPct = 0;
    let maxPct = 0;
    for (const s of comparison.series) {
      for (const pt of s.points) {
        if (pt.pctReturn < minPct) minPct = pt.pctReturn;
        if (pt.pctReturn > maxPct) maxPct = pt.pctReturn;
      }
    }
    const rawSpan = maxPct - minPct;
    const pad = rawSpan > 0 ? rawSpan * 0.1 : 1;
    const yMin = minPct - pad;
    const yMax = maxPct + pad;
    const ySpan = Math.max(1e-6, yMax - yMin);

    const zeroY = PAD_TOP + (1 - (0 - yMin) / ySpan) * PLOT_H;

    const mappedSeries = comparison.series.map((s) => {
      const coords = s.points.map((pt) => ({
        x: PAD_LEFT + ((pt.timestampMs - minTs) / tsSpan) * PLOT_W,
        y: PAD_TOP + (1 - (pt.pctReturn - yMin) / ySpan) * PLOT_H,
        pt,
      }));
      const path = coords
        .map((c, idx) => `${idx === 0 ? 'M' : 'L'}${c.x.toFixed(2)},${c.y.toFixed(2)}`)
        .join(' ');
      return {
        symbol: s.symbol,
        color: s.color,
        coords,
        path,
        latestPctReturn: s.latestPctReturn,
      };
    });

    const yTicks = [0, 0.333, 0.666, 1].map((frac) => ({
      y: PAD_TOP + frac * PLOT_H,
      value: yMax - frac * ySpan,
    }));

    const baseCoords = mappedSeries[0].coords;
    const xTickIndices = [
      0,
      Math.floor(baseCoords.length * 0.33),
      Math.floor(baseCoords.length * 0.66),
      baseCoords.length - 1,
    ];

    return {
      mappedSeries,
      zeroY,
      yTicks,
      xTicks: xTickIndices.map((idx) => ({
        x: baseCoords[idx].x,
        label: formatAxisDate(baseCoords[idx].pt.timestampMs, timeframe),
      })),
    };
  }, [comparison, timeframe]);

  const activeCoords = isCompareMode
    ? compareGeom?.mappedSeries[0]?.coords ?? []
    : singleGeom?.coords ?? [];

  const resolvedInspectIndex =
    hoveredIdx !== null && hoveredIdx >= 0 && hoveredIdx < activeCoords.length
      ? hoveredIdx
      : activeCoords.length - 1;

  const inspectedSingle =
    !isCompareMode && singleGeom && resolvedInspectIndex >= 0
      ? singleGeom.coords[resolvedInspectIndex]
      : null;

  const inspectedCompareTimestamp =
    isCompareMode && compareGeom && resolvedInspectIndex >= 0
      ? compareGeom.mappedSeries[0]?.coords[resolvedInspectIndex]?.pt.timestampMs ?? null
      : null;

  const updateInspectionFromClientX = useCallback(
    (clientX: number) => {
      if (!svgRef.current || activeCoords.length === 0) return;
      const rect = svgRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const svgX = ((clientX - rect.left) / rect.width) * CHART_WIDTH;
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < activeCoords.length; i += 1) {
        const d = Math.abs(activeCoords[i].x - svgX);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      setHoveredIdx(bestIdx);
    },
    [activeCoords]
  );

  const handleChartKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (activeCoords.length === 0) return;
    const step = Math.max(1, Math.floor(activeCoords.length / 24));
    const current = hoveredIdx ?? activeCoords.length - 1;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setHoveredIdx(Math.max(0, current - (e.shiftKey ? step : 1)));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setHoveredIdx(Math.min(activeCoords.length - 1, current + (e.shiftKey ? step : 1)));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setHoveredIdx(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setHoveredIdx(activeCoords.length - 1);
    }
  };

  const activeTimeframeMeta = MARKET_TIMEFRAMES.find((t) => t.value === timeframe);

  return (
    <section
      aria-label={`${selectedAsset} Historical Price Explorer`}
      className="pointer-events-auto rounded-3xl bg-[#0B0A10]/90 p-5 ring-1 ring-white/10 shadow-[0_20px_56px_rgba(0,0,0,0.65)] sm:p-6"
    >
      {/* Header & Timeframe / Comparison Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold tracking-wider text-[#A855F7]">
              HISTORICAL EXPLORER
            </span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span className="text-xs text-[#8D899E]">
              {isCompareMode ? 'Normalized % Return' : 'Observed Spot Series'} ·{' '}
              {activeTimeframeMeta?.granularityLabel}
              {seriesState?.sourceLabel ? ` · ${seriesState.sourceLabel}` : ''}
            </span>
          </div>

          {/* Interactive Crosshair Inspector Readout */}
          {!loading && points.length >= 2 && (
            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              {isCompareMode && compareGeom ? (
                <>
                  <span className="font-mono-tabular text-xs text-[#8D899E]">
                    {inspectedCompareTimestamp
                      ? formatInspectTimestamp(inspectedCompareTimestamp)
                      : 'Window'}
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    {compareGeom.mappedSeries.map((s) => {
                      const targetTs = inspectedCompareTimestamp ?? 0;
                      let closestPt = s.coords[s.coords.length - 1]?.pt;
                      let bestDiff = Infinity;
                      for (const c of s.coords) {
                        const diff = Math.abs(c.pt.timestampMs - targetTs);
                        if (diff < bestDiff) {
                          bestDiff = diff;
                          closestPt = c.pt;
                        }
                      }
                      const pct = closestPt?.pctReturn ?? 0;
                      return (
                        <span
                          key={s.symbol}
                          className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-semibold text-white"
                        >
                          <span
                            className="inline-block h-2 w-2 rounded-full"
                            style={{ backgroundColor: s.color }}
                            aria-hidden="true"
                          />
                          <span>{s.symbol}</span>
                          <span className={pct >= 0 ? 'text-[#34D399]' : 'text-[#F59E0B]'}>
                            {pct >= 0 ? '+' : ''}
                            {pct.toFixed(2)}%
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </>
              ) : inspectedSingle ? (
                <>
                  <span className="font-mono-tabular text-xl font-bold text-white">
                    <FinancialNumber
                      value={formatCurrencyValue(inspectedSingle.pt.priceUsd, 'USD')}
                    />
                  </span>
                  <span className="font-mono-tabular text-xs text-[#8D899E]">
                    Observed {formatInspectTimestamp(inspectedSingle.pt.timestampMs)}
                  </span>
                  {seriesState?.periodChangePct !== null &&
                    seriesState?.periodChangePct !== undefined && (
                      <span
                        className={`font-mono-tabular text-xs font-semibold ${
                          Math.abs(seriesState.periodChangePct) < 0.05
                            ? 'text-[#B6B2C7]'
                            : seriesState.periodChangePct > 0
                              ? 'text-[#34D399]'
                              : 'text-[#F59E0B]'
                        }`}
                      >
                        {seriesState.periodChangePct >= 0 ? '▲ +' : '▼ -'}
                        {Math.abs(seriesState.periodChangePct).toFixed(2)}% ({timeframe})
                      </span>
                    )}
                </>
              ) : null}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <SegmentedControl<MarketTimeframe>
            value={timeframe}
            onChange={(tf) => setTimeframe(tf)}
            options={MARKET_TIMEFRAMES.map((tf) => ({
              value: tf.value,
              label: tf.label,
            }))}
            ariaLabel="Historical timeframe selector"
            tone="violet"
            layoutId="observatory-timeframe-pill"
            size="sm"
          />

          <div className="w-36">
            <Select<string>
              value="__none__"
              onChange={(sym) => {
                if (sym === '__none__') return;
                setCompareAssets((prev) =>
                  prev.includes(sym as CryptoSymbol) || prev.length >= 2
                    ? prev
                    : [...prev, sym as CryptoSymbol]
                );
              }}
              options={compareDropdownOptions}
              leadingIcon={<GitCompare className="h-3.5 w-3.5" />}
              ariaLabel="Compare another asset"
              disabled={compareAssets.length >= 2 || points.length < 2}
              minMenuWidth={205}
              triggerClassName="min-h-[36px] rounded-full px-3 py-1 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Active Comparison Asset Chips */}
      {compareAssets.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-[#E8E8F0] ring-1 ring-[#C084FC]/40">
            <span className="h-2 w-2 rounded-full bg-[#C084FC]" aria-hidden="true" />
            {selectedAsset} (Primary)
          </span>
          {compareAssets.map((sym, idx) => (
            <button
              key={sym}
              type="button"
              data-cursor="cta"
              aria-label={`Remove ${sym} comparison`}
              onClick={() =>
                setCompareAssets((prev) => prev.filter((item) => item !== sym))
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-[#E8E8F0] ring-1 ring-white/15 transition-colors hover:bg-white/[0.12]"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: COMPARE_PALETTE[idx]?.stroke ?? '#D4AF37',
                }}
                aria-hidden="true"
              />
              <span>{sym}</span>
              <X className="h-3 w-3 text-[#8D899E]" aria-hidden="true" />
            </button>
          ))}
          {compareLoading && <LoadingIndicator size="sm" label="Syncing peer…" />}
        </div>
      )}

      {/* Cached / Warning Notice */}
      {seriesState?.errorMessage && seriesState.points.length > 0 && (
        <p role="status" className="mt-3 text-[11px] text-[#F3E5AB]">
          {seriesState.errorMessage}
        </p>
      )}

      {/* Chart Canvas Area */}
      <div className="mt-4">
        {loading ? (
          <div className="space-y-3 py-2" aria-busy="true">
            <Skeleton className="h-[220px] w-full rounded-2xl" />
            <div className="flex items-center justify-between">
              <LoadingIndicator label={`Fetching ${selectedAsset} ${timeframe} CoinGecko ticks…`} />
            </div>
          </div>
        ) : seriesState && seriesState.points.length < 2 ? (
          seriesState.status === 'empty' ? (
            <EmptyState
              compact
              title={`No ${timeframe} observations returned for ${selectedAsset}`}
              description="Try another timeframe window or retry fetching CoinGecko market history."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setRetryToken((t) => t + 1)}
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Retry History
                </Button>
              }
            />
          ) : (
            <ErrorState
              message={
                seriesState.errorMessage ??
                `Historical series unavailable for ${selectedAsset} (${timeframe}).`
              }
              onRetry={() => setRetryToken((t) => t + 1)}
              retryLabel="Retry Chart"
            />
          )
        ) : (
          <div className="relative select-none">
            <svg
              ref={svgRef}
              id={chartId}
              viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
              role="img"
              tabIndex={0}
              aria-label={
                isCompareMode
                  ? `${selectedAsset} compared with ${compareAssets.join(', ')} normalized percentage return chart over ${timeframe}. Use Left and Right arrow keys to inspect timestamps.`
                  : `${selectedAsset} observed USD price chart over ${timeframe}. High ${formatCurrencyValue(seriesState?.periodHighUsd ?? null, 'USD')}, Low ${formatCurrencyValue(seriesState?.periodLowUsd ?? null, 'USD')}. Use Left and Right arrow keys to inspect points.`
              }
              onKeyDown={handleChartKeyDown}
              onPointerMove={(e) => updateInspectionFromClientX(e.clientX)}
              onPointerDown={(e) => updateInspectionFromClientX(e.clientX)}
              onPointerLeave={() => setHoveredIdx(null)}
              className="h-[225px] w-full cursor-crosshair touch-pan-y overflow-visible rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7] sm:h-[250px]"
            >
              <defs>
                <linearGradient id={`${chartId}-area`} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={singleGeom?.strokeHex ?? '#A855F7'}
                    stopOpacity="0.22"
                  />
                  <stop
                    offset="100%"
                    stopColor={singleGeom?.strokeHex ?? '#A855F7'}
                    stopOpacity="0.0"
                  />
                </linearGradient>
              </defs>

              {/* Gridlines & Y-Axis Ticks */}
              {(isCompareMode ? compareGeom?.yTicks : singleGeom?.yTicks)?.map(
                (tick, idx) => (
                  <g key={idx}>
                    <line
                      x1={PAD_LEFT}
                      x2={CHART_WIDTH - PAD_RIGHT}
                      y1={tick.y}
                      y2={tick.y}
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={PAD_LEFT - 8}
                      y={tick.y + 3.5}
                      textAnchor="end"
                      fill="#777484"
                      fontSize="10"
                      fontFamily="var(--font-mono), ui-monospace, monospace"
                    >
                      {isCompareMode
                        ? `${tick.value >= 0 ? '+' : ''}${tick.value.toFixed(1)}%`
                        : formatAxisPrice(tick.value)}
                    </text>
                  </g>
                )
              )}

              {/* X-Axis Timestamps */}
              {(isCompareMode ? compareGeom?.xTicks : singleGeom?.xTicks)?.map(
                (tick, idx) => (
                  <text
                    key={idx}
                    x={tick.x}
                    y={CHART_HEIGHT - 10}
                    textAnchor={
                      idx === 0 ? 'start' : idx === 3 ? 'end' : 'middle'
                    }
                    fill="#777484"
                    fontSize="10"
                    fontFamily="var(--font-mono), ui-monospace, monospace"
                  >
                    {tick.label}
                  </text>
                )
              )}

              {/* Single-Asset Area & Price Line OR Multi-Asset Comparison Lines */}
              {!isCompareMode && singleGeom ? (
                <>
                  <path d={singleGeom.areaPath} fill={`url(#${chartId}-area)`} />
                  <path
                    d={singleGeom.linePath}
                    fill="none"
                    stroke={singleGeom.strokeHex}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  {inspectedSingle && (
                    <>
                      <line
                        x1={inspectedSingle.x}
                        x2={inspectedSingle.x}
                        y1={PAD_TOP}
                        y2={PAD_TOP + PLOT_H}
                        stroke="rgba(232,232,240,0.28)"
                        strokeDasharray="3 3"
                      />
                      <circle
                        cx={inspectedSingle.x}
                        cy={inspectedSingle.y}
                        r={5}
                        fill="#05040A"
                        stroke={singleGeom.strokeHex}
                        strokeWidth={2.5}
                      />
                    </>
                  )}
                </>
              ) : isCompareMode && compareGeom ? (
                <>
                  <line
                    x1={PAD_LEFT}
                    x2={CHART_WIDTH - PAD_RIGHT}
                    y1={compareGeom.zeroY}
                    y2={compareGeom.zeroY}
                    stroke="rgba(255,255,255,0.18)"
                  />
                  {compareGeom.mappedSeries.map((s) => (
                    <path
                      key={s.symbol}
                      d={s.path}
                      fill="none"
                      stroke={s.color}
                      strokeWidth="2.1"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  ))}
                  {inspectedCompareTimestamp !== null &&
                    compareGeom.mappedSeries[0]?.coords[resolvedInspectIndex] && (
                      <line
                        x1={
                          compareGeom.mappedSeries[0].coords[resolvedInspectIndex].x
                        }
                        x2={
                          compareGeom.mappedSeries[0].coords[resolvedInspectIndex].x
                        }
                        y1={PAD_TOP}
                        y2={PAD_TOP + PLOT_H}
                        stroke="rgba(232,232,240,0.28)"
                        strokeDasharray="3 3"
                      />
                    )}
                </>
              ) : null}
            </svg>

            {/* Period Summary Strip */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs text-[#8D899E]">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono-tabular">
                <span>
                  {timeframe} High:{' '}
                  <strong className="font-semibold text-white">
                    {formatCurrencyValue(seriesState?.periodHighUsd ?? null, 'USD')}
                  </strong>
                </span>
                <span>
                  {timeframe} Low:{' '}
                  <strong className="font-semibold text-white">
                    {formatCurrencyValue(seriesState?.periodLowUsd ?? null, 'USD')}
                  </strong>
                </span>
                <span>
                  Samples:{' '}
                  <strong className="font-semibold text-[#D6D3E3]">
                    {points.length}
                  </strong>
                </span>
              </div>
              <span className="text-[11px] text-[#777484]">
                Hover, drag, or use ←/→ arrow keys to inspect observed points
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
