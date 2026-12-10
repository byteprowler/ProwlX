import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FlipHorizontal2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
} from 'lucide-react';
import { BUSINESS_CONFIG } from '@/src/config/business';
import { SHOW_DEVELOPMENT_INSPECTION_CONTROLS } from '@/src/config/devFlags';
import { useExperience } from '@/src/context/ExperienceContext';
import { GiftCardConfigPanel } from '@/src/features/giftcards/GiftCardConfigPanel';
import { StageGestureSurface } from '@/src/components/common/StageGestureSurface';
import { GiftCardCategory } from '@/src/types';
import { SegmentedControl, Tooltip } from '@/src/components/ui';
import {
  AssetNameTransition,
  DirectionalText,
  KineticHeading,
} from '@/src/components/typography';

const CATEGORIES: Array<{ value: 'all' | GiftCardCategory; label: string }> = [
  { value: 'all', label: 'All Editions' },
  { value: 'tech', label: 'Tech & Apps' },
  { value: 'gaming', label: 'Gaming' },
  { value: 'commerce', label: 'Shopping' },
];

function toViewportNdcRect(rect: DOMRect) {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  return {
    minX: (rect.left / w) * 2 - 1,
    maxX: (rect.right / w) * 2 - 1,
    minY: -((rect.bottom / h) * 2 - 1),
    maxY: -((rect.top / h) * 2 - 1),
  };
}

export const GiftCardMarketplacePage: React.FC = () => {
  const {
    setStage,
    selectedCardId,
    setSelectedCardId,
    cardFlipped,
    setCardFlipped,
    nudgeCardRotation,
    resetCardOrientation,
    setProtectedZone,
  } = useExperience();

  const [category, setCategory] = useState<'all' | GiftCardCategory>('all');
  const [sheetExpanded, setSheetExpanded] = useState(false);

  const headerRef = useRef<HTMLDivElement>(null);
  const mobileSheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setStage('giftcards');
  }, [setStage]);

  const syncZones = useCallback(() => {
    const compact = window.innerWidth < 1024;
    if (!compact) {
      setProtectedZone('showroom-header', null);
      setProtectedZone('showroom-sheet', null);
      return;
    }

    if (headerRef.current) {
      const rect = headerRef.current.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        setProtectedZone('showroom-header', toViewportNdcRect(rect));
      } else {
        setProtectedZone('showroom-header', null);
      }
    }

    if (mobileSheetRef.current) {
      const rect = mobileSheetRef.current.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        setProtectedZone('showroom-sheet', toViewportNdcRect(rect));
      } else {
        setProtectedZone('showroom-sheet', null);
      }
    }
  }, [setProtectedZone]);

  useEffect(() => {
    syncZones();
    window.addEventListener('resize', syncZones, { passive: true });
    window.addEventListener('scroll', syncZones, { passive: true });
    return () => {
      window.removeEventListener('resize', syncZones);
      window.removeEventListener('scroll', syncZones);
      setProtectedZone('showroom-header', null);
      setProtectedZone('showroom-sheet', null);
    };
  }, [syncZones, sheetExpanded, setProtectedZone]);

  const filtered =
    category === 'all'
      ? BUSINESS_CONFIG.giftCards
      : BUSINESS_CONFIG.giftCards.filter((c) => c.category === category);

  const selectedCard =
    BUSINESS_CONFIG.giftCards.find((c) => c.id === selectedCardId) ??
    BUSINESS_CONFIG.giftCards[0];

  const cycleCard = (dir: -1 | 1) => {
    const idx = filtered.findIndex((c) => c.id === selectedCardId);
    const currentIdx = idx === -1 ? 0 : idx;
    const nextIdx = (currentIdx + dir + filtered.length) % filtered.length;
    setSelectedCardId(filtered[nextIdx].id);
    resetCardOrientation();
  };

  const handleCategoryChange = (cat: 'all' | GiftCardCategory) => {
    setCategory(cat);
    const nextList =
      cat === 'all'
        ? BUSINESS_CONFIG.giftCards
        : BUSINESS_CONFIG.giftCards.filter((c) => c.category === cat);
    if (nextList[0] && !nextList.some((c) => c.id === selectedCardId)) {
      setSelectedCardId(nextList[0].id);
      resetCardOrientation();
    }
  };

  return (
    <div className="min-h-[100dvh] px-4 pb-28 pt-24 sm:px-8 sm:pt-28 lg:px-12 lg:pb-20 lg:pt-32">
      <div className="mx-auto max-w-[1440px]">
        {/* Showroom Heading + Category Filter Bar */}
        <div
          ref={headerRef}
          className="pointer-events-auto flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
        >
          <KineticHeading
            as="h1"
            trigger="mount"
            treatment="editorial-mask"
            eyebrow="GIFT CARDS"
            eyebrowClassName="text-[11px] font-medium tracking-widest text-[#D4AF37] sm:text-xs"
            title="Gift Cards"
            titleClassName="mt-1.5 font-display text-3xl font-bold text-white sm:mt-2 sm:text-5xl"
            subtitle="Discover digital gift cards from your favourite brands."
            subtitleClassName="mt-2 text-sm text-[#8D899E]"
          />

          <SegmentedControl<'all' | GiftCardCategory>
            value={category}
            onChange={handleCategoryChange}
            options={CATEGORIES}
            ariaLabel="Filter gift cards by category"
            tone="violet"
            layoutId="giftcard-category-pill"
            size="sm"
            className="self-start"
          />
        </div>

        {/* Desktop 2-Column Gift Cards Layout */}
        <div className="mt-10 hidden items-center gap-10 lg:grid lg:grid-cols-12">
          <StageGestureSurface
            target="card"
            onSwipe={cycleCard}
            ariaLabel={`Interactive ${selectedCard.name} preview`}
            className="flex min-h-[540px] flex-col justify-end lg:col-span-6"
          >
            {SHOW_DEVELOPMENT_INSPECTION_CONTROLS ? (
              <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 self-start rounded-full bg-[#0B0A10]/86 px-2.5 py-1.5 text-xs text-[#A09CB0] ring-1 ring-white/5">
                <button
                  type="button"
                  data-cursor="cta"
                  onClick={() => cycleCard(-1)}
                  aria-label="Previous gift card"
                  className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="px-2 font-mono-tabular text-white">
                  <AssetNameTransition
                    assetKey={selectedCard.id}
                    orderIndex={filtered.findIndex((c) => c.id === selectedCard.id)}
                  >
                    {selectedCard.brand}
                  </AssetNameTransition>{' '}
                  · Drag to rotate
                </span>
                <button
                  type="button"
                  data-cursor="cta"
                  onClick={() => cycleCard(1)}
                  aria-label="Next gift card"
                  className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <Tooltip content="Rotate left">
                  <button
                    type="button"
                    data-cursor="cta"
                    onClick={() => nudgeCardRotation(-0.65)}
                    aria-label="Rotate gift card left"
                    className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </Tooltip>
                <Tooltip content="Rotate right">
                  <button
                    type="button"
                    data-cursor="cta"
                    onClick={() => nudgeCardRotation(0.65)}
                    aria-label="Rotate gift card right"
                    className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 hover:text-white"
                  >
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </Tooltip>
                <Tooltip content={cardFlipped ? 'View Front' : 'Flip Card'}>
                  <button
                    type="button"
                    data-cursor="cta"
                    onClick={() => setCardFlipped((prev) => !prev)}
                    aria-label={cardFlipped ? 'Show card front' : 'Flip card to back'}
                    className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 hover:text-white"
                  >
                    <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </Tooltip>
                <Tooltip content="Reset orientation">
                  <button
                    type="button"
                    data-cursor="cta"
                    onClick={() => resetCardOrientation()}
                    aria-label="Reset card orientation"
                    className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/10 hover:text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </Tooltip>
              </div>
            ) : (
              <button
                type="button"
                data-cursor="cta"
                onClick={() => setCardFlipped((prev) => !prev)}
                className="pointer-events-auto inline-flex min-h-[40px] items-center gap-2 self-start rounded-full bg-[#0B0A10]/86 px-4 py-2 text-xs font-medium text-white ring-1 ring-white/10 transition-colors hover:bg-white/15 whitespace-nowrap"
              >
                <FlipHorizontal2 className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                <DirectionalText text={cardFlipped ? 'View Front' : 'Flip Card'} />
              </button>
            )}
          </StageGestureSurface>

          <div className="lg:col-span-6">
            <GiftCardConfigPanel />
          </div>
        </div>

        {/* Mobile & Tablet Gift Card Stage + Collapsible Bottom Sheet */}
        <div className="mt-4 flex flex-col gap-3 lg:hidden">
          <StageGestureSurface
            target="card"
            onSwipe={cycleCard}
            ariaLabel={`Interactive ${selectedCard.name} preview`}
            className="relative flex min-h-[260px] h-[calc(100dvh-310px)] max-h-[420px] flex-col justify-end"
          >
            {/* Bottom-anchored quick brand pills + Flip button */}
            <div className="pointer-events-auto flex flex-col items-center gap-2.5">
              <div
                role="group"
                aria-label="Choose gift card brand"
                className="flex max-w-full items-center gap-1.5 overflow-x-auto no-scrollbar px-1"
              >
                {filtered.map((card) => {
                  const active = card.id === selectedCard.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedCardId(card.id);
                        resetCardOrientation();
                      }}
                      className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#E8E8F0] text-[#05040A] font-semibold'
                          : 'bg-[#0B0A10]/86 text-[#9A96AA] hover:text-white'
                      }`}
                    >
                      {card.brand}
                    </button>
                  );
                })}
              </div>

              {SHOW_DEVELOPMENT_INSPECTION_CONTROLS ? (
                <div className="flex flex-wrap items-center justify-center gap-1 rounded-full bg-[#0B0A10]/88 px-2 py-1 text-xs text-[#A09CB0]">
                  <button
                    type="button"
                    onClick={() => cycleCard(-1)}
                    aria-label="Previous gift card"
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => nudgeCardRotation(-0.65)}
                    aria-label="Rotate gift card left"
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardFlipped((prev) => !prev)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-medium text-white hover:bg-white/20 whitespace-nowrap"
                  >
                    <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <DirectionalText text={cardFlipped ? 'Front' : 'Flip'} />
                  </button>
                  <button
                    type="button"
                    onClick={() => nudgeCardRotation(0.65)}
                    aria-label="Rotate gift card right"
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 hover:text-white"
                  >
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => resetCardOrientation()}
                    aria-label="Reset card orientation"
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 hover:text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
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
                  onClick={() => setCardFlipped((prev) => !prev)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0B0A10]/88 px-3.5 text-xs font-medium text-white ring-1 ring-white/10 hover:bg-white/15 whitespace-nowrap"
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                  <DirectionalText text={cardFlipped ? 'View Front' : 'Flip Card'} />
                </button>
              )}
            </div>
          </StageGestureSurface>
        </div>
      </div>

      {/* Responsive Collapsible Bottom Sheet for Mobile & Tablet */}
      {sheetExpanded && (
        <div
          className="pointer-events-auto fixed inset-0 z-20 bg-[#030206]/65 backdrop-blur-xs lg:hidden"
          aria-hidden="true"
          onClick={() => setSheetExpanded(false)}
        />
      )}

      <div
        ref={mobileSheetRef}
        className="pointer-events-auto fixed inset-x-0 bottom-0 z-30 px-3 pb-3 sm:px-6 lg:hidden"
      >
        <div className="mx-auto max-w-2xl overflow-hidden rounded-3xl bg-[#0B0A10]/96 ring-1 ring-white/10 shadow-[0_-16px_48px_rgba(0,0,0,0.75)]">
          {!sheetExpanded ? (
            <button
              type="button"
              onClick={() => setSheetExpanded(true)}
              aria-expanded={false}
              className="flex min-h-[64px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.03]"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#D4AF37]">
                  {selectedCard.brand} · {selectedCard.regions[0]} ·{' '}
                  {selectedCard.currencySymbol}
                  {selectedCard.denominations[0]}–
                  {selectedCard.denominations[selectedCard.denominations.length - 1]}
                </p>
                <p className="truncate font-display text-sm font-semibold text-white">
                  <AssetNameTransition
                    assetKey={selectedCard.id}
                    orderIndex={filtered.findIndex((c) => c.id === selectedCard.id)}
                  >
                    {selectedCard.name}
                  </AssetNameTransition>
                </p>
              </div>
              <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#E8E8F0] px-4 py-2 text-xs font-semibold text-[#05040A] shrink-0 whitespace-nowrap">
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Select Options</span>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>
          ) : (
            <div className="flex max-h-[76dvh] flex-col">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
                <span className="text-xs font-semibold text-[#E8E8F0]">
                  Choose Your Gift Card
                </span>
                <button
                  type="button"
                  onClick={() => setSheetExpanded(false)}
                  aria-expanded={true}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-white/20 whitespace-nowrap"
                >
                  <span>View Card</span>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="prowlx-scrollbar overflow-y-auto overscroll-contain p-2 sm:p-4">
                <GiftCardConfigPanel />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
