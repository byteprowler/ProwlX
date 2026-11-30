import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  FlipHorizontal2,
  Info,
  RefreshCw,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { BUSINESS_CONFIG } from '@/src/config/business';
import { useExperience } from '@/src/context/ExperienceContext';
import {
  buildGiftCardQuoteMessage,
  buildWhatsAppDispatch,
} from '@/src/services/whatsapp';
import { WhatsAppDispatchResult } from '@/src/types';
import { QuotePreviewModal } from '@/src/components/common/QuotePreviewModal';
import { MagneticButton } from '@/src/components/common/MagneticButton';

export const GiftCardConfigPanel: React.FC = () => {
  const {
    selectedCardId,
    setSelectedCardId,
    cardFlipped,
    setCardFlipped,
    nudgeCardRotation,
    resetCardOrientation,
    giftCardDraftsRef,
  } = useExperience();

  const cards = BUSINESS_CONFIG.giftCards;
  const selectedCard =
    cards.find((c) => c.id === selectedCardId) ?? cards[0];

  const initialDraft = giftCardDraftsRef.current[selectedCard.id];
  const [selectedRegion, setSelectedRegion] = useState<string>(() =>
    initialDraft?.region && selectedCard.regions.includes(initialDraft.region)
      ? initialDraft.region
      : selectedCard.regions[0]
  );
  const [selectedDenom, setSelectedDenom] = useState<number>(() =>
    initialDraft?.denomination &&
    selectedCard.denominations.includes(initialDraft.denomination)
      ? initialDraft.denomination
      : selectedCard.denominations[1] ?? selectedCard.denominations[0]
  );
  const [quantity, setQuantity] = useState<number>(
    () => initialDraft?.quantity ?? 1
  );
  const [notes, setNotes] = useState<string>(() => initialDraft?.notes ?? '');
  const [modalDispatch, setModalDispatch] = useState<WhatsAppDispatchResult | null>(
    null
  );

  useEffect(() => {
    const saved = giftCardDraftsRef.current[selectedCard.id];
    setSelectedRegion(
      saved?.region && selectedCard.regions.includes(saved.region)
        ? saved.region
        : selectedCard.regions[0]
    );
    setSelectedDenom(
      saved?.denomination && selectedCard.denominations.includes(saved.denomination)
        ? saved.denomination
        : selectedCard.denominations[1] ?? selectedCard.denominations[0]
    );
    if (saved) {
      setQuantity(saved.quantity);
      setNotes(saved.notes);
    }
  }, [selectedCard, giftCardDraftsRef]);

  useEffect(() => {
    giftCardDraftsRef.current[selectedCard.id] = {
      region: selectedRegion,
      denomination: selectedDenom,
      quantity,
      notes,
    };
  }, [selectedCard.id, selectedRegion, selectedDenom, quantity, notes, giftCardDraftsRef]);

  const handleRequestPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const message = buildGiftCardQuoteMessage({
      cardName: selectedCard.name,
      region: selectedRegion,
      denomination: `${selectedCard.currencySymbol}${selectedDenom}`,
      quantity,
      notes,
    });
    setModalDispatch(buildWhatsAppDispatch(message));
  };

  return (
    <div className="pointer-events-auto rounded-3xl bg-[#0B0A10]/92 p-5 shadow-2xl sm:p-8">
      {/* Card Switcher Strip & Accessible 3D Inspection Controls */}
      <div className="flex flex-col gap-3 border-b border-white/10 pb-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {cards.map((card) => {
            const active = card.id === selectedCard.id;
            return (
              <button
                key={card.id}
                type="button"
                data-cursor="cta"
                data-cursor-label={card.brand}
                onClick={() => {
                  setSelectedCardId(card.id);
                  setCardFlipped(false);
                  resetCardOrientation();
                }}
                className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#E8E8F0] text-[#05040A] font-semibold'
                    : 'bg-[#05040A]/80 text-[#8D899E] hover:text-white'
                }`}
              >
                {card.brand}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-cursor="cta"
            onClick={() => nudgeCardRotation(-0.65)}
            aria-label="Rotate gift card left"
            title="Rotate left"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-[#E8E8F0] transition-colors hover:bg-white/20"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-cursor="cta"
            onClick={() => nudgeCardRotation(0.65)}
            aria-label="Rotate gift card right"
            title="Rotate right"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-[#E8E8F0] transition-colors hover:bg-white/20"
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-cursor="cta"
            data-cursor-label="Flip"
            onClick={() => setCardFlipped((prev) => !prev)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-[#E8E8F0] transition-colors hover:bg-white/20 whitespace-nowrap"
          >
            <FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{cardFlipped ? 'View Front' : 'Flip Card'}</span>
          </button>
          <button
            type="button"
            data-cursor="cta"
            onClick={() => resetCardOrientation()}
            aria-label="Reset card orientation"
            title="Reset orientation"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-[#E8E8F0] transition-colors hover:bg-white/20"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Product Headline */}
      <div className="mt-5">
        <h2 className="font-display text-2xl font-semibold text-white">
          {selectedCard.name}
        </h2>
        <p className="mt-1 text-sm text-[#8D899E]">{selectedCard.tagline}</p>
        <p className="mt-1 text-xs text-[#D4AF37]">{selectedCard.availabilityNote}</p>
      </div>

      <form onSubmit={handleRequestPurchase} className="mt-6 space-y-5">
        {/* Region */}
        <div>
          <span className="block text-xs text-[#8D899E]">Region</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {selectedCard.regions.map((region) => {
              const active = selectedRegion === region;
              return (
                <button
                  key={region}
                  type="button"
                  data-cursor="cta"
                  onClick={() => setSelectedRegion(region)}
                  className={`min-h-[40px] rounded-full px-4 py-1.5 font-mono-tabular text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#D4AF37] text-[#05040A]'
                      : 'bg-[#05040A]/80 text-[#8D899E] hover:text-white'
                  }`}
                >
                  {region}
                </button>
              );
            })}
          </div>
        </div>

        {/* Denomination & Quantity */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="sm:col-span-8">
            <span className="block text-xs text-[#8D899E]">
              Denomination ({selectedCard.currencySymbol})
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {selectedCard.denominations.map((denom) => {
                const active = selectedDenom === denom;
                return (
                  <button
                    key={denom}
                    type="button"
                    data-cursor="cta"
                    onClick={() => setSelectedDenom(denom)}
                    className={`min-h-[40px] rounded-full px-4 py-1.5 font-mono-tabular text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#7C3AED] text-white'
                        : 'bg-[#05040A]/80 text-[#8D899E] hover:text-white'
                    }`}
                  >
                    {selectedCard.currencySymbol}
                    {denom}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="showroom-qty"
              className="block text-xs text-[#8D899E]"
            >
              Quantity
            </label>
            <div className="mt-2 flex items-center justify-between rounded-full bg-[#05040A]/90 px-2 py-1 ring-1 ring-white/5 focus-within:ring-[#A855F7]">
              <button
                type="button"
                data-cursor={quantity <= 1 ? 'disabled' : 'cta'}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="h-9 w-9 rounded-full text-sm text-white hover:bg-white/10"
              >
                −
              </button>
              <input
                id="showroom-qty"
                type="number"
                min={1}
                max={20}
                value={quantity}
                onChange={(e) => {
                  const n = Number.parseInt(e.target.value, 10);
                  setQuantity(Number.isFinite(n) && n >= 1 ? Math.min(20, n) : 1);
                }}
                className="w-10 bg-transparent text-center font-mono-tabular text-sm text-white focus:outline-none"
              />
              <button
                type="button"
                data-cursor={quantity >= 20 ? 'disabled' : 'cta'}
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                aria-label="Increase quantity"
                className="h-9 w-9 rounded-full text-sm text-white hover:bg-white/10"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Optional Note */}
        <div>
          <label htmlFor="showroom-note" className="block text-xs text-[#8D899E]">
            Optional request note
          </label>
          <input
            id="showroom-note"
            type="text"
            maxLength={120}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Delivery timing or currency preference"
            className="mt-2 min-h-[44px] w-full rounded-xl bg-[#05040A]/90 px-4 py-2.5 text-sm text-white ring-1 ring-white/5 placeholder:text-[#777484]/70 transition-all hover:ring-white/15 focus:outline-none focus:ring-1 focus:ring-[#A855F7]"
          />
        </div>

        <p className="flex items-start gap-2 text-[11px] leading-relaxed text-[#777484]">
          <Info className="mt-0.5 h-3.5 w-3.5 text-[#A855F7] shrink-0" aria-hidden="true" />
          <span>
            {BUSINESS_CONFIG.policies.noGiftCardPurchaseFromCustomersNotice}
          </span>
        </p>

        <MagneticButton
          type="submit"
          cursorMode="cta"
          cursorLabel="Quote"
          className="group flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#E8E8F0] px-6 py-3 text-sm font-semibold text-[#05040A] transition-colors hover:bg-white"
        >
          <span>Request Purchase Quote</span>
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </MagneticButton>
      </form>

      <QuotePreviewModal
        open={modalDispatch !== null}
        title={`Purchase ${selectedCard.name} (${selectedRegion} · ${selectedCard.currencySymbol}${selectedDenom})`}
        dispatch={modalDispatch}
        onClose={() => setModalDispatch(null)}
      />
    </div>
  );
};
