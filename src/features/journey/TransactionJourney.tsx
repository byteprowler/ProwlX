import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { KineticHeading } from '@/src/components/typography';

gsap.registerPlugin(ScrollTrigger);

const STAGES = [
  {
    index: '01',
    title: 'Select',
    summary: 'Choose your digital asset, compatible rail, or gift card.',
  },
  {
    index: '02',
    title: 'Request',
    summary: 'Generate a clean WhatsApp quote payload with exact parameters.',
  },
  {
    index: '03',
    title: 'Confirm',
    summary: 'Verify live NGN settlement terms directly with the operator.',
  },
  {
    index: '04',
    title: 'Complete',
    summary: 'Execute and settle manually with direct operator confirmation.',
  },
];

export const TransactionJourney: React.FC = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || !sectionRef.current || !barRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        barRef.current,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 75%',
            end: 'bottom 65%',
            scrub: 0.4,
            onUpdate: (self) => {
              setActiveIdx(Math.min(3, Math.floor(self.progress * 4)));
            },
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div ref={sectionRef} className="pointer-events-auto">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <KineticHeading
          treatment="horizon-expand"
          eyebrow="Settlement Protocol"
          eyebrowClassName="text-xs font-medium text-[#A855F7]"
          title="Direct human execution, zero custodial lock-in."
          titleClassName="mt-2 font-display text-3xl font-semibold text-white sm:text-5xl text-balance"
        />
        <p className="max-w-md text-sm leading-relaxed text-[#8D899E]">
          Every transaction moves through four explicit checkpoints directly with
          the operator.
        </p>
      </div>

      {/* Scroll-driven horizontal laser track */}
      <div className="relative mt-12 h-px w-full bg-white/10" aria-hidden="true">
        <div
          ref={barRef}
          className="absolute inset-0 origin-left bg-gradient-to-r from-[#7C3AED] via-[#C084FC] to-[#D4AF37]"
        />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {STAGES.map((item, idx) => {
          const active = reducedMotion || idx <= activeIdx;
          const isCurrent = idx === activeIdx;
          return (
            <button
              key={item.index}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className="group text-left transition-all duration-300"
              style={{ opacity: active ? 1 : 0.45 }}
            >
              <span
                className={`inline-block font-mono-tabular text-xs font-semibold transition-transform duration-300 ${
                  isCurrent
                    ? 'translate-x-0.5 text-[#D4AF37]'
                    : 'text-[#A855F7]'
                }`}
              >
                {item.index}
              </span>
              <h3
                className={`mt-2 font-display text-2xl font-semibold transition-all duration-300 ${
                  isCurrent ? 'text-white translate-x-0.5' : 'text-[#E8E8F0]'
                }`}
              >
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8D899E]">
                {item.summary}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
