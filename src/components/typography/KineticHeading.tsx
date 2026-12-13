import React, { useRef } from 'react';
import { motion, useInView } from 'motion/react';
import { MOTION_TOKENS, TYPOGRAPHY_TOKENS } from '@/src/animation/motionTokens';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { MaskedTextReveal } from '@/src/components/typography/MaskedTextReveal';
import { ScrollText } from '@/src/components/typography/SpatialText';
import { cn } from '@/src/components/ui/tokens';

interface AnimatedLabelProps {
  children: React.ReactNode;
  className?: string;
  trigger?: 'mount' | 'inView';
  direction?: 'left' | 'up';
}

export const AnimatedLabel: React.FC<AnimatedLabelProps> = ({
  children,
  className,
  trigger = 'inView',
  direction = 'left',
}) => {
  const ref = useRef<HTMLParagraphElement>(null);
  const reducedMotion = useReducedMotion();
  const inView = useInView(ref, { amount: 0.2, once: false });
  const active = trigger === 'mount' || inView;

  if (reducedMotion) {
    return <p className={className}>{children}</p>;
  }

  const hiddenX = direction === 'left' ? -12 : 0;
  const hiddenY = direction === 'up' ? 8 : 0;

  return (
    <motion.p
      ref={ref}
      initial={{ opacity: 0, x: hiddenX, y: hiddenY }}
      animate={
        active
          ? { opacity: 1, x: 0, y: 0 }
          : { opacity: 0.12, x: hiddenX, y: hiddenY }
      }
      transition={{
        duration: TYPOGRAPHY_TOKENS.eyebrowDuration,
        ease: MOTION_TOKENS.ease.predator,
      }}
      className={cn('will-change-transform', className)}
    >
      {children}
    </motion.p>
  );
};

interface DirectionalTextProps {
  /** Keyed label string (e.g., CTA swaps or state toggles) */
  text: string;
  direction?: 'up' | 'down';
  className?: string;
}

export const DirectionalText: React.FC<DirectionalTextProps> = ({
  text,
  direction = 'up',
  className,
}) => {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={cn('inline-block align-baseline [clip-path:inset(0)]', className)}>
      <motion.span
        key={text}
        initial={{
          opacity: 0.2,
          y: direction === 'up' ? 10 : -10,
        }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: TYPOGRAPHY_TOKENS.directionalShiftDuration,
          ease: MOTION_TOKENS.ease.predator,
        }}
        className="inline-block will-change-transform"
      >
        {text}
      </motion.span>
    </span>
  );
};

export type HeadingTreatment =
  | 'editorial-mask'
  | 'orbital-sweep'
  | 'slab-shift'
  | 'horizon-expand'
  | 'focus-depth';

interface KineticHeadingProps {
  title: string;
  as?: 'h1' | 'h2' | 'h3';
  eyebrow?: string;
  eyebrowClassName?: string;
  subtitle?: string;
  subtitleClassName?: string;
  treatment?: HeadingTreatment;
  trigger?: 'mount' | 'inView';
  scrollDrift?: boolean;
  className?: string;
  titleClassName?: string;
}

/**
 * Coordinates section and route headings across ProwlX with differentiated
 * motion grammars rather than uniform fade-ups.
 */
export const KineticHeading: React.FC<KineticHeadingProps> = ({
  title,
  as = 'h2',
  eyebrow,
  eyebrowClassName,
  subtitle,
  subtitleClassName,
  treatment = 'editorial-mask',
  trigger = 'inView',
  scrollDrift = false,
  className,
  titleClassName,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const inView = useInView(containerRef, { amount: 0.14, once: false });
  const visible = trigger === 'mount' || inView;

  const renderTitle = () => {
    const HeadingTag = as;

    if (reducedMotion) {
      return <HeadingTag className={titleClassName}>{title}</HeadingTag>;
    }

    switch (treatment) {
      case 'orbital-sweep':
        return (
          <MaskedTextReveal
            as={HeadingTag}
            text={title}
            mode="word"
            direction="left"
            trigger={trigger}
            delay={eyebrow ? 0.05 : 0}
            duration={TYPOGRAPHY_TOKENS.standardHeadingDuration}
            className={titleClassName}
          />
        );

      case 'slab-shift':
        return (
          <MaskedTextReveal
            as={HeadingTag}
            text={title}
            mode="char"
            direction="up"
            trigger={trigger}
            delay={eyebrow ? 0.04 : 0}
            duration={0.38}
            className={titleClassName}
          />
        );

      case 'horizon-expand':
        return (
          <MaskedTextReveal
            as={HeadingTag}
            text={title}
            mode="word"
            direction="up"
            trigger={trigger}
            delay={eyebrow ? 0.06 : 0}
            duration={TYPOGRAPHY_TOKENS.lineDuration}
            className={titleClassName}
          />
        );

      case 'focus-depth':
        return (
          <HeadingTag className={titleClassName}>
            <motion.span
              initial={{ opacity: 0, scale: 0.975, y: 10 }}
              animate={
                visible
                  ? { opacity: 1, scale: 1, y: 0 }
                  : { opacity: 0.12, scale: 0.985, y: 8 }
              }
              transition={{
                duration: TYPOGRAPHY_TOKENS.lineDuration,
                delay: eyebrow ? 0.05 : 0,
                ease: MOTION_TOKENS.ease.predator,
              }}
              className="inline-block will-change-transform"
            >
              {title}
            </motion.span>
          </HeadingTag>
        );

      case 'editorial-mask':
      default:
        return (
          <MaskedTextReveal
            as={HeadingTag}
            text={title}
            mode="word"
            direction="up"
            trigger={trigger}
            delay={eyebrow ? 0.05 : 0}
            duration={TYPOGRAPHY_TOKENS.standardHeadingDuration}
            className={titleClassName}
          />
        );
    }
  };

  const innerContent = (
    <div ref={containerRef} className={className}>
      {eyebrow && (
        <AnimatedLabel
          trigger={trigger}
          direction={treatment === 'horizon-expand' ? 'up' : 'left'}
          className={eyebrowClassName}
        >
          {eyebrow}
        </AnimatedLabel>
      )}

      {renderTitle()}

      {subtitle && (
        <motion.p
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={
            reducedMotion || visible
              ? { opacity: 1, y: 0 }
              : { opacity: 0.25, y: 6 }
          }
          transition={{
            duration: reducedMotion ? 0 : TYPOGRAPHY_TOKENS.supportingDuration,
            delay: reducedMotion ? 0 : visible ? 0.1 : 0,
            ease: MOTION_TOKENS.ease.settled,
          }}
          className={subtitleClassName}
        >
          {subtitle}
        </motion.p>
      )}
    </div>
  );

  if (scrollDrift) {
    return <ScrollText variant="band">{innerContent}</ScrollText>;
  }

  return innerContent;
};
