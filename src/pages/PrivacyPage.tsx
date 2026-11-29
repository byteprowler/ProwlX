import React, { useEffect } from 'react';
import { BUSINESS_CONFIG } from '@/src/config/business';
import { useExperience } from '@/src/context/ExperienceContext';

export const PrivacyPage: React.FC = () => {
  const { setStage } = useExperience();

  useEffect(() => {
    setStage('legal');
  }, [setStage]);

  return (
    <div className="min-h-screen px-5 pb-24 pt-32 sm:px-8 lg:px-12">
      <div className="pointer-events-auto mx-auto max-w-3xl">
        <p className="text-xs font-medium tracking-[0.22em] text-[#A855F7]">
          DATA HANDLING
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold text-white">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-[#8D899E]">
          {BUSINESS_CONFIG.brand.name} · Client-Side Application
        </p>

        <div className="mt-10 space-y-8 border-t border-white/10 pt-8 text-sm leading-relaxed text-[#B6B2C7]">
          <section>
            <h2 className="font-heading text-lg font-semibold text-white">
              1. Zero Backend Database
            </h2>
            <p className="mt-2">
              ProwlX runs completely in your browser without customer accounts,
              user authentication, or backend databases storing personal trade
              records.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-white">
              2. Public Market Feed Requests
            </h2>
            <p className="mt-2">
              Indicative global cryptocurrency prices are fetched from the public
              CoinGecko API directly by your browser without attaching personal
              identity data.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-white">
              3. WhatsApp Click-to-Chat Dispatch
            </h2>
            <p className="mt-2">
              When you choose to open WhatsApp from a quote request, the order
              parameters you specified are placed into a standard WhatsApp URL
              and governed by WhatsApp&apos;s communications privacy policy.
            </p>
          </section>

          <section>
            <h2 className="font-heading text-lg font-semibold text-white">
              4. Sensitive Data Exclusion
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
