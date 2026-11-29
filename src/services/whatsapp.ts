import { BUSINESS_CONFIG } from '@/src/config/business';
import {
  CryptoQuotePayload,
  EnquiryPayload,
  GiftCardQuotePayload,
  WhatsAppDispatchResult,
} from '@/src/types';

function getConfiguredWhatsAppDigits(): string | null {
  const raw = BUSINESS_CONFIG.contact.whatsappNumber.trim();
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 7 ? digits : null;
}

export function isWhatsAppConfigured(): boolean {
  return getConfiguredWhatsAppDigits() !== null;
}

export function buildWhatsAppDispatch(message: string): WhatsAppDispatchResult {
  const digits = getConfiguredWhatsAppDigits();
  if (!digits) {
    return {
      isConfigured: false,
      url: null,
      message,
      configNotice:
        'Operator WhatsApp number is not configured in src/config/business.ts yet. Copy the formatted request below and configure whatsappNumber for one-click WhatsApp dispatch.',
    };
  }

  return {
    isConfigured: true,
    url: `https://wa.me/${digits}?text=${encodeURIComponent(message)}`,
    message,
    configNotice: null,
  };
}

export function buildCryptoQuoteMessage(payload: CryptoQuotePayload): string {
  const network = BUSINESS_CONFIG.networks[payload.network];
  const networkLabel = network ? network.shortLabel : payload.network.toUpperCase();

  if (payload.direction === 'sell') {
    const lines = [
      'Hello ProwlX,',
      '',
      'I would like to sell cryptocurrency.',
      '',
      `Asset: ${payload.asset}`,
      `Network: ${networkLabel}`,
      `Amount: ${payload.cryptoAmount} ${payload.asset}`,
      `Settlement currency: ${BUSINESS_CONFIG.brand.settlementCurrency}`,
    ];

    if (payload.estimatedUsdt && payload.estimatedUsdt > 0) {
      lines.push(
        `Spot valuation: ~${payload.estimatedUsdt.toLocaleString('en-US', {
          maximumFractionDigits: 2,
        })} USDT (indicative)`
      );
    }

    if (payload.estimatedNgn && payload.estimatedNgn > 0) {
      lines.push(
        `Indicative NGN estimate (${payload.quoteSourceLabel ?? 'reference'}): ₦${Math.round(
          payload.estimatedNgn
        ).toLocaleString('en-NG')} (non-binding)`
      );
    }

    if (payload.notes && payload.notes.trim()) {
      lines.push(`Note: ${payload.notes.trim()}`);
    }

    lines.push('', 'Please confirm the current exchange rate and transaction instructions.');
    return lines.join('\n');
  }

  const lines = [
    'Hello ProwlX,',
    '',
    'I would like to buy cryptocurrency.',
    '',
    `Asset: ${payload.asset}`,
    `Network: ${networkLabel}`,
    `Requested amount: ${payload.cryptoAmount} ${payload.asset}`,
    `Payment currency: ${BUSINESS_CONFIG.brand.settlementCurrency}`,
  ];

  if (payload.estimatedUsdt && payload.estimatedUsdt > 0) {
    lines.push(
      `Spot valuation: ~${payload.estimatedUsdt.toLocaleString('en-US', {
        maximumFractionDigits: 2,
      })} USDT (indicative)`
    );
  }

  if (payload.estimatedNgn && payload.estimatedNgn > 0) {
    lines.push(
      `Indicative NGN estimate (${payload.quoteSourceLabel ?? 'reference'}): ₦${Math.round(
        payload.estimatedNgn
      ).toLocaleString('en-NG')} (non-binding)`
    );
  }

  if (payload.notes && payload.notes.trim()) {
    lines.push(`Note: ${payload.notes.trim()}`);
  }

  lines.push('', 'Please confirm the current exchange rate and settlement instructions.');
  return lines.join('\n');
}

export function buildGiftCardQuoteMessage(payload: GiftCardQuotePayload): string {
  const lines = [
    'Hello ProwlX,',
    '',
    'I would like to purchase a digital gift card.',
    '',
    `Product: ${payload.cardName}`,
    `Region: ${payload.region}`,
    `Denomination: ${payload.denomination}`,
    `Quantity: ${payload.quantity}`,
    `Settlement currency: ${BUSINESS_CONFIG.brand.settlementCurrency}`,
  ];

  if (payload.notes && payload.notes.trim()) {
    lines.push(`Note: ${payload.notes.trim()}`);
  }

  lines.push('', 'Please confirm availability, current rate, and payment instructions.');
  return lines.join('\n');
}

export function buildEnquiryMessage(payload: EnquiryPayload): string {
  return [
    'Hello ProwlX,',
    '',
    `Name: ${payload.name.trim() || 'Prospective Client'}`,
    `Topic: ${payload.topic}`,
    '',
    payload.message.trim(),
  ].join('\n');
}
