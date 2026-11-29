import React from 'react';

export type LogoTone = 'violet' | 'gold' | 'monochrome';

interface ProwlXSymbolProps {
  className?: string;
  tone?: LogoTone;
  size?: number;
}

export const ProwlXSymbol: React.FC<ProwlXSymbolProps> = ({
  className = '',
  tone = 'violet',
  size = 32,
}) => {
  const primaryFill =
    tone === 'gold' ? '#D4AF37' : tone === 'monochrome' ? '#E8E8F0' : '#E8E8F0';
  const secondaryFill =
    tone === 'gold' ? '#9C7B16' : tone === 'monochrome' ? '#777484' : '#7C3AED';
  const highlightStroke =
    tone === 'gold' ? '#F3E5AB' : tone === 'monochrome' ? '#E8E8F0' : '#C084FC';
  const inlayFill =
    tone === 'gold' ? '#E8E8F0' : tone === 'monochrome' ? '#E8E8F0' : '#D4AF37';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Upper-left predatory blade with angled claw cutaway */}
      <path
        d="M5 7L17.5 7L24 16.5L19.5 21.5L11.5 11.5L5 7Z"
        fill={primaryFill}
      />
      <path
        d="M5 13L11.5 13L17.5 21.5L13.5 25L5 13Z"
        fill={secondaryFill}
      />

      {/* Lower-right counter-blade */}
      <path
        d="M43 41L30.5 41L24 31.5L28.5 26.5L36.5 36.5L43 41Z"
        fill={primaryFill}
      />
      <path
        d="M43 35L36.5 35L30.5 26.5L34.5 23L43 35Z"
        fill={secondaryFill}
      />

      {/* Upper-right precision fang wing */}
      <path
        d="M43 7L32.5 7L25.5 17.5L29 21L38.5 11.5L43 7Z"
        fill={secondaryFill}
      />
      <path
        d="M27.2 22.8L37.5 13L42 13L30.5 24.5L27.2 22.8Z"
        fill={highlightStroke}
      />

      {/* Lower-left precision anchor wing */}
      <path
        d="M5 41L15.5 41L22.5 30.5L19 27L9.5 36.5L5 41Z"
        fill={secondaryFill}
      />
      <path
        d="M20.8 25.2L10.5 35L6 35L17.5 23.5L20.8 25.2Z"
        fill={highlightStroke}
      />

      {/* Central Predator Diamond Negative-Space Inlay */}
      <path d="M24 19.5L27.5 24L24 28.5L20.5 24L24 19.5Z" fill={inlayFill} />
    </svg>
  );
};

interface ProwlXLogoProps {
  tone?: LogoTone;
  showWordmark?: boolean;
  size?: number;
  className?: string;
}

export const ProwlXLogo: React.FC<ProwlXLogoProps> = ({
  tone = 'violet',
  showWordmark = true,
  size = 28,
  className = '',
}) => {
  const xAccent =
    tone === 'gold'
      ? 'text-[#D4AF37]'
      : tone === 'monochrome'
        ? 'text-[#E8E8F0]'
        : 'text-[#A855F7]';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <ProwlXSymbol tone={tone} size={size} className="shrink-0" />
      {showWordmark && (
        <span className="font-display text-lg font-semibold tracking-tight text-[#E8E8F0] whitespace-nowrap shrink-0">
          Prowl<span className={xAccent}>X</span>
        </span>
      )}
    </span>
  );
};
