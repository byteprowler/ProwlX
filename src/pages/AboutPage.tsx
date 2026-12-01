import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { BUSINESS_CONFIG } from '@/src/config/business';
import { useExperience } from '@/src/context/ExperienceContext';
import {
  KineticHeading,
  MaskedTextReveal,
} from '@/src/components/typography';

export const AboutPage: React.FC = () => {
  const { setStage } = useExperience();

  useEffect(() => {
    setStage('about');
  }, [setStage]);

  return (
    <div className="min-h-screen px-5 pb-24 pt-32 sm:px-8 lg:px-12">
      <div className="pointer-events-auto mx-auto max-w-5xl space-y-20">
        {/* Kinetic Editorial Statement */}
        <KineticHeading
          as="h1"
          trigger="mount"
          treatment="editorial-mask"
          eyebrow="ABOUT PROWLX"
          eyebrowClassName="text-xs font-medium tracking-[0.22em] text-[#A855F7]"
          title="Built for direct digital asset exchange across Nigeria."
          titleClassName="mt-4 font-display text-4xl font-bold leading-[1.02] text-white sm:text-6xl text-balance"
          subtitle="ProwlX bridges cryptocurrency liquidity and digital gift card commerce with direct NGN settlement — pairing spatial product clarity with human-confirmed desk execution."
          subtitleClassName="mt-6 max-w-2xl text-base leading-relaxed text-[#B6B2C7] sm:text-lg"
        />

        {/* Open Typographic Principles */}
        <div className="grid grid-cols-1 gap-10 border-y border-white/10 py-14 md:grid-cols-3">
          <div>
            <span className="font-mono-tabular text-xs text-[#D4AF37]">01</span>
            <MaskedTextReveal
              as="h2"
              mode="word"
              direction="up"
              text="Direct Negotiation"
              className="mt-2 font-display text-xl font-semibold text-white"
            />
            <p className="mt-2 text-sm leading-relaxed text-[#8D899E]">
              Every buy, sell, and gift card order is confirmed live with the
              operator before any transfer begins.
            </p>
          </div>
          <div>
            <span className="font-mono-tabular text-xs text-[#A855F7]">02</span>
            <MaskedTextReveal
              as="h2"
              mode="word"
              direction="up"
              delay={0.05}
              text="Non-Custodial Interface"
              className="mt-2 font-display text-xl font-semibold text-white"
            />
            <p className="mt-2 text-sm leading-relaxed text-[#8D899E]">
              No user accounts, stored funds, or automated smart-contract locks.
              You remain in control of your wallet.
            </p>
          </div>
          <div>
            <span className="font-mono-tabular text-xs text-[#C084FC]">03</span>
            <MaskedTextReveal
              as="h2"
              mode="word"
              direction="up"
              delay={0.1}
              text="NGN Settlement Focus"
              className="mt-2 font-display text-xl font-semibold text-white"
            />
            <p className="mt-2 text-sm leading-relaxed text-[#8D899E]">
              Structured specifically for fast Nigerian Naira settlement across
              verified Layer-1 and stablecoin rails.
            </p>
          </div>
        </div>

        {/* Scope Matrix */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
          <div>
            <h2 className="font-display text-2xl font-semibold text-white">
              What ProwlX Offers Today
            </h2>
            <ul className="mt-5 space-y-3 text-sm text-[#E8E8F0]">
              <li>Buying cryptocurrency from customers with NGN payout</li>
              <li>Selling cryptocurrency to customers on verified rails</li>
              <li>Selling digital gift cards by region and denomination</li>
            </ul>
          </div>

          <div className="rounded-3xl bg-[#0B0A10]/85 p-7">
            <h2 className="font-display text-2xl font-semibold text-white">
              Clear Boundaries
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#8D899E]">
              <li>{BUSINESS_CONFIG.policies.noGiftCardPurchaseFromCustomersNotice}</li>
              <li>{BUSINESS_CONFIG.policies.forexFutureNotice}</li>
              <li>{BUSINESS_CONFIG.policies.securityBoundaryNotice}</li>
            </ul>
            <Link
              to="/exchange"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#E8E8F0] px-5 py-2.5 text-xs font-semibold text-[#05040A] hover:bg-white"
            >
              <span>Open Exchange</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
