import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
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
                <Link
                  to="/exchange"
                  data-cursor="navigation"
                  className="prowlx-link-underline inline-flex min-h-[36px] items-center transition-colors hover:text-white"
                >
                  Exchange
                </Link>
              </li>
              <li>
                <Link
                  to="/gift-cards"
                  data-cursor="navigation"
                  className="prowlx-link-underline inline-flex min-h-[36px] items-center transition-colors hover:text-white"
                >
                  Gift Cards
                </Link>
              </li>
              <li>
                <Link
                  to="/markets"
                  data-cursor="navigation"
                  className="prowlx-link-underline inline-flex min-h-[36px] items-center transition-colors hover:text-white"
                >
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
                <Link
                  to="/about"
                  data-cursor="navigation"
                  className="prowlx-link-underline inline-flex min-h-[36px] items-center transition-colors hover:text-white"
                >
                  About
                </Link>
              </li>
              <li>
                <Link
                  to="/faq"
                  data-cursor="navigation"
                  className="prowlx-link-underline inline-flex min-h-[36px] items-center transition-colors hover:text-white"
                >
                  FAQ
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  data-cursor="navigation"
                  className="prowlx-link-underline inline-flex min-h-[36px] items-center transition-colors hover:text-white"
                >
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
                <Link
                  to="/terms"
                  data-cursor="navigation"
                  className="prowlx-link-underline inline-flex min-h-[36px] items-center transition-colors hover:text-white"
                >
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy"
                  data-cursor="navigation"
                  className="prowlx-link-underline inline-flex min-h-[36px] items-center transition-colors hover:text-white"
                >
                  Privacy Policy
                </Link>
              </li>
              {hasEmail && (
                <li>
                  <a
                    href={`mailto:${contact.email}`}
                    data-cursor="external"
                    data-cursor-label="Email"
                    className="prowlx-link-underline group inline-flex min-h-[36px] items-center gap-1 transition-colors hover:text-white"
                  >
                    <span>{contact.email}</span>
                    <ArrowUpRight
                      className="h-3 w-3 opacity-70 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                      aria-hidden="true"
                    />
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
                      data-cursor="external"
                      data-cursor-label="Open"
                      className="prowlx-link-underline group inline-flex min-h-[36px] items-center gap-1 transition-colors hover:text-white"
                    >
                      <span>{s.label}</span>
                      <ArrowUpRight
                        className="h-3 w-3 opacity-70 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                        aria-hidden="true"
                      />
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
