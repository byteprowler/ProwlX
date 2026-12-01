import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Copy, ExternalLink } from 'lucide-react';
import { WhatsAppDispatchResult } from '@/src/types';
import { Button, Dialog, useToast } from '@/src/components/ui';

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
  const { toast } = useToast();

  useEffect(() => {
    setCopied(false);
  }, [dispatch, open]);

  const handleCopy = async () => {
    if (!dispatch) return;
    try {
      await navigator.clipboard.writeText(dispatch.message);
      setCopied(true);
      toast({
        title: 'WhatsApp payload copied',
        description: 'Paste this structured request into your chat with the ProwlX operator.',
        tone: 'success',
      });
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
      toast({
        title: 'Clipboard unavailable',
        description: 'Select and copy the message text manually.',
        tone: 'warning',
      });
    }
  };

  return (
    <Dialog
      open={Boolean(open && dispatch)}
      onClose={onClose}
      eyebrow="Manual Quote Dispatch"
      title={title}
      closeLabel="Close quote preview"
      footer={
        <>
          <Button
            variant="secondary"
            cursorLabel={copied ? 'Copied' : 'Copy'}
            onClick={handleCopy}
            leftIcon={
              copied ? (
                <Check className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )
            }
          >
            {copied ? 'Copied' : 'Copy Message'}
          </Button>

          {dispatch?.isConfigured && dispatch.url ? (
            <a
              href={dispatch.url}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="external"
              data-cursor-label="WhatsApp"
              className="group inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#E8E8F0] px-6 py-2.5 text-xs font-semibold text-[#05040A] transition-colors hover:bg-white whitespace-nowrap"
            >
              <span>Continue to WhatsApp</span>
              <ExternalLink
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          ) : (
            <Button variant="primary" onClick={onClose}>
              Done
            </Button>
          )}
        </>
      }
    >
      {dispatch && (
        <>
          {!dispatch.isConfigured && dispatch.configNotice && (
            <div className="flex items-start gap-3 rounded-2xl bg-[#D4AF37]/12 p-3.5 text-xs leading-relaxed text-[#F3E5AB] ring-1 ring-[#D4AF37]/30">
              <AlertCircle className="mt-0.5 h-4 w-4 text-[#D4AF37] shrink-0" aria-hidden="true" />
              <p>{dispatch.configNotice}</p>
            </div>
          )}

          <div className={!dispatch.isConfigured && dispatch.configNotice ? 'mt-4' : ''}>
            <p className="mb-2 text-xs text-[#8D899E]">
              Formatted WhatsApp request payload
            </p>
            <pre className="prowlx-scrollbar max-h-64 overflow-y-auto whitespace-pre-wrap rounded-2xl bg-[#05040A] p-4 font-mono-tabular text-xs leading-relaxed text-[#E8E8F0] ring-1 ring-white/5">
              {dispatch.message}
            </pre>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-[#777484]">
            Transactions are never settled automatically on this site. The
            operator confirms your live NGN rate and transfer steps in chat.
          </p>
        </>
      )}
    </Dialog>
  );
};
