import React, { useEffect, useState } from 'react';
import { Bell, Coins, Layers, Mail, Sparkles } from 'lucide-react';
import { useExperience } from '@/src/context/ExperienceContext';
import {
  Accordion,
  BottomSheet,
  Button,
  Checkbox,
  ConfirmationDialog,
  CryptoAssetCombobox,
  CurrencyAmountInput,
  Dialog,
  Drawer,
  EmptyState,
  ErrorState,
  Field,
  GiftCardCombobox,
  LoadingIndicator,
  Popover,
  RadioGroup,
  RegionSelect,
  SegmentedControl,
  Select,
  SelectOption,
  Skeleton,
  Slider,
  Switch,
  Textarea,
  TextInput,
  Tooltip,
  useToast,
} from '@/src/components/ui';
import { CryptoSymbol } from '@/src/types';

const LONG_LIST_OPTIONS: Array<SelectOption<string>> = [
  { value: 'btc-mainnet', label: 'Bitcoin Mainnet', badge: 'BTC', description: 'Native L1 settlement' },
  { value: 'erc20', label: 'Ethereum Mainnet', badge: 'ERC20', description: 'Standard EVM settlement' },
  { value: 'trc20', label: 'Tron Network', badge: 'TRC20', description: 'Low-fee USDT transfer rail' },
  { value: 'spl', label: 'Solana Network', badge: 'SPL', description: 'Sub-second confirmation' },
  { value: 'bep20', label: 'BNB Smart Chain', badge: 'BEP20', description: 'Low gas smart chain' },
  { value: 'arbitrum', label: 'Arbitrum One', badge: 'ARB', description: 'Optimistic rollup L2' },
  { value: 'base', label: 'Base Mainnet', badge: 'BASE', description: 'Coinbase Ethereum L2' },
  { value: 'polygon', label: 'Polygon PoS (Paused)', badge: 'MATIC', description: 'Temporarily paused for maintenance', disabled: true },
  { value: 'optimism', label: 'OP Mainnet', badge: 'OP', description: 'Optimism settlement rail' },
  { value: 'avax', label: 'Avalanche C-Chain', badge: 'AVAX', description: 'Subnet settlement' },
  { value: 'lightning', label: 'Bitcoin Lightning (Scheduled)', badge: 'LN', description: 'Planned channel upgrade', disabled: true },
];

export const ComponentShowcasePage: React.FC = () => {
  const { setStage } = useExperience();
  const { toast } = useToast();

  useEffect(() => {
    setStage('about');
  }, [setStage]);

  const [topic, setTopic] = useState('btc-mainnet');
  const [emptySelectVal, setEmptySelectVal] = useState('');
  const [loadingSelectVal, setLoadingSelectVal] = useState('');
  const [cryptoVal, setCryptoVal] = useState<CryptoSymbol>('BTC');
  const [cardVal, setCardVal] = useState('apple');
  const [regionVal, setRegionVal] = useState('US');
  const [nameVal, setNameVal] = useState('');
  const [emailSearch, setEmailSearch] = useState('');
  const [amountVal, setAmountVal] = useState('0.25');
  const [noteText, setNoteText] = useState(
    'Confirm direct NGN payout settlement window before transfer begins.'
  );
  const [segmentVal, setSegmentVal] = useState<'sell' | 'buy'>('sell');
  const [radioVal, setRadioVal] = useState('instant');
  const [checked, setChecked] = useState(true);
  const [switchOn, setSwitchOn] = useState(true);
  const [sliderVal, setSliderVal] = useState(65);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);

  return (
    <div className="min-h-screen px-5 pb-24 pt-32 sm:px-8 lg:px-12">
      <div className="pointer-events-auto mx-auto max-w-[1440px] space-y-12">
        <header className="border-b border-white/10 pb-6">
          <p className="text-xs font-medium tracking-[0.22em] text-[#A855F7]">
            DEV COMPONENT SHOWCASE
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-5xl">
            ProwlX Bespoke UI Component System
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#8D899E]">
            Development-only verification surface demonstrating portal dropdowns, searchable asset comboboxes, auto-expanding zero-grip textareas, accessible overlays, and keyboard states.
          </p>
        </header>

        {/* Selection Primitives */}
        <section className="grid grid-cols-1 gap-6 rounded-3xl bg-[#0B0A10]/90 p-6 ring-1 ring-white/10 md:grid-cols-2 lg:grid-cols-3 sm:p-8">
          <div className="md:col-span-2 lg:col-span-3">
            <h2 className="font-display text-xl font-semibold text-white">
              Selection Controls (Select &amp; Searchable Combobox)
            </h2>
            <p className="mt-1 text-xs text-[#8D899E]">
              Portal-rendered listboxes with collision flipping, typeahead, disabled options, empty &amp; loading states.
            </p>
          </div>

          <Field label="Long Scrollable Select (Disabled Rows)" htmlFor="showcase-long-select">
            <Select
              id="showcase-long-select"
              value={topic}
              onChange={setTopic}
              options={LONG_LIST_OPTIONS}
              leadingIcon={<Layers className="h-4 w-4" />}
              ariaLabel="Long rail select"
            />
          </Field>

          <Field label="Searchable Crypto Combobox" htmlFor="showcase-crypto-combo">
            <CryptoAssetCombobox
              id="showcase-crypto-combo"
              value={cryptoVal}
              onChange={setCryptoVal}
              mobileBottomSheet={false}
            />
          </Field>

          <Field label="Searchable Gift Card Combobox" htmlFor="showcase-card-combo">
            <GiftCardCombobox
              id="showcase-card-combo"
              value={cardVal}
              onChange={setCardVal}
              mobileBottomSheet={false}
            />
          </Field>

          <Field label="Storefront Region Select" htmlFor="showcase-region">
            <RegionSelect
              id="showcase-region"
              regions={['US', 'UK', 'EU']}
              value={regionVal}
              onChange={setRegionVal}
            />
          </Field>

          <Field label="Empty List State Select" htmlFor="showcase-empty-select">
            <Select
              id="showcase-empty-select"
              value={emptySelectVal}
              onChange={setEmptySelectVal}
              options={[]}
              placeholder="Open to inspect empty state…"
              emptyText="No rails configured for preview."
            />
          </Field>

          <Field label="Loading State Select" htmlFor="showcase-loading-select">
            <Select
              id="showcase-loading-select"
              value={loadingSelectVal}
              onChange={setLoadingSelectVal}
              options={[]}
              loading
              placeholder="Loading options…"
            />
          </Field>
        </section>

        {/* Text & Financial Inputs + Auto-expanding Textarea */}
        <section className="grid grid-cols-1 gap-6 rounded-3xl bg-[#0B0A10]/90 p-6 ring-1 ring-white/10 lg:grid-cols-2 sm:p-8">
          <div className="space-y-5">
            <h2 className="font-display text-xl font-semibold text-white">
              Inputs, Validation &amp; Financial Amount Controls
            </h2>

            <Field
              label="TextInput with Icon & Valid State"
              htmlFor="showcase-name"
              valid={nameVal.trim().length >= 2}
            >
              <TextInput
                id="showcase-name"
                leadingIcon={<Mail className="h-4 w-4" />}
                clearable
                onClear={() => setNameVal('')}
                value={nameVal}
                onChange={(e) => setNameVal(e.target.value)}
                state={nameVal.trim().length >= 2 ? 'success' : 'default'}
                placeholder="Type at least 2 characters…"
              />
            </Field>

            <Field
              label="Clearable Search Field (Error Demo)"
              htmlFor="showcase-search"
              error="Demo validation warning state"
            >
              <TextInput
                id="showcase-search"
                type="search"
                rounded="full"
                clearable
                onClear={() => setEmailSearch('')}
                value={emailSearch}
                onChange={(e) => setEmailSearch(e.target.value)}
                state="error"
                placeholder="Search query…"
              />
            </Field>

            <CurrencyAmountInput
              id="showcase-amount"
              label="Spinnerless Financial Decimal Input"
              assetCode={cryptoVal}
              value={amountVal}
              onValueChange={setAmountVal}
              state="success"
              statusLabel="Valid"
              footerText="Preserves exact decimal string with no browser spin buttons"
            />
          </div>

          <div className="space-y-5">
            <h2 className="font-display text-xl font-semibold text-white">
              Auto-Expanding Zero-Grip Textarea
            </h2>

            <Field
              label="Operator Dispatch Message"
              htmlFor="showcase-textarea"
              valid={noteText.length >= 6}
              helperText="Native browser resize handle is completely disabled; custom drag handle bar & auto-height enabled."
            >
              <Textarea
                id="showcase-textarea"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                minHeightPx={128}
                maxHeightPx={240}
                maxLength={400}
                showCount
                customResizable
                state={noteText.length >= 6 ? 'success' : 'error'}
              />
            </Field>
          </div>
        </section>

        {/* Interactive Controls, Overlays, and Feedback */}
        <section className="grid grid-cols-1 gap-6 rounded-3xl bg-[#0B0A10]/90 p-6 ring-1 ring-white/10 lg:grid-cols-2 sm:p-8">
          <div className="space-y-6">
            <h2 className="font-display text-xl font-semibold text-white">
              Controls, Selection Primitives &amp; Disclosure
            </h2>

            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Primary Action</Button>
              <Button variant="violet" leftIcon={<Coins className="h-3.5 w-3.5" />}>
                Violet CTA
              </Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Warning</Button>
              <Button variant="primary" loading>
                Processing
              </Button>
              <Button variant="secondary" disabled>
                Disabled
              </Button>
            </div>

            <SegmentedControl<'sell' | 'buy'>
              value={segmentVal}
              onChange={setSegmentVal}
              options={[
                { value: 'sell', label: 'Sell Crypto', badge: 'NGN' },
                { value: 'buy', label: 'Buy Crypto', badge: 'Desk' },
              ]}
              ariaLabel="Showcase segmented control"
              layoutId="showcase-seg"
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Checkbox
                checked={checked}
                onChange={setChecked}
                label="Manual confirmation ready"
                description="Custom SVG check control synced to accessible input."
              />
              <Switch
                checked={switchOn}
                onChange={setSwitchOn}
                label="Live Spot Sync"
                description="Bespoke toggle switch"
              />
            </div>

            <RadioGroup
              name="showcase-radio"
              value={radioVal}
              onChange={setRadioVal}
              ariaLabel="Settlement priority"
              options={[
                { value: 'instant', label: 'Standard Desk Queue', description: 'Live WhatsApp quote confirmation' },
                { value: 'block', label: 'OTC Block Desk', description: 'High-volume direct operator window' },
              ]}
            />

            <Slider
              label="Allocation Preview"
              value={sliderVal}
              onChange={setSliderVal}
              formatValue={(v) => `${v}%`}
            />

            <Accordion
              defaultOpenId="s1"
              items={[
                {
                  id: 's1',
                  question: 'Accessible Accordion Panel',
                  answer: 'Respects reduced-motion tokens and keyboard focus.',
                },
                {
                  id: 's2',
                  question: 'WebGL Portal Isolation',
                  answer: 'Floating panels render in document.body above the 3D universe.',
                },
              ]}
            />
          </div>

          <div className="space-y-6">
            <h2 className="font-display text-xl font-semibold text-white">
              Overlays, Tooltips, Toasts &amp; States
            </h2>

            <div className="flex flex-wrap items-center gap-3">
              <Button variant="secondary" onClick={() => setDialogOpen(true)}>
                Open Dialog
              </Button>
              <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
                Confirm Dialog
              </Button>
              <Button variant="secondary" onClick={() => setSheetOpen(true)}>
                Open BottomSheet
              </Button>
              <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
                Open Drawer
              </Button>

              <Popover
                open={popoverOpen}
                onOpenChange={setPopoverOpen}
                trigger={
                  <Button
                    variant="violet"
                    onClick={() => setPopoverOpen((v) => !v)}
                    leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                  >
                    Popover
                  </Button>
                }
              >
                <p className="font-heading text-xs font-semibold text-white">
                  Bespoke Floating Popover
                </p>
                <p className="mt-1 text-xs text-[#8D899E]">
                  Collision-aware positioning with outside-click &amp; Escape dismissal.
                </p>
              </Popover>

              <Tooltip content="Portal-rendered bespoke tooltip">
                <Button variant="ghost">Hover / Focus Tooltip</Button>
              </Tooltip>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                leftIcon={<Bell className="h-3.5 w-3.5" />}
                onClick={() =>
                  toast({
                    title: 'Payload formatted cleanly',
                    description: 'Ready for operator verification on WhatsApp.',
                    tone: 'success',
                  })
                }
              >
                Trigger Success Toast
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  toast({
                    title: 'Reference notice',
                    description: 'NGN rates are quoted live with the operator.',
                    tone: 'warning',
                  })
                }
              >
                Trigger Warning Toast
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-3 rounded-2xl bg-[#05040A]/75 p-4 ring-1 ring-white/5">
                <LoadingIndicator label="Syncing P2P desk rates…" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-10 w-full" />
              </div>

              <ErrorState
                message="Sample recoverable quote warning notice with inline retry trigger."
                onRetry={() =>
                  toast({
                    title: 'Retry dispatched',
                    tone: 'default',
                  })
                }
              />
            </div>

            <EmptyState
              compact
              title="No matching orders"
              description="Reusable empty state panel for filtered lists and explorer tables."
            />
          </div>
        </section>
      </div>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        eyebrow="Showcase Modal"
        title="Bespoke Portal Dialog"
        footer={
          <Button variant="primary" onClick={() => setDialogOpen(false)}>
            Close Dialog
          </Button>
        }
      >
        <p className="text-sm text-[#B6B2C7]">
          Includes body scroll lock, focus trap, Escape dismissal, and WebGL cursor isolation.
        </p>
      </Dialog>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() =>
          toast({ title: 'Confirmed via bespoke dialog', tone: 'success' })
        }
        title="Reset Preview Configuration?"
        description="Replaces native browser confirmation dialogs with a keyboard-accessible ProwlX confirmation modal."
        confirmLabel="Confirm Action"
      />

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Mobile Bottom Sheet"
      >
        <p className="text-sm text-[#B6B2C7]">
          Touch-safe bottom sheet with backdrop click dismissal and safe-area padding.
        </p>
      </BottomSheet>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Side Inspector Drawer"
      >
        <p className="text-sm text-[#B6B2C7]">
          Slide-over drawer sharing the same scroll-lock and focus-trap lifecycle.
        </p>
      </Drawer>
    </div>
  );
};
