import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Coins,
  Gift,
  HelpCircle,
  Layers,
  MessageSquareText,
  ShieldCheck,
  User,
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
import {
  Field,
  Select,
  SelectOption,
  Textarea,
  TextInput,
} from '@/src/components/ui';
import { KineticHeading } from '@/src/components/typography';

const TOPIC_OPTIONS: Array<SelectOption<string>> = [
  {
    value: 'Cryptocurrency Exchange Enquiry',
    label: 'Cryptocurrency Exchange Enquiry',
    description: 'Buy or sell BTC, ETH, USDT, SOL, BNB, or USDC with NGN settlement',
    icon: <Coins className="h-4 w-4 text-[#C084FC]" aria-hidden="true" />,
  },
  {
    value: 'Gift Card Availability Enquiry',
    label: 'Gift Card Availability Enquiry',
    description: 'Check regional stock and denominations prior to purchase',
    icon: <Gift className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />,
  },
  {
    value: 'Large Block / Custom Order',
    label: 'Large Block / Custom Order',
    description: 'Direct operator quote above standard desk limits',
    icon: <Layers className="h-4 w-4 text-[#A855F7]" aria-hidden="true" />,
  },
  {
    value: 'General Question',
    label: 'General Question',
    description: 'Settlement rails, operating scope, or verification guidance',
    icon: <HelpCircle className="h-4 w-4 text-[#8D899E]" aria-hidden="true" />,
  },
];

export const ContactPage: React.FC = () => {
  const { setStage } = useExperience();
  const [name, setName] = useState('');
  const [topic, setTopic] = useState(TOPIC_OPTIONS[0].value);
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
      setError('Please enter a brief message describing your enquiry (minimum 6 characters).');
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
            <KineticHeading
              as="h1"
              trigger="mount"
              treatment="orbital-sweep"
              eyebrow="DIRECT OPERATOR DESK"
              eyebrowClassName="text-xs font-medium tracking-[0.22em] text-[#D4AF37]"
              title="Speak directly with ProwlX."
              titleClassName="mt-3 font-display text-4xl font-bold text-white sm:text-5xl"
              subtitle="Every cryptocurrency order and digital gift card request is confirmed personally through WhatsApp prior to settlement."
              subtitleClassName="mt-4 text-base leading-relaxed text-[#B6B2C7]"
            />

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
              className="rounded-3xl bg-[#0B0A10]/88 p-6 shadow-2xl ring-1 ring-white/5 sm:p-9"
            >
              <h2 className="font-display text-2xl font-semibold text-white">
                Prepare Direct Enquiry
              </h2>
              <p className="mt-1 text-xs text-[#8D899E]">
                Generates a structured WhatsApp message for the operator.
              </p>

              <div className="mt-6 space-y-5">
                <Field label="Your Name" optionalTag="Optional" htmlFor="contact-name">
                  <TextInput
                    id="contact-name"
                    type="text"
                    maxLength={80}
                    leadingIcon={<User className="h-4 w-4" />}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Tunde A."
                  />
                </Field>

                <Field label="Topic" htmlFor="contact-topic">
                  <Select<string>
                    id="contact-topic"
                    value={topic}
                    onChange={setTopic}
                    options={TOPIC_OPTIONS}
                    ariaLabel="Enquiry topic"
                    leadingIcon={<MessageSquareText className="h-4 w-4" />}
                    mobileBottomSheet={false}
                  />
                </Field>

                <Field
                  label="Message"
                  htmlFor="contact-message"
                  error={error}
                  errorId="contact-message-error"
                  valid={messageValid}
                  validLabel="Ready"
                >
                  <Textarea
                    id="contact-message"
                    rows={5}
                    minHeightPx={136}
                    maxHeightPx={260}
                    autoResize
                    customResizable
                    showCount
                    maxLength={600}
                    state={error ? 'error' : messageValid ? 'success' : 'default'}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'contact-message-error' : undefined}
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      setError(null);
                    }}
                    placeholder="Tell the operator which asset, region, or question you need confirmed."
                  />
                </Field>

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
