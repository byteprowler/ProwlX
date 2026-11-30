import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react';
import { BUSINESS_CONFIG } from '@/src/config/business';
import { useExperience } from '@/src/context/ExperienceContext';
import {
  buildEnquiryMessage,
  buildWhatsAppDispatch,
  isWhatsAppConfigured,
} from '@/src/services/whatsapp';
import { WhatsAppDispatchResult } from '@/src/types';
import { QuotePreviewModal } from '@/src/components/common/QuotePreviewModal';
import { MagneticButton } from '@/src/components/common/MagneticButton';

const TOPICS = [
  'Cryptocurrency Exchange Enquiry',
  'Gift Card Availability Enquiry',
  'Large Block / Custom Order',
  'General Question',
];

export const ContactPage: React.FC = () => {
  const { setStage } = useExperience();
  const [name, setName] = useState('');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [topicFocused, setTopicFocused] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [modalDispatch, setModalDispatch] = useState<WhatsAppDispatchResult | null>(
    null
  );
  const messageValid = message.trim().length >= 6 && !error;

  useEffect(() => {
    setStage('contact');
  }, [setStage]);

  const { contact, policies } = BUSINESS_CONFIG;
  const whatsappReady = isWhatsAppConfigured();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || message.trim().length < 6) {
      setError('Please enter a brief message describing your enquiry.');
      return;
    }

    const formatted = buildEnquiryMessage({ name, topic, message });
    setModalDispatch(buildWhatsAppDispatch(formatted));
  };

  return (
    <div className="min-h-screen px-5 pb-20 pt-32 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1440px]">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          <div className="pointer-events-auto lg:col-span-5">
            <p className="text-xs font-medium tracking-[0.22em] text-[#D4AF37]">
              DIRECT OPERATOR DESK
            </p>
            <h1 className="mt-3 font-display text-4xl font-bold text-white sm:text-5xl">
              Speak directly with ProwlX.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#B6B2C7]">
              Every cryptocurrency order and digital gift card request is
              confirmed personally through WhatsApp prior to settlement.
            </p>

            <div className="mt-10 space-y-6 border-t border-white/10 pt-8 text-sm">
              <div>
                <p className="text-xs text-[#8D899E]">WhatsApp Desk</p>
                <p className="mt-1 text-white">
                  {whatsappReady
                    ? 'Ready for direct quote dispatch'
                    : 'Configure whatsappNumber in src/config/business.ts to enable live launch'}
                </p>
              </div>

              {contact.email.trim() && (
                <div>
                  <p className="text-xs text-[#8D899E]">Email</p>
                  <a
                    href={`mailto:${contact.email}`}
                    data-cursor="external"
                    data-cursor-label="Email"
                    className="prowlx-link-underline group mt-1 inline-flex items-center gap-1.5 pb-1.5 text-[#C084FC] transition-colors hover:text-white"
                  >
                    <span>{contact.email}</span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              )}

              {contact.operatingHours.trim() && (
                <div>
                  <p className="text-xs text-[#8D899E]">Hours</p>
                  <p className="mt-1 text-white">{contact.operatingHours}</p>
                </div>
              )}

              {contact.socials.length > 0 && (
                <div>
                  <p className="text-xs text-[#8D899E]">Channels</p>
                  <ul className="mt-1.5 space-y-1.5">
                    {contact.socials.map((s) => (
                      <li key={s.label}>
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-cursor="external"
                          data-cursor-label="Open"
                          className="prowlx-link-underline group inline-flex items-center gap-1.5 pb-1.5 text-[#C084FC] transition-colors hover:text-white"
                        >
                          <span>{s.label}</span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            aria-hidden="true"
                          />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex items-start gap-2.5 pt-2 text-xs text-[#8D899E]">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 text-[#D4AF37] shrink-0"
                  aria-hidden="true"
                />
                <span>{policies.securityBoundaryNotice}</span>
              </div>
            </div>
          </div>

          <div className="pointer-events-auto lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-3xl bg-[#0B0A10]/88 p-6 shadow-2xl sm:p-9"
            >
              <h2 className="font-display text-2xl font-semibold text-white">
                Prepare Direct Enquiry
              </h2>
              <p className="mt-1 text-xs text-[#8D899E]">
                Generates a structured WhatsApp message for the operator.
              </p>

              <div className="mt-6 space-y-5">
                <div>
                  <label htmlFor="contact-name" className="block text-xs text-[#8D899E]">
                    Your Name (Optional)
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Tunde A."
                    className="mt-2 min-h-[46px] w-full rounded-xl bg-[#05040A]/90 px-4 py-2.5 text-sm text-white ring-1 ring-white/5 placeholder:text-[#777484]/70 transition-all hover:ring-white/15 focus:outline-none focus:ring-1 focus:ring-[#A855F7]"
                  />
                </div>

                <div>
                  <label htmlFor="contact-topic" className="block text-xs text-[#8D899E]">
                    Topic
                  </label>
                  <div className="relative mt-2">
                    <select
                      id="contact-topic"
                      value={topic}
                      onFocus={() => setTopicFocused(true)}
                      onBlur={() => setTopicFocused(false)}
                      onChange={(e) => {
                        setTopic(e.target.value);
                        setTopicFocused(false);
                      }}
                      className="min-h-[46px] w-full appearance-none rounded-xl bg-[#05040A]/90 px-4 py-2.5 pr-10 text-sm text-white ring-1 ring-white/5 transition-all hover:ring-white/15 focus:outline-none focus:ring-1 focus:ring-[#A855F7]"
                    >
                      {TOPICS.map((t) => (
                        <option key={t} value={t} className="bg-[#0B0A10]">
                          {t}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className={`pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-transform duration-200 ${
                        topicFocused ? 'rotate-180 text-[#C084FC]' : 'text-[#8D899E]'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="contact-message" className="block text-xs text-[#8D899E]">
                      Message
                    </label>
                    {error ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F59E0B]">
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Minimum 6 characters</span>
                      </span>
                    ) : messageValid ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#34D399]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Ready</span>
                      </span>
                    ) : null}
                  </div>
                  <textarea
                    id="contact-message"
                    rows={5}
                    maxLength={600}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'contact-message-error' : undefined}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      setError(null);
                    }}
                    placeholder="Tell the operator which asset, region, or question you need confirmed."
                    className={`mt-2 w-full rounded-xl bg-[#05040A]/90 px-4 py-3 text-sm text-white placeholder:text-[#777484]/70 transition-all focus:outline-none ${
                      error
                        ? 'ring-1 ring-[#F59E0B]/80'
                        : messageValid
                          ? 'ring-1 ring-[#34D399]/35 focus:ring-[#A855F7]'
                          : 'ring-1 ring-white/5 hover:ring-white/15 focus:ring-[#A855F7]'
                    }`}
                  />
                </div>

                {error && (
                  <p
                    id="contact-message-error"
                    role="alert"
                    className="flex items-center gap-2 text-xs text-[#D4AF37]"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </p>
                )}

                <MagneticButton
                  type="submit"
                  cursorMode="cta"
                  cursorLabel="Prepare"
                  className="group inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#E8E8F0] px-7 py-3 text-sm font-semibold text-[#05040A] transition-colors hover:bg-white"
                >
                  <span>Prepare WhatsApp Message</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </MagneticButton>
              </div>
            </form>
          </div>
        </div>
      </div>

      <QuotePreviewModal
        open={modalDispatch !== null}
        title="General Operator Enquiry"
        dispatch={modalDispatch}
        onClose={() => setModalDispatch(null)}
      />
    </div>
  );
};
