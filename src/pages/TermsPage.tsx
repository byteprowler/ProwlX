import React, { useEffect } from 'react';
import { BUSINESS_CONFIG } from '@/src/config/business';
import { useExperience } from '@/src/context/ExperienceContext';

export const TermsPage: React.FC = () => {
  const { setStage } = useExperience();

  useEffect(() => {
    setStage('legal');
  }, [setStage]);

  return (
    <div className="min-h-screen px-5 pb-24 pt-32 sm:px-8 lg:px-12">
      <div className="pointer-events-auto mx-auto max-w-3xl">
        <p className="text-xs font-medium tracking-[0.22em] text-[#A855F7]">
          LEGAL FRAMEWORK
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold text-white">
          Terms and Conditions
        </h1>
        <p className="mt-2 text-xs text-[#8D899E]">
          {BUSINESS_CONFIG.brand.name} · {BUSINESS_CONFIG.brand.regionFocus}
        </p>

        <div className="mt-10 space-y-8 border-t border-white/10 pt-8 text-sm leading-relaxed text-[#B6B2C7]">
          <section>
            <h2 className="font-heading text-lg font-semibold text-white">
              1. Storefront &amp; Request Interface
            </h2>
            <p className="mt-2">
              This website acts exclusively as a digital storefront and quote
              request interface for ProwlX. No cryptocurrency trades, fiat
              transfers, or gift card deliveries execute automatically on this
              site.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-white">
              2. Manual Quote Confirmation
            </h2>
            <p className="mt-2">
              All cryptocurrency exchange rates, NGN settlements, and digital
              gift card orders are quoted and confirmed manually via direct
              WhatsApp communication with the ProwlX team.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-white">
              3. Public Market Reference Disclaimer
            </h2>
            <p className="mt-2">
              {BUSINESS_CONFIG.policies.indicativeRateDisclaimer}
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-white">
              4. Network Selection Accuracy
            </h2>
            <p className="mt-2">
              Clients must verify that the blockchain network confirmed with the
              ProwlX team matches their sending or receiving wallet. Transfers
              sent over unsupported networks may be irrecoverable.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-white">
              5. Service Scope
            </h2>
            <p className="mt-2">
              {BUSINESS_CONFIG.policies.noGiftCardPurchaseFromCustomersNotice}{' '}
              {BUSINESS_CONFIG.policies.forexFutureNotice}
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-white">
              6. Security Boundaries
            </h2>
            <p className="mt-2">
              {BUSINESS_CONFIG.policies.securityBoundaryNotice}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
