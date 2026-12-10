import React, { useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { ExchangeTerminal } from '@/src/features/exchange/ExchangeTerminal';
import { BUSINESS_CONFIG } from '@/src/config/business';
import { SHOW_DEVELOPMENT_INSPECTION_CONTROLS } from '@/src/config/devFlags';
import { useExperience } from '@/src/context/ExperienceContext';
import { StageGestureSurface } from '@/src/components/common/StageGestureSurface';
import { CryptoSymbol, ExchangeDirection, MarketFeedState } from '@/src/types';
import { Tooltip } from '@/src/components/ui';
import {
  AnimatedLabel,
  AssetNameTransition,
} from '@/src/components/typography';

interface ExchangePageProps {
  market: MarketFeedState;
}

const TOKEN_LIST = BUSINESS_CONFIG.cryptoAssets.map((a) => a.symbol);

function parseAsset(raw: string | null): CryptoSymbol | undefined {
  if (!raw) return undefined;
  const upper = raw.toUpperCase();
  const match = BUSINESS_CONFIG.cryptoAssets.find((a) => a.symbol === upper);
  return match?.symbol;
}

function parseDirection(raw: string | null): ExchangeDirection | undefined {
  if (raw === 'buy' || raw === 'sell') return raw;
  return undefined;
}

function toViewportNdcRect(rect: DOMRect) {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  if (rect.bottom < -20 || rect.top > h + 20) return null;
  return {
    minX: (rect.left / w) * 2 - 1,
    maxX: (rect.right / w) * 2 - 1,
    minY: -((rect.bottom / h) * 2 - 1),
    maxY: -((rect.top / h) * 2 - 1),
  };
}

export const ExchangePage: React.FC<ExchangePageProps> = ({ market }) => {
  const [searchParams] = useSearchParams();
  const {
    setStage,
    selectedAsset,
    setSelectedAsset,
    nudgeTokenRotation,
    resetTokenOrientation,
    setProtectedZone,
  } = useExperience();

  const headerRef = useRef<HTMLDivElement>(null);

  const initialAsset = parseAsset(searchParams.get('asset'));
  const initialDirection = parseDirection(searchParams.get('direction'));

  useEffect(() => {
    setStage('exchange');

    const syncZones = () => {
      if (window.innerWidth < 1024 && headerRef.current) {
        setProtectedZone(
          'exchange-header',
          toViewportNdcRect(headerRef.current.getBoundingClientRect())
        );
      } else {
        setProtectedZone('exchange-header', null);
      }
    };

    syncZones();
    window.addEventListener('resize', syncZones, { passive: true });
    window.addEventListener('scroll', syncZones, { passive: true });
    return () => {
      window.removeEventListener('resize', syncZones);
      window.removeEventListener('scroll', syncZones);
      setProtectedZone('exchange-header', null);
    };
  }, [setStage, setProtectedZone]);

  const cycleAsset = (dir: -1 | 1) => {
    const idx = TOKEN_LIST.indexOf(selectedAsset);
    const nextIdx = (idx + dir + TOKEN_LIST.length) % TOKEN_LIST.length;
    setSelectedAsset(TOKEN_LIST[nextIdx]);
    resetTokenOrientation();
  };

  return (
    <div className="min-h-[100dvh] px-4 pb-16 pt-24 sm:px-8 sm:pt-28 lg:px-12 lg:pb-20 lg:pt-32">
      <div className="mx-auto max-w-[1440px]">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <StageGestureSurface
            target="token"
            onSwipe={cycleAsset}
            ariaLabel={`Interactive preview for ${selectedAsset}`}
            className="flex min-h-[260px] flex-col justify-between sm:min-h-[300px] lg:col-span-5 lg:min-h-[600px]"
          >
            <div ref={headerRef} className="pointer-events-auto max-w-md">
              <AnimatedLabel
                trigger="mount"
                direction="left"
                className="text-[11px] font-medium tracking-widest text-[#A855F7] sm:text-xs"
              >
                BUY &amp; SELL CRYPTO
              </AnimatedLabel>
              <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-5xl">
                Buy &amp; Sell{' '}
                <AssetNameTransition
                  assetKey={selectedAsset}
                  orderIndex={TOKEN_LIST.indexOf(selectedAsset)}
                >
                  {selectedAsset}
                </AssetNameTransition>
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#9A96AA] sm:mt-3">
                Select your cryptocurrency, choose a network, and request a
                confirmed quote directly on WhatsApp.
              </p>
            </div>

            {SHOW_DEVELOPMENT_INSPECTION_CONTROLS && (
              <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-1 self-start rounded-full bg-[#0B0A10]/88 px-2 py-1.5 text-xs text-[#A09CB0] sm:mt-8">
                <button
                  type="button"
                  data-cursor="cta"
                  onClick={() => cycleAsset(-1)}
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
                  onClick={() => cycleAsset(1)}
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

          <div className="lg:col-span-7">
            <ExchangeTerminal
              market={market}
              initialAsset={initialAsset}
              initialDirection={initialDirection}
            />
          </div>
        </div>

        <div className="pointer-events-auto mt-14 grid grid-cols-1 gap-8 border-t border-white/10 pt-10 md:grid-cols-3 lg:mt-16">
          <div>
            <p className="text-xs font-semibold text-[#E8E8F0]">
              Verified Networks
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#9A96AA]">
              Only blockchain networks verified for your chosen cryptocurrency
              are shown to help prevent transfer errors.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#E8E8F0]">
              Manually Confirmed Transaction
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#9A96AA]">
              {BUSINESS_CONFIG.policies.manualConfirmationNotice}
            </p>
          </div>
          <div className="flex flex-col justify-between">
            <p className="text-xs leading-relaxed text-[#9A96AA]">
              {BUSINESS_CONFIG.limits.note}
            </p>
            <Link
              to="/markets"
              data-cursor="navigation"
              className="prowlx-link-underline group mt-3 inline-flex min-h-[36px] w-fit items-center gap-1.5 text-xs font-semibold text-[#C084FC] transition-colors hover:text-white"
            >
              <span>View Live Market Prices</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
