import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Info,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { motion } from 'motion/react';
import { MOTION_TOKENS } from '@/src/animation/motionTokens';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import {
  BUSINESS_CONFIG,
  getAssetConfig,
  getNetworksForAsset,
} from '@/src/config/business';
import {
  formatCurrencyValue,
  formatTimestamp,
} from '@/src/services/marketData';
import {
  calculateCryptoAmountFromNgn,
  calculateExchangeQuote,
} from '@/src/services/exchangeQuoteService';
import {
  buildCryptoQuoteMessage,
  buildWhatsAppDispatch,
} from '@/src/services/whatsapp';
import { useP2PRates } from '@/src/hooks/useP2PRates';
import {
  CryptoSymbol,
  ExchangeDirection,
  MarketFeedState,
  NetworkId,
  WhatsAppDispatchResult,
} from '@/src/types';
import { QuotePreviewModal } from '@/src/components/common/QuotePreviewModal';
import { MagneticButton } from '@/src/components/common/MagneticButton';
import { useExperience } from '@/src/context/ExperienceContext';

interface ExchangeTerminalProps {
  market: MarketFeedState;
  initialAsset?: CryptoSymbol;
  initialDirection?: ExchangeDirection;
}

export const ExchangeTerminal: React.FC<ExchangeTerminalProps> = ({
  market,
  initialAsset,
  initialDirection,
}) => {
  const {
    selectedAsset,
    setSelectedAsset,
    exchangeDirection,
    setExchangeDirection,
    exchangeDraftRef,
  } = useExperience();

  const reducedMotion = useReducedMotion();
  const { p2p, p2pLoading } = useP2PRates();

  useEffect(() => {
    if (initialAsset) setSelectedAsset(initialAsset);
  }, [initialAsset, setSelectedAsset]);

  useEffect(() => {
    if (initialDirection) setExchangeDirection(initialDirection);
  }, [initialDirection, setExchangeDirection]);

  const compatibleNetworks = useMemo(
    () => getNetworksForAsset(selectedAsset),
    [selectedAsset]
  );

  const [network, setNetwork] = useState<NetworkId>(() => {
    const draftNet = exchangeDraftRef.current.network;
    if (draftNet && compatibleNetworks.some((n) => n.id === draftNet)) {
      return draftNet;
    }
    return compatibleNetworks[0]?.id ?? 'trc20';
  });
  const [cryptoAmount, setCryptoAmount] = useState<string>(
    () => exchangeDraftRef.current.cryptoAmount
  );
  const [ngnInput, setNgnInput] = useState<string>(
    () => exchangeDraftRef.current.ngnInput
  );
  const [lastEditedField, setLastEditedField] = useState<'crypto' | 'ngn'>(
    () => exchangeDraftRef.current.lastEditedField
  );
  const [notes, setNotes] = useState<string>(() => exchangeDraftRef.current.notes);
  const [error, setError] = useState<string | null>(null);
  const [modalDispatch, setModalDispatch] = useState<WhatsAppDispatchResult | null>(
    null
  );

  useEffect(() => {
    exchangeDraftRef.current = {
      network,
      cryptoAmount,
      ngnInput,
      lastEditedField,
      notes,
    };
  }, [network, cryptoAmount, ngnInput, lastEditedField, notes, exchangeDraftRef]);

  const assetConfig = useMemo(() => getAssetConfig(selectedAsset), [selectedAsset]);
  const marketEntry = market.prices[selectedAsset];
  const parsedCryptoAmount = Number.parseFloat(cryptoAmount);

  const quote = useMemo(
    () =>
      calculateExchangeQuote({
        direction: exchangeDirection,
        asset: selectedAsset,
        cryptoAmount: parsedCryptoAmount,
        marketEntry,
        usdtUsdRate: market.usdtUsdRate,
        p2p,
      }),
    [
      exchangeDirection,
      selectedAsset,
      parsedCryptoAmount,
      marketEntry,
      market.usdtUsdRate,
      p2p,
    ]
  );

  const canComputeNgn = p2p.available && quote.spotPriceUsdt !== null;

  useEffect(() => {
    const valid = compatibleNetworks.some((n) => n.id === network);
    if (!valid && compatibleNetworks[0]) {
      setNetwork(compatibleNetworks[0].id);
    }
  }, [compatibleNetworks, network]);

  useEffect(() => {
    if (!canComputeNgn) {
      if (lastEditedField === 'crypto') {
        setNgnInput('');
      }
      return;
    }
    if (lastEditedField === 'crypto') {
      if (quote.valid && quote.indicativeNgnSettlement !== null) {
        setNgnInput(String(quote.indicativeNgnSettlement));
      } else {
        setNgnInput('');
      }
    }
  }, [canComputeNgn, lastEditedField, quote.valid, quote.indicativeNgnSettlement]);

  const handleCryptoChange = (val: string) => {
    setError(null);
    setLastEditedField('crypto');
    setCryptoAmount(val);
  };

  const handleNgnChange = (val: string) => {
    setError(null);
    setLastEditedField('ngn');
    setNgnInput(val);
    if (!canComputeNgn) return;

    const parsedNgn = Number.parseFloat(val);
    const computedCrypto = calculateCryptoAmountFromNgn(
      parsedNgn,
      exchangeDirection,
      selectedAsset,
      marketEntry,
      market.usdtUsdRate,
      p2p
    );
    if (computedCrypto !== null) {
      setCryptoAmount(computedCrypto.toFixed(assetConfig.decimals));
    } else {
      setCryptoAmount('');
    }
  };

  const spotUsdtUnit =
    selectedAsset === 'USDT'
      ? 1
      : marketEntry?.priceUsdt ??
        (marketEntry?.priceUsd && market.usdtUsdRate
          ? marketEntry.priceUsd / market.usdtUsdRate
          : null);

  const indicativeUsdtValuation =
    quote.grossUsdtValuation ??
    (spotUsdtUnit !== null &&
    Number.isFinite(parsedCryptoAmount) &&
    parsedCryptoAmount > 0
      ? parsedCryptoAmount * spotUsdtUnit
      : null);

  const directionDescriptor =
    exchangeDirection === 'sell'
      ? `Selling ${selectedAsset} to ProwlX`
      : `Buying ${selectedAsset} from ProwlX`;

  const hasAmountInput = cryptoAmount.trim().length > 0;
  const amountWithinBounds =
    Number.isFinite(parsedCryptoAmount) &&
    parsedCryptoAmount >= assetConfig.minAmount &&
    parsedCryptoAmount <= assetConfig.maxAmount;
  const cryptoFieldInvalid = Boolean(error) || (hasAmountInput && !amountWithinBounds);
  const cryptoFieldValid = hasAmountInput && amountWithinBounds && !error;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(parsedCryptoAmount) || parsedCryptoAmount <= 0) {
      setError('Enter a valid cryptocurrency amount greater than zero.');
      return;
    }
    if (parsedCryptoAmount < assetConfig.minAmount) {
      setError(
        `Minimum standard request for ${assetConfig.symbol} is ${assetConfig.minAmount} ${assetConfig.symbol}.`
      );
      return;
    }
    if (parsedCryptoAmount > assetConfig.maxAmount) {
      setError(
        `Standard desk limit for ${assetConfig.symbol} is ${assetConfig.maxAmount} ${assetConfig.symbol}. Contact the operator directly for larger block quotes.`
      );
      return;
    }

    const message = buildCryptoQuoteMessage({
      direction: exchangeDirection,
      asset: selectedAsset,
      network,
      cryptoAmount: cryptoAmount.trim(),
      estimatedNgn: quote.valid ? quote.indicativeNgnSettlement : null,
      estimatedUsdt: indicativeUsdtValuation,
      quoteSourceLabel: quote.valid ? quote.p2pSourceLabel : undefined,
      notes,
    });

    setModalDispatch(buildWhatsAppDispatch(message));
  };

  return (
    <div className="pointer-events-auto rounded-3xl bg-[#0B0A10]/88 p-6 shadow-2xl sm:p-8">
      {/* Header + Buy/Sell Control */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <p className="text-xs font-medium text-[#A855F7]">
            NGN Settlement Desk · {directionDescriptor}
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-white">
            {exchangeDirection === 'sell' ? 'Sell' : 'Buy'} {assetConfig.name}
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Exchange direction"
          className="inline-flex rounded-full bg-[#05040A] p-1"
        >
          {(['sell', 'buy'] as ExchangeDirection[]).map((mode) => {
            const active = exchangeDirection === mode;
            return (
              <button
                key={mode}
                type="button"
                role="tab"
                data-cursor="cta"
                aria-selected={active}
                onClick={() => {
                  setExchangeDirection(mode);
                  setError(null);
                }}
                className={`relative min-h-[38px] rounded-full px-5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active ? 'text-[#05040A]' : 'text-[#8D899E] hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="exchange-direction-pill"
                    transition={{
                      duration: reducedMotion ? 0 : MOTION_TOKENS.duration.micro,
                      ease: MOTION_TOKENS.ease.predator,
                    }}
                    className="absolute inset-0 rounded-full bg-[#E8E8F0]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">
                  {mode === 'sell' ? 'Sell Crypto' : 'Buy Crypto'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6" noValidate>
        {/* Asset Selector */}
        <div>
          <div className="flex items-center justify-between text-xs text-[#8D899E]">
            <span>Cryptocurrency</span>
            <span>Select to inspect in 3D</span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {BUSINESS_CONFIG.cryptoAssets.map((item) => {
              const selected = selectedAsset === item.symbol;
              return (
                <button
                  key={item.symbol}
                  type="button"
                  data-cursor="cta"
                  data-cursor-label={item.symbol}
                  onClick={() => {
                    setSelectedAsset(item.symbol);
                    setError(null);
                  }}
                  className={`min-h-[40px] rounded-full px-4 py-2 font-heading text-xs font-semibold transition-all whitespace-nowrap ${
                    selected
                      ? 'bg-[#7C3AED] text-white shadow-lg shadow-[#7C3AED]/25'
                      : 'bg-[#05040A]/80 text-[#8D899E] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.symbol}
                </button>
              );
            })}
          </div>
        </div>

        {/* Compatible Network Selector */}
        <div>
          <div className="flex items-center justify-between text-xs text-[#8D899E]">
            <span>Compatible Blockchain Network</span>
            <span>
              {compatibleNetworks.length} rail{compatibleNetworks.length === 1 ? '' : 's'}
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {compatibleNetworks.map((net) => {
              const selected = network === net.id;
              return (
                <button
                  key={net.id}
                  type="button"
                  data-cursor="cta"
                  onClick={() => setNetwork(net.id)}
                  className={`min-h-[38px] rounded-full px-3.5 py-1.5 font-mono-tabular text-xs font-medium transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-[#D4AF37] text-[#05040A] font-semibold'
                      : 'bg-[#05040A]/80 text-[#8D899E] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {net.shortLabel}
                  <span className="ml-1.5 hidden opacity-75 sm:inline">
                    · {net.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Amount & Indicative Valuation Inputs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div
            className={`rounded-2xl bg-[#05040A]/90 p-4 transition-all duration-150 ${
              cryptoFieldInvalid
                ? 'ring-1 ring-[#F59E0B]/80'
                : cryptoFieldValid
                  ? 'ring-1 ring-[#34D399]/35 focus-within:ring-[#A855F7]'
                  : 'ring-1 ring-white/5 hover:ring-white/15 focus-within:ring-[#A855F7]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="prowlx-crypto-amount"
                className="block text-xs text-[#8D899E]"
              >
                {exchangeDirection === 'sell' ? 'You send' : 'You receive'} ({selectedAsset})
              </label>
              {cryptoFieldInvalid ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F59E0B]">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Check range</span>
                </span>
              ) : cryptoFieldValid ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#34D399]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Valid</span>
                </span>
              ) : null}
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <input
                id="prowlx-crypto-amount"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                aria-invalid={cryptoFieldInvalid}
                aria-describedby={error ? 'prowlx-crypto-error' : undefined}
                value={cryptoAmount}
                onChange={(e) => handleCryptoChange(e.target.value)}
                placeholder={`e.g. ${assetConfig.minAmount}`}
                className="w-full bg-transparent font-mono-tabular text-2xl font-semibold text-white placeholder:text-white/25 focus:outline-none"
              />
              <span className="font-heading text-xs font-semibold text-[#C084FC] shrink-0">
                {selectedAsset}
              </span>
            </div>
            <p className="mt-2 font-mono-tabular text-[11px] text-[#777484]">
              Range: {assetConfig.minAmount} – {assetConfig.maxAmount} {selectedAsset}
            </p>
          </div>

          <div
            data-cursor={canComputeNgn ? 'native-form' : 'disabled'}
            data-cursor-label={
              canComputeNgn ? undefined : p2pLoading ? 'Checking rates' : 'Unavailable'
            }
            className={`rounded-2xl bg-[#05040A]/90 p-4 transition-all duration-150 ${
              canComputeNgn
                ? 'ring-1 ring-white/5 hover:ring-white/15 focus-within:ring-[#D4AF37]'
                : 'ring-1 ring-white/5 opacity-90'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="prowlx-ngn-reference"
                className="block text-xs text-[#8D899E]"
              >
                {p2p.freshness === 'manual'
                  ? 'Manual operator NGN reference'
                  : 'Indicative NGN settlement'}
              </label>
              {p2pLoading && (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin text-[#D4AF37]"
                  aria-label="Loading P2P reference rate"
                />
              )}
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <input
                id="prowlx-ngn-reference"
                type="number"
                inputMode="decimal"
                step="any"
                min="0"
                disabled={!canComputeNgn}
                data-cursor={canComputeNgn ? 'native-form' : 'disabled'}
                data-cursor-label={
                  canComputeNgn ? undefined : p2pLoading ? 'Checking rates' : 'Unavailable'
                }
                value={canComputeNgn ? ngnInput : ''}
                onChange={(e) => handleNgnChange(e.target.value)}
                placeholder={
                  p2pLoading
                    ? 'Checking P2P rates…'
                    : canComputeNgn
                      ? '0'
                      : 'Request a live quote'
                }
                className="w-full bg-transparent font-mono-tabular text-2xl font-semibold text-white placeholder:text-sm placeholder:text-[#D4AF37]/90 focus:outline-none disabled:cursor-not-allowed disabled:opacity-75"
              />
              <span className="font-heading text-xs font-semibold text-[#D4AF37] shrink-0">
                NGN
              </span>
            </div>
            <p className="mt-2 font-mono-tabular text-[11px] text-[#777484]">
              {spotUsdtUnit !== null
                ? `${formatCurrencyValue(spotUsdtUnit, 'USDT')} · ${market.spotSourceLabel}${
                    market.isStale ? ' (Stale)' : ''
                  }`
                : 'Spot feed unavailable'}
              {p2p.available
                ? ` · ${p2p.sourceLabel}`
                : ' · Request a live quote'}
            </p>
          </div>
        </div>

        {/* Optional Note */}
        <div>
          <label
            htmlFor="prowlx-order-note"
            className="block text-xs text-[#8D899E]"
          >
            Optional note for the operator
          </label>
          <input
            id="prowlx-order-note"
            type="text"
            maxLength={140}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Timing or settlement preference"
            className="mt-2 w-full rounded-xl bg-[#05040A]/90 px-4 py-3 text-sm text-white ring-1 ring-white/5 placeholder:text-[#777484]/70 transition-all hover:ring-white/15 focus:outline-none focus:ring-1 focus:ring-[#A855F7]"
          />
        </div>

        {/* Indicative Quote Engine Breakdown */}
        <div className="space-y-2 rounded-2xl bg-[#05040A]/70 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#8D899E]">
              Spot Valuation (
              {indicativeUsdtValuation !== null
                ? formatCurrencyValue(indicativeUsdtValuation, 'USDT')
                : 'Unavailable'}
              )
            </span>
            {quote.valid && quote.indicativeNgnSettlement !== null ? (
              <span className="font-mono-tabular font-semibold text-[#C084FC]">
                {formatCurrencyValue(quote.indicativeNgnSettlement, 'NGN')}
              </span>
            ) : (
              <span className="font-medium text-[#D4AF37]">Request a live quote</span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9A96AA]">
            <span>
              USDT/NGN Reference:{' '}
              {p2p.available
                ? quote.direction === 'buy'
                  ? `Customer Buy (${formatCurrencyValue(
                      p2p.merchantSellUsdtNgn,
                      'NGN'
                    )})`
                  : `Customer Sell (${formatCurrencyValue(
                      p2p.merchantBuyUsdtNgn,
                      'NGN'
                    )})`
                : 'Request a live quote'}
            </span>
            <span className="font-mono-tabular">
              {p2p.sourceLabel} · {p2p.freshness}
              {p2p.lastUpdated ? ` · ${formatTimestamp(p2p.lastUpdated)}` : ''}
            </span>
          </div>

          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-[#777484]">
            <Info className="mt-0.5 h-3.5 w-3.5 text-[#A855F7] shrink-0" aria-hidden="true" />
            <span>{BUSINESS_CONFIG.policies.indicativeRateDisclaimer}</span>
          </p>
        </div>

        {error && (
          <div
            id="prowlx-crypto-error"
            role="alert"
            className="flex items-start gap-2.5 rounded-xl bg-[#D4AF37]/15 px-4 py-3 text-xs text-[#F3E5AB] ring-1 ring-[#D4AF37]/30"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 text-[#D4AF37] shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-[11px] text-[#777484]">
            <ShieldAlert className="h-3.5 w-3.5 text-[#D4AF37] shrink-0" aria-hidden="true" />
            <span>Never share seed phrases or bank PINs.</span>
          </p>

          <MagneticButton
            type="submit"
            cursorMode="cta"
            cursorLabel="Quote"
            className="group inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full bg-[#E8E8F0] px-7 py-3 text-sm font-semibold text-[#05040A] transition-colors hover:bg-white whitespace-nowrap shrink-0"
          >
            <span>Request WhatsApp Quote</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </MagneticButton>
        </div>
      </form>

      <QuotePreviewModal
        open={modalDispatch !== null}
        title={`${exchangeDirection === 'sell' ? 'Sell' : 'Buy'} ${selectedAsset} via ${
          BUSINESS_CONFIG.networks[network]?.shortLabel ?? network
        }`}
        dispatch={modalDispatch}
        onClose={() => setModalDispatch(null)}
      />
    </div>
  );
};
