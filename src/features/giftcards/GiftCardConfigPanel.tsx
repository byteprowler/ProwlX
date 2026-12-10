import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  FlipHorizontal2,
  Info,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { BUSINESS_CONFIG } from '@/src/config/business';
import { SHOW_DEVELOPMENT_INSPECTION_CONTROLS } from '@/src/config/devFlags';
import { useExperience } from '@/src/context/ExperienceContext';
import {
  buildGiftCardQuoteMessage,
  buildWhatsAppDispatch,
} from '@/src/services/whatsapp';
import { WhatsAppDispatchResult } from '@/src/types';
import { QuotePreviewModal } from '@/src/components/common/QuotePreviewModal';
import { MagneticButton } from '@/src/components/common/MagneticButton';
import {
  Button,
  Field,
  GiftCardCombobox,
  RegionSelect,
  SegmentedControl,
  TextInput,
  Tooltip,
} from '@/src/components/ui';
import {
  AssetNameTransition,
  DirectionalText,
} from '@/src/components/typography';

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

  const denominationOptions = useMemo(
    () =>
      selectedCard.denominations.map((denom) => ({
        value: String(denom),
        label: `${selectedCard.currencySymbol}${denom}`,
      })),
    [selectedCard]
  );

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
    <div className="pointer-events-auto rounded-3xl bg-[#0B0A10]/92 p-5 shadow-2xl ring-1 ring-white/5 sm:p-8">
      {/* Gift Card Selector & Flip Card Control */}
      <div className="flex flex-col gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 flex-1">
          <Field label="Choose Your Gift Card" htmlFor="showroom-giftcard">
            <GiftCardCombobox
              id="showroom-giftcard"
              value={selectedCard.id}
              onChange={(nextId) => {
                setSelectedCardId(nextId);
                setCardFlipped(false);
                resetCardOrientation();
              }}
              ariaLabel="Choose your gift card"
              mobileBottomSheet={false}
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {SHOW_DEVELOPMENT_INSPECTION_CONTROLS && (
            <>
              <Tooltip content="Rotate left">
                <Button
                  variant="icon"
                  onClick={() => nudgeCardRotation(-0.65)}
                  aria-label="Rotate gift card left"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </Tooltip>
              <Tooltip content="Rotate right">
                <Button
                  variant="icon"
                  onClick={() => nudgeCardRotation(0.65)}
                  aria-label="Rotate gift card right"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </Tooltip>
            </>
          )}
          <Button
            variant="secondary"
            size="sm"
            cursorLabel="Flip"
            onClick={() => setCardFlipped((prev) => !prev)}
            leftIcon={<FlipHorizontal2 className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            <DirectionalText text={cardFlipped ? 'View Front' : 'Flip Card'} />
          </Button>
          {SHOW_DEVELOPMENT_INSPECTION_CONTROLS && (
            <Tooltip content="Reset orientation">
              <Button
                variant="icon"
                onClick={() => resetCardOrientation()}
                aria-label="Reset card orientation"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Tooltip>
          )}
        </div>
      </div>

      {/* Product Headline */}
      <div className="mt-5">
        <h2 className="font-display text-2xl font-semibold text-white">
          <AssetNameTransition
            assetKey={selectedCard.id}
            orderIndex={cards.findIndex((c) => c.id === selectedCard.id)}
          >
            {selectedCard.name}
          </AssetNameTransition>
        </h2>
        <p className="mt-1 text-sm text-[#8D899E]">
          <AssetNameTransition
            assetKey={`${selectedCard.id}-tagline`}
            orderIndex={cards.findIndex((c) => c.id === selectedCard.id)}
          >
            {selectedCard.tagline}
          </AssetNameTransition>
        </p>
        <p className="mt-1 text-xs text-[#D4AF37]">
          <AssetNameTransition
            assetKey={`${selectedCard.id}-avail`}
            orderIndex={cards.findIndex((c) => c.id === selectedCard.id)}
            axis="x"
          >
            {selectedCard.availabilityNote}
          </AssetNameTransition>
        </p>
      </div>

      <form onSubmit={handleRequestPurchase} className="mt-6 space-y-5">
        {/* Region & Denomination */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <Field label="Region" htmlFor="showroom-region">
              <RegionSelect
                id="showroom-region"
                regions={selectedCard.regions}
                value={selectedRegion}
                onChange={setSelectedRegion}
                ariaLabel="Gift card region"
              />
            </Field>
          </div>

          <div className="sm:col-span-7">
            <Field label={`Amount (${selectedCard.currencySymbol})`}>
              <SegmentedControl<string>
                value={String(selectedDenom)}
                onChange={(val) => setSelectedDenom(Number(val))}
                options={denominationOptions}
                ariaLabel="Gift card amount"
                tone="violet"
                layoutId="showroom-denom-pill"
                className="w-full"
              />
            </Field>
          </div>
        </div>

        {/* Quantity & Optional Note */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <Field label="Quantity" htmlFor="showroom-qty">
              <div className="flex min-h-[46px] items-center justify-between rounded-xl bg-[#05040A]/92 px-2 py-1 ring-1 ring-white/10 transition-all hover:ring-white/20 focus-within:ring-[#A855F7]">
                <button
                  type="button"
                  disabled={quantity <= 1}
                  data-cursor={quantity <= 1 ? 'disabled' : 'cta'}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <input
                  id="showroom-qty"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={20}
                  value={quantity}
                  onChange={(e) => {
                    const n = Number.parseInt(e.target.value, 10);
                    setQuantity(Number.isFinite(n) && n >= 1 ? Math.min(20, n) : 1);
                  }}
                  data-cursor="native-form"
                  className="w-10 bg-transparent text-center font-mono-tabular text-sm font-semibold text-white focus:outline-none"
                />
                <button
                  type="button"
                  disabled={quantity >= 20}
                  data-cursor={quantity >= 20 ? 'disabled' : 'cta'}
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  aria-label="Increase quantity"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </Field>
          </div>

          <div className="sm:col-span-8">
            <Field label="Note" optionalTag="Optional" htmlFor="showroom-note">
              <TextInput
                id="showroom-note"
                type="text"
                maxLength={120}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                clearable
                onClear={() => setNotes('')}
                placeholder="Delivery timing or currency preference"
              />
            </Field>
          </div>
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
          cursorLabel="Request"
          className="group flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#E8E8F0] px-6 py-3 text-sm font-semibold text-[#05040A] transition-colors hover:bg-white"
        >
          <span>Request Gift Card</span>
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
