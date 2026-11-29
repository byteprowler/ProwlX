import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useExperience } from '@/src/context/ExperienceContext';

export const NotFoundPage: React.FC = () => {
  const { setStage } = useExperience();

  useEffect(() => {
    setStage('hero');
  }, [setStage]);

  return (
    <div className="flex min-h-[82vh] items-center justify-center px-5 py-24">
      <div className="pointer-events-auto max-w-lg text-center">
        <p className="font-mono-tabular text-xs tracking-widest text-[#D4AF37]">
          404 · PAGE NOT FOUND
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold text-white sm:text-5xl">
          Signal lost in orbit.
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[#8D899E]">
          The requested route does not exist. Return to the main Digital Asset
          Universe or launch the Cryptocurrency Exchange Terminal.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#0B0A10]/90 px-6 py-2.5 text-xs font-medium text-white hover:bg-white/15"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Universe</span>
          </Link>
          <Link
            to="/exchange"
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#E8E8F0] px-6 py-2.5 text-xs font-semibold text-[#05040A] hover:bg-white"
          >
            <span>Open Exchange</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
};
