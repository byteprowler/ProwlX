import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ProwlXLogo } from '@/src/components/brand/ProwlXLogo';
import { BUSINESS_CONFIG } from '@/src/config/business';
import { useExperience } from '@/src/context/ExperienceContext';

export const Footer: React.FC = () => {
  const { contact, brand, policies } = BUSINESS_CONFIG;
  const { registerSectionElement } = useExperience();
  const footerRef = useRef<HTMLElement>(null);
  const hasEmail = contact.email.trim().length > 0;
  const hasHours = contact.operatingHours.trim().length > 0;
  const hasSocials = contact.socials.length > 0;

  useEffect(() => {
    registerSectionElement('footer', footerRef.current);
    return () => {
      registerSectionElement('footer', null);
    };
  }, [registerSectionElement]);

  return (
    <footer
      id="site-footer"
      ref={footerRef}
      className="pointer-events-auto relative z-10 w-full overflow-x-clip bg-gradient-to-t from-[#030206] via-[#05040A]/92 to-transparent px-4 pb-12 pt-16 sm:px-8 sm:pt-20 lg:px-12"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="grid grid-cols-1 gap-10 border-t border-white/10 pt-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <ProwlXLogo size={26} tone="violet" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#8D899E]">
              {brand.tagline} Independent Nigerian digital asset exchange desk for
              cryptocurrency trades and digital gift card purchases settled in NGN.
            </p>
            {hasHours && (
              <p className="mt-2 text-xs text-[#E8E8F0]">
                Desk Hours: {contact.operatingHours}
              </p>
            )}
          </div>

          <div className="md:col-span-2">
            <p className="text-xs font-semibold tracking-wide text-[#E8E8F0]">
              Explore
            </p>
            <ul className="mt-3 space-y-1 text-sm text-[#8D899E]">
              <li>
                <Link to="/exchange" className="inline-flex min-h-[36px] items-center transition-colors hover:text-white">
                  Exchange
                </Link>
              </li>
              <li>
                <Link to="/gift-cards" className="inline-flex min-h-[36px] items-center transition-colors hover:text-white">
                  Gift Cards
                </Link>
              </li>
              <li>
                <Link to="/markets" className="inline-flex min-h-[36px] items-center transition-colors hover:text-white">
                  Markets
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <p className="text-xs font-semibold tracking-wide text-[#E8E8F0]">
              Company
            </p>
            <ul className="mt-3 space-y-1 text-sm text-[#8D899E]">
              <li>
                <Link to="/about" className="inline-flex min-h-[36px] items-center transition-colors hover:text-white">
                  About
                </Link>
              </li>
              <li>
                <Link to="/faq" className="inline-flex min-h-[36px] items-center transition-colors hover:text-white">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/contact" className="inline-flex min-h-[36px] items-center transition-colors hover:text-white">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-semibold tracking-wide text-[#E8E8F0]">
              Policies
            </p>
            <ul className="mt-3 space-y-1 text-sm text-[#8D899E]">
              <li>
                <Link to="/terms" className="inline-flex min-h-[36px] items-center transition-colors hover:text-white">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="inline-flex min-h-[36px] items-center transition-colors hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              {hasEmail && (
                <li>
                  <a
                    href={`mailto:${contact.email}`}
                    className="transition-colors hover:text-white"
                  >
                    {contact.email}
                  </a>
                </li>
              )}
              {hasSocials &&
                contact.socials.map((s) => (
                  <li key={s.label}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors hover:text-white"
                    >
                      {s.label}
                    </a>
                  </li>
                ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 text-xs text-[#777484] md:flex-row md:items-center md:justify-between">
          <p className="max-w-3xl leading-relaxed">
            {policies.manualConfirmationNotice} {policies.noGiftCardPurchaseFromCustomersNotice}
          </p>
          <p className="whitespace-nowrap shrink-0">
            © {new Date().getFullYear()} {brand.name}
          </p>
        </div>
      </div>
    </footer>
  );
};
