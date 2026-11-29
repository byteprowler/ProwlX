import React from 'react';
import { useExperience } from '@/src/context/ExperienceContext';
import { BUSINESS_CONFIG } from '@/src/config/business';

export const UniverseFallback: React.FC = () => {
  const { stage, selectedAsset, selectedCardId } = useExperience();
  const activeCard = BUSINESS_CONFIG.giftCards.find((c) => c.id === selectedCardId);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#05040A]"
    >
      {/* Atmospheric multi-stop radial lighting */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          background:
            stage === 'giftcards'
              ? 'radial-gradient(circle at 30% 45%, rgba(168, 85, 247, 0.24), transparent 55%), radial-gradient(circle at 75% 65%, rgba(212, 175, 55, 0.14), transparent 50%)'
              : 'radial-gradient(circle at 65% 38%, rgba(124, 58, 237, 0.24), transparent 55%), radial-gradient(circle at 25% 72%, rgba(212, 175, 55, 0.14), transparent 50%)',
        }}
      />

      {/* Responsive architectural concentric ring geometry (never overflows narrow viewports) */}
      <div className="absolute left-1/2 top-1/2 h-[min(680px,92vw)] w-[min(680px,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.04]" />
      <div className="absolute left-1/2 top-1/2 h-[min(440px,64vw)] w-[min(440px,64vw)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#A855F7]/15" />

      {/* Quiet spatial asset anchor label in reduced-motion / no-WebGL environments */}
      <div className="absolute bottom-6 left-6 text-xs font-mono-tabular text-white/25">
        {stage === 'giftcards' && activeCard
          ? activeCard.name
          : `${selectedAsset} · Spatial Fallback`}
      </div>
    </div>
  );
};
