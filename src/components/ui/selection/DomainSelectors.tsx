import React, { useMemo } from 'react';
import { Globe, Layers } from 'lucide-react';
import { BUSINESS_CONFIG, getNetworksForAsset } from '@/src/config/business';
import {
  CRYPTO_VISUAL_ASSETS,
  GIFT_CARD_VISUAL_ASSETS,
} from '@/src/three/assetRegistry';
import { CryptoSymbol, NetworkId } from '@/src/types';
import {
  Combobox,
  Select,
  SelectOption,
} from '@/src/components/ui/selection/SelectPrimitives';

interface CryptoAssetComboboxProps {
  id?: string;
  value: CryptoSymbol;
  onChange: (symbol: CryptoSymbol) => void;
  ariaLabel?: string;
  mobileBottomSheet?: boolean;
}

export const CryptoAssetCombobox: React.FC<CryptoAssetComboboxProps> = ({
  id,
  value,
  onChange,
  ariaLabel = 'Select cryptocurrency',
  mobileBottomSheet = false,
}) => {
  const options = useMemo<Array<SelectOption<CryptoSymbol>>>(
    () =>
      BUSINESS_CONFIG.cryptoAssets.map((asset) => {
        const visual = CRYPTO_VISUAL_ASSETS[asset.symbol];
        return {
          value: asset.symbol,
          label: asset.name,
          badge: asset.symbol,
          description: asset.description,
          keywords: [
            asset.symbol,
            asset.name,
            asset.category,
            ...asset.supportedNetworks,
          ],
          thumbnailSrc: visual?.logoTexturePath,
        };
      }),
    []
  );

  return (
    <Combobox<CryptoSymbol>
      id={id}
      value={value}
      onChange={onChange}
      options={options}
      ariaLabel={ariaLabel}
      searchPlaceholder="Search BTC, ETH, USDT, SOL…"
      mobileBottomSheet={mobileBottomSheet}
      mobileSheetTitle="Choose Cryptocurrency"
      emptyText="No supported cryptocurrency matches."
    />
  );
};

interface NetworkSelectProps {
  id?: string;
  asset: CryptoSymbol;
  value: NetworkId;
  onChange: (network: NetworkId) => void;
  ariaLabel?: string;
}

export const NetworkSelect: React.FC<NetworkSelectProps> = ({
  id,
  asset,
  value,
  onChange,
  ariaLabel = 'Select compatible blockchain network',
}) => {
  const options = useMemo<Array<SelectOption<NetworkId>>>(() => {
    const nets = getNetworksForAsset(asset);
    return nets.map((net) => ({
      value: net.id,
      label: net.name,
      badge: net.shortLabel,
      description: net.note,
      icon: (
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#D4AF37]/15 text-[#D4AF37] ring-1 ring-[#D4AF37]/30">
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      ),
    }));
  }, [asset]);

  return (
    <Select<NetworkId>
      id={id}
      value={value}
      onChange={onChange}
      options={options}
      ariaLabel={ariaLabel}
      mobileBottomSheet={false}
    />
  );
};

interface GiftCardComboboxProps {
  id?: string;
  value: string;
  onChange: (cardId: string) => void;
  ariaLabel?: string;
  mobileBottomSheet?: boolean;
}

export const GiftCardCombobox: React.FC<GiftCardComboboxProps> = ({
  id,
  value,
  onChange,
  ariaLabel = 'Select digital gift card edition',
  mobileBottomSheet = false,
}) => {
  const options = useMemo<Array<SelectOption<string>>>(
    () =>
      BUSINESS_CONFIG.giftCards.map((card) => {
        const visual = GIFT_CARD_VISUAL_ASSETS[card.id];
        return {
          value: card.id,
          label: card.name,
          badge: card.regions.join(' · '),
          description: card.tagline,
          keywords: [card.brand, card.name, card.category, ...card.regions],
          thumbnailSrc: visual?.frontArtworkPath,
        };
      }),
    []
  );

  return (
    <Combobox<string>
      id={id}
      value={value}
      onChange={onChange}
      options={options}
      ariaLabel={ariaLabel}
      searchPlaceholder="Search Apple, Steam, Amazon, PlayStation…"
      mobileBottomSheet={mobileBottomSheet}
      mobileSheetTitle="Choose Gift Card Brand"
      emptyText="No gift card edition matches."
    />
  );
};

interface RegionSelectProps {
  id?: string;
  regions: string[];
  value: string;
  onChange: (region: string) => void;
  ariaLabel?: string;
}

const REGION_DESCRIPTIONS: Record<string, string> = {
  US: 'United States storefront region',
  UK: 'United Kingdom storefront region',
  EU: 'European Union storefront region',
  CA: 'Canadian storefront region',
  DE: 'Germany storefront region',
};

export const RegionSelect: React.FC<RegionSelectProps> = ({
  id,
  regions,
  value,
  onChange,
  ariaLabel = 'Select gift card region',
}) => {
  const options = useMemo<Array<SelectOption<string>>>(
    () =>
      regions.map((region) => ({
        value: region,
        label: `${region} Storefront`,
        badge: region,
        description: REGION_DESCRIPTIONS[region] ?? 'Regional storefront availability',
        icon: (
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#D4AF37]/15 text-[#D4AF37] ring-1 ring-[#D4AF37]/30">
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        ),
      })),
    [regions]
  );

  return (
    <Select<string>
      id={id}
      value={value}
      onChange={onChange}
      options={options}
      ariaLabel={ariaLabel}
      minMenuWidth={180}
    />
  );
};
