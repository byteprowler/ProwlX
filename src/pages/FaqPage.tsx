import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useExperience } from '@/src/context/ExperienceContext';
import { MOTION_TOKENS } from '@/src/animation/motionTokens';

const FAQ_ITEMS = [
  {
    q: 'How does ProwlX process cryptocurrency trades?',
    a: 'ProwlX is a manually confirmed desk. Configuring an order generates a structured WhatsApp quote message so the operator can confirm the live NGN exchange rate and exact settlement details directly with you.',
  },
  {
    q: 'Are ticker prices guaranteed ProwlX execution rates?',
    a: 'No. Market prices shown on the site come from a public CoinGecko reference feed for orientation only. Final ProwlX NGN rates are confirmed directly in WhatsApp.',
  },
  {
    q: 'Does ProwlX hold customer accounts or wallets?',
    a: 'No. This interface has no user login, database, or custodial wallet. Every trade settles directly between your wallet and the desk.',
  },
  {
    q: 'Can I sell gift cards to ProwlX?',
    a: 'No. ProwlX currently sells digital gift cards to customers and does not buy gift cards from customers.',
  },
  {
    q: 'Why must I pick a specific blockchain network?',
    a: 'Sending assets over an incompatible network can result in permanent loss. ProwlX restricts network options strictly to rails supported for your chosen token.',
  },
  {
    q: 'Are foreign exchange (FX) services active?',
    a: 'No. Foreign exchange services are not currently offered on ProwlX.',
  },
  {
    q: 'What sensitive data will ProwlX never request?',
    a: 'ProwlX never requests wallet seed phrases, private keys, gift card redemption PINs, or personal banking passwords.',
  },
];

export const FaqPage: React.FC = () => {
  const { setStage } = useExperience();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  useEffect(() => {
    setStage('about');
  }, [setStage]);

  return (
    <div className="min-h-screen px-5 pb-24 pt-32 sm:px-8 lg:px-12">
      <div className="pointer-events-auto mx-auto max-w-4xl">
        <p className="text-xs font-medium tracking-[0.22em] text-[#A855F7]">
          FREQUENTLY ASKED QUESTIONS
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold text-white sm:text-5xl">
          Operational Clarity
        </h1>

        <div className="mt-10 divide-y divide-white/10 border-y border-white/10">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q} className="py-5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left"
                >
                  <span className="font-heading text-lg font-semibold text-white">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#A855F7] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{
                        duration: 0.25,
                        ease: MOTION_TOKENS.ease.predator,
                      }}
                      className="overflow-hidden"
                    >
                      <p className="pt-3 text-sm leading-relaxed text-[#B6B2C7]">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#8D899E]">
            Need a live asset rate or card region confirmed?
          </p>
          <Link
            to="/contact"
            className="rounded-full bg-[#E8E8F0] px-6 py-2.5 text-xs font-semibold text-[#05040A] hover:bg-white"
          >
            Message Operator
          </Link>
        </div>
      </div>
    </div>
  );
};
