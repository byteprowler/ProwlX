import React, { useEffect, useState } from 'react';
import { X, Copy, Check, ExternalLink, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { WhatsAppDispatchResult } from '@/src/types';
import { MOTION_TOKENS } from '@/src/animation/motionTokens';

interface QuotePreviewModalProps {
  open: boolean;
  title: string;
  dispatch: WhatsAppDispatchResult | null;
  onClose: () => void;
}

export const QuotePreviewModal: React.FC<QuotePreviewModalProps> = ({
  open,
  title,
  dispatch,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [dispatch, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleCopy = async () => {
    if (!dispatch) return;
    try {
      await navigator.clipboard.writeText(dispatch.message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <AnimatePresence>
      {open && dispatch && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#030206]/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quote-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{
              duration: MOTION_TOKENS.duration.micro,
              ease: MOTION_TOKENS.ease.predator,
            }}
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-3xl bg-[#0B0A10] p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <p className="text-xs font-medium text-[#A855F7]">
                  Manual Quote Dispatch
                </p>
                <h2
                  id="quote-modal-title"
                  className="mt-1 font-display text-xl font-semibold text-white"
                >
                  {title}
                </h2>
              </div>
              <button
                type="button"
                data-cursor="navigation"
                onClick={onClose}
                aria-label="Close quote preview"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-[#8D899E] transition-colors hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!dispatch.isConfigured && dispatch.configNotice && (
              <div className="mt-4 flex items-start gap-3 rounded-2xl bg-[#D4AF37]/12 p-3.5 text-xs leading-relaxed text-[#F3E5AB]">
                <AlertCircle className="mt-0.5 h-4 w-4 text-[#D4AF37] shrink-0" aria-hidden="true" />
                <p>{dispatch.configNotice}</p>
              </div>
            )}

            <div className="mt-4">
              <p className="mb-2 text-xs text-[#8D899E]">
                Formatted WhatsApp request payload
              </p>
              <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-2xl bg-[#05040A] p-4 font-mono-tabular text-xs leading-relaxed text-[#E8E8F0]">
                {dispatch.message}
              </pre>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[#777484]">
              Transactions are never settled automatically on this site. The
              operator confirms your live NGN rate and transfer steps in chat.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                data-cursor="cta"
                data-cursor-label={copied ? 'Copied' : 'Copy'}
                onClick={handleCopy}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white/10 px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-white/20 whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#C084FC]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Message</span>
                  </>
                )}
              </button>

              {dispatch.isConfigured && dispatch.url ? (
                <a
                  href={dispatch.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="external"
                  data-cursor-label="WhatsApp"
                  className="group inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#E8E8F0] px-6 py-2 text-xs font-semibold text-[#05040A] transition-colors hover:bg-white whitespace-nowrap"
                >
                  <span>Continue to WhatsApp</span>
                  <ExternalLink
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </a>
              ) : (
                <button
                  type="button"
                  data-cursor="cta"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center rounded-full bg-[#E8E8F0] px-6 py-2 text-xs font-semibold text-[#05040A] transition-colors hover:bg-white whitespace-nowrap"
                >
                  Done
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
