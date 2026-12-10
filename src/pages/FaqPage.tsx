import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useExperience } from '@/src/context/ExperienceContext';
import { Accordion, AccordionItemData } from '@/src/components/ui';
import { KineticHeading } from '@/src/components/typography';

const FAQ_ITEMS: AccordionItemData[] = [
  {
    id: 'process',
    question: 'How does ProwlX process cryptocurrency trades?',
    answer:
      'ProwlX confirms every order personally. Setting up a trade prepares a structured WhatsApp message so our team can confirm the live NGN exchange rate and exact transfer steps directly with you.',
  },
  {
    id: 'ticker',
    question: 'Are ticker prices guaranteed ProwlX execution rates?',
    answer:
      'No. Market prices shown on the site come from public market feeds for reference only. Final ProwlX NGN rates are confirmed directly on WhatsApp.',
  },
  {
    id: 'custody',
    question: 'Does ProwlX hold customer accounts or wallets?',
    answer:
      'No. This interface has no user login, database, or custodial wallet. Every trade moves directly with your own wallet.',
  },
  {
    id: 'giftcards',
    question: 'Can I sell gift cards to ProwlX?',
    answer:
      'No. ProwlX currently sells digital gift cards to customers and does not buy gift cards from customers.',
  },
  {
    id: 'networks',
    question: 'Why must I pick a specific blockchain network?',
    answer:
      'Sending assets over an incompatible network can result in permanent loss. ProwlX restricts options strictly to networks supported for your chosen coin.',
  },
  {
    id: 'fx',
    question: 'Are foreign exchange (FX) services active?',
    answer: 'No. Foreign exchange services are not currently offered on ProwlX.',
  },
  {
    id: 'security',
    question: 'What sensitive data will ProwlX never request?',
    answer:
      'ProwlX never requests wallet seed phrases, private keys, gift card redemption PINs, or personal banking passwords.',
  },
];

export const FaqPage: React.FC = () => {
  const { setStage } = useExperience();

  useEffect(() => {
    setStage('about');
  }, [setStage]);

  const items = useMemo(() => FAQ_ITEMS, []);

  return (
    <div className="min-h-screen px-5 pb-24 pt-32 sm:px-8 lg:px-12">
      <div className="pointer-events-auto mx-auto max-w-4xl">
        <KineticHeading
          as="h1"
          trigger="mount"
          treatment="slab-shift"
          eyebrow="FREQUENTLY ASKED QUESTIONS"
          eyebrowClassName="text-xs font-medium tracking-[0.22em] text-[#A855F7]"
          title="Frequently Asked Questions"
          titleClassName="mt-3 font-display text-4xl font-bold text-white sm:text-5xl"
        />

        <Accordion
          items={items}
          defaultOpenId="process"
          className="mt-10"
        />

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#8D899E]">
            Need a live asset rate or gift card region confirmed?
          </p>
          <Link
            to="/contact"
            data-cursor="cta"
            className="rounded-full bg-[#E8E8F0] px-6 py-2.5 text-xs font-semibold text-[#05040A] transition-colors hover:bg-white"
          >
            Contact ProwlX
          </Link>
        </div>
      </div>
    </div>
  );
};
