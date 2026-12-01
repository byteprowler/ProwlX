import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Info, ShieldAlert } from 'lucide-react';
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
import {
  CryptoAssetCombobox,
  CurrencyAmountInput,
  ErrorState,
  Field,
  NetworkSelect,
  SegmentedControl,
  TextInput,
} from '@/src/components/ui';
import {
  AssetNameTransition,
  DirectionalText,
  FinancialNumber,
} from '@/src/components/typography';

const TOKEN_LIST = BUSINESS_CONFIG.cryptoAssets.map((a) => a.symbol);

interface ExchangeTerminalProps {
  market: MarketFeedState;
  initialAsset?: CryptoSymbol;
  initialDirection?: ExchangeDirection;
}

const DIRECTION_OPTIONS: Array<{ value: ExchangeDirection; label: string }> = [
  { value: 'sell', label: 'Sell Crypto' },
  { value: 'buy', label: 'Buy Crypto' },
];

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
    <div className="pointer-events-auto rounded-3xl bg-[#0B0A10]/88 p-6 shadow-2xl ring-1 ring-white/5 sm:p-8">
      {/* Header + Buy/Sell Control */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-medium text-[#A855F7]">
            NGN Settlement Desk · <DirectionalText text={directionDescriptor} />
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-white">
            <DirectionalText
              text={exchangeDirection === 'sell' ? 'Sell' : 'Buy'}
              direction={exchangeDirection === 'sell' ? 'up' : 'down'}
            />{' '}
            <AssetNameTransition
              assetKey={selectedAsset}
              orderIndex={TOKEN_LIST.indexOf(selectedAsset)}
            >
              {assetConfig.name}
            </AssetNameTransition>
          </h2>
        </div>

        <SegmentedControl<ExchangeDirection>
          value={exchangeDirection}
          onChange={(mode) => {
            setExchangeDirection(mode);
            setError(null);
          }}
          options={DIRECTION_OPTIONS}
          ariaLabel="Exchange direction"
          tone="moonlight"
          layoutId="exchange-direction-pill"
        />
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6" noValidate>
        {/* Bespoke Asset Combobox & Compatible Network Select */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Cryptocurrency"
            htmlFor="prowlx-exchange-asset"
            optionalTag="3D Sync"
          >
            <CryptoAssetCombobox
              id="prowlx-exchange-asset"
              value={selectedAsset}
              onChange={(sym) => {
                setSelectedAsset(sym);
                setError(null);
              }}
              ariaLabel="Cryptocurrency asset"
              mobileBottomSheet={false}
            />
          </Field>

          <Field
            label="Compatible Blockchain Network"
            htmlFor="prowlx-exchange-network"
            optionalTag={`${compatibleNetworks.length} rail${compatibleNetworks.length === 1 ? '' : 's'}`}
          >
            <NetworkSelect
              id="prowlx-exchange-network"
              asset={selectedAsset}
              value={network}
              onChange={setNetwork}
              ariaLabel="Compatible blockchain network"
            />
          </Field>
        </div>

        {/* Amount & Indicative Valuation Inputs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CurrencyAmountInput
            id="prowlx-crypto-amount"
            label={`${exchangeDirection === 'sell' ? 'You send' : 'You receive'} (${selectedAsset})`}
            assetCode={selectedAsset}
            assetAccentClass="text-[#C084FC]"
            state={cryptoFieldInvalid ? 'error' : cryptoFieldValid ? 'success' : 'default'}
            statusLabel={cryptoFieldInvalid ? 'Check range' : cryptoFieldValid ? 'Valid' : undefined}
            aria-invalid={cryptoFieldInvalid}
            aria-describedby={error ? 'prowlx-crypto-error' : undefined}
            value={cryptoAmount}
            onValueChange={handleCryptoChange}
            placeholder={`e.g. ${assetConfig.minAmount}`}
            footerText={`Range: ${assetConfig.minAmount} – ${assetConfig.maxAmount} ${selectedAsset}`}
          />

          <CurrencyAmountInput
            id="prowlx-ngn-reference"
            label={
              p2p.freshness === 'manual'
                ? 'Manual operator NGN reference'
                : 'Indicative NGN settlement'
            }
            assetCode="NGN"
            assetAccentClass="text-[#D4AF37]"
            disabled={!canComputeNgn}
            loading={p2pLoading}
            value={canComputeNgn ? ngnInput : ''}
            onValueChange={handleNgnChange}
            placeholder={
              p2pLoading
                ? 'Checking P2P rates…'
                : canComputeNgn
                  ? '0'
                  : 'Request a live quote'
            }
            footerText={
              <>
                {spotUsdtUnit !== null
                  ? `${formatCurrencyValue(spotUsdtUnit, 'USDT')} · ${market.spotSourceLabel}${
                      market.isStale ? ' (Stale)' : ''
                    }`
                  : 'Spot feed unavailable'}
                {p2p.available
                  ? ` · ${p2p.sourceLabel}`
                  : ' · Request a live quote'}
              </>
            }
          />
        </div>

        {/* Optional Note */}
        <Field
          label="Note for the operator"
          optionalTag="Optional"
          htmlFor="prowlx-order-note"
        >
          <TextInput
            id="prowlx-order-note"
            type="text"
            maxLength={140}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            clearable
            onClear={() => setNotes('')}
            placeholder="Timing or settlement preference"
          />
        </Field>

        {/* Indicative Quote Engine Breakdown */}
        <div className="space-y-2 rounded-2xl bg-[#05040A]/70 p-4 text-xs ring-1 ring-white/5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#8D899E]">
              Spot Valuation (
              <FinancialNumber
                value={
                  indicativeUsdtValuation !== null
                    ? formatCurrencyValue(indicativeUsdtValuation, 'USDT')
                    : 'Unavailable'
                }
              />
              )
            </span>
            {quote.valid && quote.indicativeNgnSettlement !== null ? (
              <span className="font-mono-tabular font-semibold text-[#C084FC]">
                <FinancialNumber
                  value={formatCurrencyValue(quote.indicativeNgnSettlement, 'NGN')}
                />
              </span>
            ) : (
              <span className="font-medium text-[#D4AF37]">Request a live quote</span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9A96AA]">
            <span>
              USDT/NGN Reference:{' '}
              {p2p.available ? (
                <FinancialNumber
                  value={
                    quote.direction === 'buy'
                      ? `Customer Buy (${formatCurrencyValue(
                          p2p.merchantSellUsdtNgn,
                          'NGN'
                        )})`
                      : `Customer Sell (${formatCurrencyValue(
                          p2p.merchantBuyUsdtNgn,
                          'NGN'
                        )})`
                  }
                />
              ) : (
                'Request a live quote'
              )}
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

        {error && <ErrorState id="prowlx-crypto-error" message={error} />}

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
