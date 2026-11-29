import React, { useEffect, useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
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
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [modalDispatch, setModalDispatch] = useState<WhatsAppDispatchResult | null>(
    null
  );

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
                    className="mt-1 block text-[#C084FC] hover:underline"
                  >
                    {contact.email}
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
                          className="text-[#C084FC] hover:underline"
                        >
                          {s.label}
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
                    className="mt-2 min-h-[46px] w-full rounded-xl bg-[#05040A]/90 px-4 py-2.5 text-sm text-white placeholder:text-[#777484]/70 focus:outline-none focus:ring-1 focus:ring-[#A855F7]"
                  />
                </div>

                <div>
                  <label htmlFor="contact-topic" className="block text-xs text-[#8D899E]">
                    Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="mt-2 min-h-[46px] w-full rounded-xl bg-[#05040A]/90 px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#A855F7]"
                  >
                    {TOPICS.map((t) => (
                      <option key={t} value={t} className="bg-[#0B0A10]">
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs text-[#8D899E]">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    maxLength={600}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      setError(null);
                    }}
                    placeholder="Tell the operator which asset, region, or question you need confirmed."
                    className="mt-2 w-full rounded-xl bg-[#05040A]/90 px-4 py-3 text-sm text-white placeholder:text-[#777484]/70 focus:outline-none focus:ring-1 focus:ring-[#A855F7]"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs text-[#D4AF37]">
                    {error}
                  </p>
                )}

                <MagneticButton
                  type="submit"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#E8E8F0] px-7 py-3 text-sm font-semibold text-[#05040A] transition-colors hover:bg-white"
                >
                  <span>Prepare WhatsApp Message</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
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
