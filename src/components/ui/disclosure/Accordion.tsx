import React, { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { MOTION_TOKENS } from '@/src/animation/motionTokens';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { cn } from '@/src/components/ui/tokens';

export interface AccordionItemData {
  id: string;
  question: string;
  answer: React.ReactNode;
}

interface AccordionProps {
  items: AccordionItemData[];
  defaultOpenId?: string | null;
  className?: string;
}

export const Accordion: React.FC<AccordionProps> = ({
  items,
  defaultOpenId = null,
  className,
}) => {
  const baseId = useId();
  const reducedMotion = useReducedMotion();
  const [openId, setOpenId] = useState<string | null>(defaultOpenId);

  return (
    <div className={cn('divide-y divide-white/10 border-y border-white/10', className)}>
      {items.map((item) => {
        const isOpen = openId === item.id;
        const triggerId = `${baseId}-trig-${item.id}`;
        const panelId = `${baseId}-panel-${item.id}`;

        return (
          <div key={item.id} className="py-5">
            <button
              id={triggerId}
              type="button"
              data-cursor="cta"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpenId(isOpen ? null : item.id)}
              className="flex w-full items-center justify-between gap-4 rounded-xl py-1 text-left transition-colors hover:text-[#C084FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]"
            >
              <span className="font-heading text-lg font-semibold text-white">
                {item.question}
              </span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 shrink-0 text-[#A855F7] transition-transform duration-200',
                  isOpen && 'rotate-180'
                )}
                aria-hidden="true"
              />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.24,
                    ease: MOTION_TOKENS.ease.predator,
                  }}
                  className="overflow-hidden"
                >
                  <div className="pt-3 text-sm leading-relaxed text-[#B6B2C7]">
                    {item.answer}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
};
