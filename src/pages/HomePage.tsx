import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FlipHorizontal2,
  RefreshCw,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useExperience } from '@/src/context/ExperienceContext';
import { evaluateScrollChoreography } from '@/src/three/director/scrollChoreography';
import { SceneId } from '@/src/three/director/types';
import {
  BUSINESS_CONFIG,
  getAssetConfig,
  getNetworksForAsset,
} from '@/src/config/business';
import { SHOW_DEVELOPMENT_INSPECTION_CONTROLS } from '@/src/config/devFlags';
import { formatCurrencyValue } from '@/src/services/marketData';
import { MarketTicker } from '@/src/components/market/MarketTicker';
import { MagneticButton, MagneticLink } from '@/src/components/common/MagneticButton';
import { StageGestureSurface } from '@/src/components/common/StageGestureSurface';
import { ExchangeTerminal } from '@/src/features/exchange/ExchangeTerminal';
import { GiftCardConfigPanel } from '@/src/features/giftcards/GiftCardConfigPanel';
import { TransactionJourney } from '@/src/features/journey/TransactionJourney';
import { CryptoSymbol, MarketFeedState } from '@/src/types';
import { MOTION_TOKENS } from '@/src/animation/motionTokens';
import { Tooltip } from '@/src/components/ui';
import {
  AnimatedLabel,
  AssetNameTransition,
  DirectionalText,
  FinancialNumber,
  HeroKineticHeadline,
  KineticHeading,
} from '@/src/components/typography';

interface HomePageProps {
  market: MarketFeedState;
  onRefreshMarket: () => void;
}

const TOKEN_LIST = BUSINESS_CONFIG.cryptoAssets.map((a) => a.symbol);
const CARD_LIST = BUSINESS_CONFIG.giftCards.map((c) => c.id);

function toOnscreenNdcRect(rect: DOMRect) {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  if (rect.bottom < -32 || rect.top > h + 32 || rect.right < 0 || rect.left > w) {
    return null;
  }
  return {
    minX: (rect.left / w) * 2 - 1,
    maxX: (rect.right / w) * 2 - 1,
    minY: -((rect.bottom / h) * 2 - 1),
    maxY: -((rect.top / h) * 2 - 1),
  };
}

export const HomePage: React.FC<HomePageProps> = ({
  market,
  onRefreshMarket,
}) => {
  const {
    setStage,
    registerSectionElement,
    sectionElementsRef,
    pathnameRef,
    choreographyRef,
    selectedAsset,
    setSelectedAsset,
    setExchangeDirection,
    selectedCardId,
    setSelectedCardId,
    cardFlipped,
    setCardFlipped,
    setProtectedZone,
    heroActionFocusRef,
    nudgeTokenRotation,
    nudgeCardRotation,
    resetTokenOrientation,
    resetCardOrientation,
  } = useExperience();

  const heroRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const heroDescRef = useRef<HTMLParagraphElement>(null);
  const heroCtaRef = useRef<HTMLDivElement>(null);
  const heroTickerRef = useRef<HTMLDivElement>(null);
  const tokensRef = useRef<HTMLElement>(null);
  const tokensHeadingRef = useRef<HTMLDivElement>(null);
  const exchangeRef = useRef<HTMLElement>(null);
  const exchangeHeadingRef = useRef<HTMLDivElement>(null);
  const giftcardsRef = useRef<HTMLElement>(null);
  const giftcardsHeadingRef = useRef<HTMLDivElement>(null);
  const marketsRef = useRef<HTMLElement>(null);
  const contactRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const pairs: Array<[SceneId, HTMLElement | null]> = [
      ['hero', heroRef.current],
      ['tokens', tokensRef.current],
      ['exchange', exchangeRef.current],
      ['giftcards', giftcardsRef.current],
      ['markets', marketsRef.current],
      ['contact', contactRef.current],
    ];

    pairs.forEach(([id, el]) => {
      registerSectionElement(id, el);
    });

    const syncProtectedZones = () => {
      const compact = window.innerWidth < 1024;
      setProtectedZone(
        'hero-headline',
        headlineRef.current
          ? toOnscreenNdcRect(headlineRef.current.getBoundingClientRect())
          : null
      );
      setProtectedZone(
        'hero-desc',
        heroDescRef.current
          ? toOnscreenNdcRect(heroDescRef.current.getBoundingClientRect())
          : null
      );
      setProtectedZone(
        'hero-cta',
        heroCtaRef.current
          ? toOnscreenNdcRect(heroCtaRef.current.getBoundingClientRect())
          : null
      );
      setProtectedZone(
        'hero-ticker',
        heroTickerRef.current
          ? toOnscreenNdcRect(heroTickerRef.current.getBoundingClientRect())
          : null
      );

      if (compact) {
        setProtectedZone(
          'tokens-heading',
          tokensHeadingRef.current
            ? toOnscreenNdcRect(tokensHeadingRef.current.getBoundingClientRect())
            : null
        );
        setProtectedZone(
          'exchange-heading',
          exchangeHeadingRef.current
            ? toOnscreenNdcRect(exchangeHeadingRef.current.getBoundingClientRect())
            : null
        );
        setProtectedZone(
          'giftcards-heading',
          giftcardsHeadingRef.current
            ? toOnscreenNdcRect(giftcardsHeadingRef.current.getBoundingClientRect())
            : null
        );
      } else {
        setProtectedZone('tokens-heading', null);
        setProtectedZone('exchange-heading', null);
        setProtectedZone('giftcards-heading', null);
      }
    };

    const syncInitialStage = () => {
      const initial = evaluateScrollChoreography({
        pathname: pathnameRef.current,
        sectionElements: sectionElementsRef.current,
        prevScrollY: window.scrollY,
        prevDirection: 'idle',
      });
      choreographyRef.current = initial;
      setStage(initial.primaryScene);
    };

    syncProtectedZones();
    syncInitialStage();
    window.addEventListener('resize', syncProtectedZones, { passive: true });
    window.addEventListener('scroll', syncProtectedZones, { passive: true });

    return () => {
      pairs.forEach(([id]) => {
        registerSectionElement(id, null);
      });
      window.removeEventListener('resize', syncProtectedZones);
      window.removeEventListener('scroll', syncProtectedZones);
      setProtectedZone('hero-headline', null);
      setProtectedZone('hero-desc', null);
      setProtectedZone('hero-cta', null);
      setProtectedZone('hero-ticker', null);
      setProtectedZone('tokens-heading', null);
      setProtectedZone('exchange-heading', null);
      setProtectedZone('giftcards-heading', null);
    };
  }, [
    registerSectionElement,
    sectionElementsRef,
    pathnameRef,
    choreographyRef,
    setStage,
    setProtectedZone,
  ]);

  const activeConfig = getAssetConfig(selectedAsset);
  const activeNetworks = getNetworksForAsset(selectedAsset);
  const activeMarket = market.prices[selectedAsset];

  const cycleToken = (dir: -1 | 1) => {
    const idx = TOKEN_LIST.indexOf(selectedAsset);
    const nextIdx = (idx + dir + TOKEN_LIST.length) % TOKEN_LIST.length;
    setSelectedAsset(TOKEN_LIST[nextIdx]);
    resetTokenOrientation();
  };

  const cycleCard = (dir: -1 | 1) => {
    const idx = Math.max(0, CARD_LIST.indexOf(selectedCardId));
    const nextIdx = (idx + dir + CARD_LIST.length) % CARD_LIST.length;
    setSelectedCardId(CARD_LIST[nextIdx]);
    resetCardOrientation();
  };

  const scrollToSection = (ref: React.RefObject<HTMLElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="relative w-full max-w-full">
      {/* ACT I: HERO — FULL-VIEWPORT SPATIAL UNIVERSE + EXPANSIVE TYPOGRAPHY + INDEPENDENT CTA PLACEMENT */}
      <section
        id="universe"
        ref={heroRef}
        className="relative flex min-h-[100svh] flex-col justify-between px-4 pb-6 pt-24 sm:px-8 sm:pb-8 sm:pt-28 lg:px-12"
      >
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center">
          <div className="relative max-w-5xl">
            <AnimatedLabel
              trigger="mount"
              direction="left"
              className="text-[11px] font-medium tracking-[0.18em] text-[#C084FC] sm:text-xs sm:tracking-[0.22em]"
            >
              CRYPTOCURRENCY &amp; DIGITAL GIFT CARDS
            </AnimatedLabel>

            <HeroKineticHeadline ref={headlineRef} />
          </div>
        </div>

        {/* Lower Spatial Band: Supporting Description Left + Independent Pill CTAs Right */}
        <div className="mx-auto mt-8 w-full max-w-[1440px] space-y-5 sm:mt-10 sm:space-y-6">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-6">
            <p
              ref={heroDescRef}
              className="pointer-events-auto max-w-md text-sm leading-relaxed text-[#D0CCE0] sm:text-base drop-shadow-[0_2px_16px_rgba(3,3,5,0.9)]"
            >
              Buy crypto. Sell crypto. Shop gift cards.
            </p>

            {/* Visually invisible positioning wrapper — two completely independent floating CTA pills */}
            <motion.div
              ref={heroCtaRef}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: MOTION_TOKENS.ease.predator }}
              className="pointer-events-auto flex flex-wrap items-center gap-3 md:justify-end"
            >
              <MagneticButton
                type="button"
                strength={0.18}
                cursorMode="cta"
                cursorLabel="Explore"
                onMouseEnter={() => {
                  heroActionFocusRef.current = 'crypto';
                }}
                onMouseLeave={() => {
                  if (heroActionFocusRef.current === 'crypto') {
                    heroActionFocusRef.current = null;
                  }
                }}
                onFocus={() => {
                  heroActionFocusRef.current = 'crypto';
                }}
                onBlur={() => {
                  if (heroActionFocusRef.current === 'crypto') {
                    heroActionFocusRef.current = null;
                  }
                }}
                onClick={() => {
                  heroActionFocusRef.current = null;
                  scrollToSection(tokensRef);
                }}
                className="group inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full bg-[#E8E8F0] px-6 py-3 text-sm font-semibold text-[#05040A] shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-all duration-200 hover:scale-[1.03] hover:bg-white active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05040A] whitespace-nowrap shrink-0 sm:px-7"
              >
                <span className="inline-block transition-transform duration-200 group-hover:translate-x-[1px]">
                  Start Trading
                </span>
                <ArrowDown
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5 group-focus-visible:translate-y-0.5"
                  aria-hidden="true"
                />
              </MagneticButton>

              <MagneticLink
                to="/gift-cards"
                strength={0.16}
                cursorMode="cta"
                cursorLabel="Gift Cards"
                onMouseEnter={() => {
                  heroActionFocusRef.current = 'giftcards';
                }}
                onMouseLeave={() => {
                  if (heroActionFocusRef.current === 'giftcards') {
                    heroActionFocusRef.current = null;
                  }
                }}
                onFocus={() => {
                  heroActionFocusRef.current = 'giftcards';
                }}
                onBlur={() => {
                  if (heroActionFocusRef.current === 'giftcards') {
                    heroActionFocusRef.current = null;
                  }
                }}
                onClick={() => {
                  heroActionFocusRef.current = null;
                }}
                className="group inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#0B0A10]/90 px-5 py-3 text-sm font-medium text-white shadow-[0_12px_32px_rgba(0,0,0,0.45)] ring-1 ring-white/10 transition-all duration-200 hover:scale-[1.02] hover:bg-[#161322] hover:ring-[#D4AF37]/40 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05040A] whitespace-nowrap shrink-0 sm:px-6"
              >
                <span className="inline-block transition-transform duration-200 group-hover:translate-x-[1px]">
                  Explore Gift Cards
                </span>
                <ArrowUpRight
                  className="h-4 w-4 text-[#D4AF37] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-focus-visible:translate-x-0.5 group-focus-visible:-translate-y-0.5"
                  aria-hidden="true"
                />
              </MagneticLink>
            </motion.div>
          </div>

          {/* Bottom Market Stream */}
          <div ref={heroTickerRef}>
            <MarketTicker
              market={market}
              onRefresh={onRefreshMarket}
              onSelectAsset={(asset: CryptoSymbol) => {
                setSelectedAsset(asset);
                resetTokenOrientation();
                scrollToSection(tokensRef);
              }}
            />
          </div>
        </div>
      </section>

      {/* ACT II: CRYPTOCURRENCY SELECTION */}
      <section
        id="tokens"
        ref={tokensRef}
        aria-label="Supported Cryptocurrencies"
        className="scroll-mt-24 relative flex min-h-[95vh] items-center px-4 py-16 sm:px-8 sm:py-24 lg:px-12"
      >
        <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Open Interactive Cryptocurrency Stage Left */}
          <StageGestureSurface
            target="token"
            onSwipe={cycleToken}
            ariaLabel={`Interactive preview for ${selectedAsset}`}
            className="min-h-[260px] sm:min-h-[320px] lg:min-h-[340px] lg:col-span-6 flex flex-col justify-end"
          >
            {SHOW_DEVELOPMENT_INSPECTION_CONTROLS && (
              <div className="pointer-events-auto inline-flex w-fit flex-wrap items-center gap-1 rounded-full bg-[#0B0A10]/88 px-2 py-1.5 text-xs text-[#A09CB0]">
                <button
                  type="button"
                  data-cursor="cta"
                  onClick={() => cycleToken(-1)}
                  aria-label="Previous token"
                  className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white/10 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <Tooltip content="Rotate left">
                  <button
                    type="button"
                    data-cursor="cta"
                    onClick={() => nudgeTokenRotation(-0.65)}
                    aria-label="Rotate token left"
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </Tooltip>
                <span className="px-2 font-mono-tabular text-white whitespace-nowrap">
                  <AssetNameTransition
                    assetKey={selectedAsset}
                    orderIndex={TOKEN_LIST.indexOf(selectedAsset)}
                  >
                    {selectedAsset}
                  </AssetNameTransition>{' '}
                  · Drag to inspect
                </span>
                <Tooltip content="Rotate right">
                  <button
                    type="button"
                    data-cursor="cta"
                    onClick={() => nudgeTokenRotation(0.65)}
                    aria-label="Rotate token right"
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </Tooltip>
                <button
                  type="button"
                  data-cursor="cta"
                  onClick={() => cycleToken(1)}
                  aria-label="Next token"
                  className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white/10 hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <Tooltip content="Reset orientation">
                  <button
                    type="button"
                    data-cursor="cta"
                    onClick={() => resetTokenOrientation()}
                    aria-label="Reset token orientation"
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </Tooltip>
              </div>
            )}
          </StageGestureSurface>

          {/* Cryptocurrency Details Panel Right */}
          <div ref={tokensHeadingRef} className="pointer-events-auto lg:col-span-6">
            <AnimatedLabel
              trigger="inView"
              direction="left"
              className="text-xs font-medium tracking-widest text-[#A855F7]"
            >
              01 · CRYPTOCURRENCY
            </AnimatedLabel>

            <h2 className="mt-3 font-display text-4xl font-bold text-white sm:text-6xl">
              <AssetNameTransition
                assetKey={selectedAsset}
                orderIndex={TOKEN_LIST.indexOf(selectedAsset)}
              >
                {activeConfig.name}{' '}
                <span className="text-[#D4AF37]">{activeConfig.symbol}</span>
              </AssetNameTransition>
            </h2>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#C4C0D4]">
              <AssetNameTransition
                assetKey={`${selectedAsset}-desc`}
                orderIndex={TOKEN_LIST.indexOf(selectedAsset)}
              >
                {activeConfig.description}
              </AssetNameTransition>
            </p>

            <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Choose cryptocurrency">
              {TOKEN_LIST.map((sym) => {
                const active = sym === selectedAsset;
                return (
                  <button
                    key={sym}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedAsset(sym);
                      resetTokenOrientation();
                    }}
                    className={`min-h-[40px] rounded-full px-4 py-2 font-heading text-xs font-semibold transition-all ${
                      active
                        ? 'bg-[#E8E8F0] text-[#05040A]'
                        : 'bg-[#0B0A10]/85 text-[#9A96AA] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {sym}
                  </button>
                );
              })}
            </div>

            <div className="mt-8 grid grid-cols-2 gap-6 border-y border-white/10 py-6 sm:grid-cols-3">
              <div>
                <p className="text-xs text-[#9A96AA]">Live USD Reference</p>
                <p className="mt-1 font-mono-tabular text-xl font-semibold text-white">
                  <FinancialNumber
                    value={
                      market.status === 'ready' || market.status === 'stale'
                        ? formatCurrencyValue(activeMarket?.priceUsd ?? null, 'USD')
                        : market.status === 'loading'
                          ? 'Loading…'
                          : 'Unavailable'
                    }
                  />
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9A96AA]">24h Movement</p>
                <p
                  className={`mt-1 font-mono-tabular text-xl font-semibold ${
                    typeof activeMarket?.change24h === 'number'
                      ? activeMarket.change24h >= 0
                        ? 'text-[#34D399]'
                        : 'text-[#F59E0B]'
                      : 'text-[#C084FC]'
                  }`}
                >
                  <FinancialNumber
                    direction={
                      typeof activeMarket?.change24h === 'number'
                        ? activeMarket.change24h >= 0
                          ? 'up'
                          : 'down'
                        : 'neutral'
                    }
                    value={
                      market.status === 'loading'
                        ? 'Loading…'
                        : typeof activeMarket?.change24h === 'number'
                          ? `${activeMarket.change24h >= 0 ? '▲' : '▼'} ${Math.abs(
                              activeMarket.change24h
                            ).toFixed(2)}%`
                          : 'Unavailable'
                    }
                  />
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="text-xs text-[#9A96AA]">Supported Networks</p>
                <p className="mt-1 font-mono-tabular text-sm font-medium text-[#D4AF37]">
                  <AssetNameTransition
                    assetKey={`${selectedAsset}-rails`}
                    orderIndex={TOKEN_LIST.indexOf(selectedAsset)}
                    axis="x"
                  >
                    {activeNetworks.map((n) => n.shortLabel).join(' · ')}
                  </AssetNameTransition>
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <MagneticButton
                type="button"
                cursorMode="cta"
                cursorLabel={`Sell ${selectedAsset}`}
                onClick={() => {
                  setExchangeDirection('sell');
                  scrollToSection(exchangeRef);
                }}
                className="group inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#7C3AED] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#6D28D9]"
              >
                <DirectionalText text={`Sell ${selectedAsset}`} />
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </MagneticButton>

              <MagneticButton
                type="button"
                cursorMode="cta"
                cursorLabel={`Buy ${selectedAsset}`}
                onClick={() => {
                  setExchangeDirection('buy');
                  scrollToSection(exchangeRef);
                }}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#0B0A10]/85 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-white/15"
              >
                <DirectionalText text={`Buy ${selectedAsset}`} />
              </MagneticButton>
            </div>
          </div>
        </div>
      </section>

      {/* ACT III: BUY & SELL CRYPTO */}
      <section
        id="exchange"
        ref={exchangeRef}
        aria-label="Buy & Sell Crypto"
        className="scroll-mt-24 relative flex min-h-[95vh] items-center px-4 py-16 sm:px-8 sm:py-24 lg:px-12"
      >
        <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <StageGestureSurface
            target="token"
            onSwipe={cycleToken}
            ariaLabel={`Interactive preview for ${selectedAsset}`}
            className="min-h-[210px] sm:min-h-[240px] lg:col-span-5 flex flex-col justify-end"
          >
            <div ref={exchangeHeadingRef} className="pointer-events-auto max-w-sm">
              <KineticHeading
                treatment="orbital-sweep"
                scrollDrift
                eyebrow="02 · BUY & SELL CRYPTO"
                eyebrowClassName="text-xs font-medium tracking-widest text-[#D4AF37]"
                title="Straightforward quotes, personally confirmed."
                titleClassName="mt-2 font-display text-3xl font-bold text-white sm:text-4xl"
                subtitle="Choose your cryptocurrency, select a network, and request a live quote directly on WhatsApp."
                subtitleClassName="mt-3 text-sm leading-relaxed text-[#9A96AA]"
              />
            </div>
          </StageGestureSurface>

          <div className="lg:col-span-7">
            <ExchangeTerminal market={market} />
          </div>
        </div>
      </section>

      {/* ACT IV: GIFT CARDS */}
      <section
        id="giftcards"
        ref={giftcardsRef}
        aria-label="Gift Cards"
        className="scroll-mt-24 relative flex min-h-[95vh] items-center px-4 py-16 sm:px-8 sm:py-24 lg:px-12"
      >
        <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <StageGestureSurface
            target="card"
            onSwipe={cycleCard}
            ariaLabel="Interactive gift card preview"
            className="min-h-[260px] sm:min-h-[320px] lg:col-span-6 flex flex-col justify-end"
          >
            <div ref={giftcardsHeadingRef} className="pointer-events-auto max-w-md space-y-4">
              <KineticHeading
                treatment="slab-shift"
                eyebrow="03 · GIFT CARDS"
                eyebrowClassName="text-xs font-medium tracking-widest text-[#C084FC]"
                title="Gift Cards from Your Favourite Brands."
                titleClassName="mt-2 font-display text-3xl font-bold text-white sm:text-5xl"
                subtitle="Browse popular brands, choose a region and amount, and request your card directly."
                subtitleClassName="mt-3 text-sm leading-relaxed text-[#9A96AA]"
              />

              {SHOW_DEVELOPMENT_INSPECTION_CONTROLS ? (
                <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#0B0A10]/88 px-2 py-1.5 text-xs text-[#A09CB0]">
                  <button
                    type="button"
                    onClick={() => cycleCard(-1)}
                    aria-label="Previous gift card"
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <Tooltip content="Rotate left">
                    <button
                      type="button"
                      onClick={() => nudgeCardRotation(-0.65)}
                      aria-label="Rotate gift card left"
                      className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </Tooltip>
                  <button
                    type="button"
                    onClick={() => setCardFlipped((prev) => !prev)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-medium text-white hover:bg-white/20 whitespace-nowrap"
                  >
                    <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <DirectionalText text={cardFlipped ? 'Front' : 'Flip'} />
                  </button>
                  <Tooltip content="Rotate right">
                    <button
                      type="button"
                      onClick={() => nudgeCardRotation(0.65)}
                      aria-label="Rotate gift card right"
                      className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 hover:text-white"
                    >
                      <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </Tooltip>
                  <button
                    type="button"
                    onClick={() => cycleCard(1)}
                    aria-label="Next gift card"
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 hover:text-white"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  data-cursor="cta"
                  onClick={() => setCardFlipped((prev) => !prev)}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#0B0A10]/88 px-4 py-2 text-xs font-medium text-white ring-1 ring-white/10 transition-colors hover:bg-white/15 whitespace-nowrap"
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                  <DirectionalText text={cardFlipped ? 'View Front' : 'Flip Card'} />
                </button>
              )}
            </div>
          </StageGestureSurface>

          <div className="lg:col-span-6">
            <GiftCardConfigPanel />
          </div>
        </div>
      </section>

      {/* ACT V: HOW IT WORKS */}
      <section
        id="markets"
        ref={marketsRef}
        aria-label="How It Works"
        className="scroll-mt-24 relative px-4 py-20 sm:px-8 sm:py-24 lg:px-12"
      >
        <div className="mx-auto max-w-[1440px]">
          <TransactionJourney />
        </div>
      </section>

      {/* ACT VI: CLOSING CONTACT EXPERIENCE */}
      <section
        id="contact"
        ref={contactRef}
        aria-label="Contact ProwlX"
        className="scroll-mt-24 relative px-4 py-20 sm:px-8 sm:py-28 lg:px-12"
      >
        <div className="pointer-events-auto mx-auto max-w-[1440px] text-center">
          <KineticHeading
            treatment="focus-depth"
            eyebrow="PROWLX"
            eyebrowClassName="text-xs font-medium tracking-[0.24em] text-[#D4AF37]"
            title="Ready to exchange crypto or acquire a digital gift card?"
            titleClassName="mx-auto mt-4 max-w-4xl font-display text-3xl font-bold tracking-tight text-white sm:text-6xl text-balance"
          />
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <MagneticLink
              to="/exchange"
              cursorMode="cta"
              cursorLabel="Exchange"
              className="group inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#E8E8F0] px-7 py-3 text-sm font-semibold text-[#05040A] transition-all duration-200 hover:scale-[1.03] hover:bg-white"
            >
              <span>Buy &amp; Sell Crypto</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </MagneticLink>
            <MagneticLink
              to="/contact"
              cursorMode="navigation"
              cursorLabel="Contact"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#0B0A10]/85 px-7 py-3 text-sm font-medium text-white ring-1 ring-white/10 transition-colors hover:bg-white/15"
            >
              <span>Direct Enquiry</span>
            </MagneticLink>
          </div>
        </div>
      </section>
    </div>
  );
};
