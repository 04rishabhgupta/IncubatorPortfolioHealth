import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ToneIcon, type Tone } from '@/lib/tones';

/**
 * Shared look for the hand-built `fixed inset-0` modals (mentor connect, demo day, submissions,
 * startup edit/upload). Keep each modal's own structure and logic; swap only its chrome to these.
 *
 *   <div className={modalStyles.overlay} onClick={close}>
 *     <div className={cn(modalStyles.panel, 'max-w-lg')} onClick={(e) => e.stopPropagation()}>
 *       <ModalHeader icon={Send} tone="violet" title="…" subtitle="…" onClose={close} />
 *       <div className={modalStyles.body}>…</div>
 *       <div className={modalStyles.footer}>…buttons…</div>
 *     </div>
 *   </div>
 */
export const modalStyles = {
  overlay:
    'fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/45 p-4 backdrop-blur-[2px] animate-in fade-in-0 duration-150',
  panel:
    'relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_24px_60px_-20px_rgb(16_24_40/0.45)] ring-1 ring-black/5 animate-in fade-in-0 zoom-in-95 duration-150',
  body: 'min-h-0 flex-1 overflow-y-auto px-6 py-5',
  footer: 'flex flex-col-reverse gap-2 border-t border-[#F0F2F5] bg-[#FAFBFC] px-6 py-4 sm:flex-row sm:justify-end',
  label: 'mb-1.5 block text-[13px] font-medium text-[#344054]',
  field:
    'h-11 w-full rounded-xl border border-[#D0D5DD] bg-white px-3.5 text-sm text-[#101828] placeholder:text-[#98A2B3] outline-none transition-[border-color,box-shadow] focus:border-[#457B9D] focus:shadow-[0_0_0_4px_rgb(69_123_157/0.14)]',
  textarea:
    'w-full rounded-xl border border-[#D0D5DD] bg-white px-3.5 py-2.5 text-sm text-[#101828] placeholder:text-[#98A2B3] outline-none transition-[border-color,box-shadow] focus:border-[#457B9D] focus:shadow-[0_0_0_4px_rgb(69_123_157/0.14)]',
};

export function ModalHeader({
  title,
  subtitle,
  icon,
  tone = 'ocean',
  onClose,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: Tone;
  onClose?: () => void;
  className?: string;
}) {
  return (
    <div className={cn('relative shrink-0 border-b border-[#F0F2F5] px-6 pb-4 pt-5', className)}>
      {/* Thin brand edge along the top */}
      <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-[image:var(--grad-hero)]" />
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {icon && <ToneIcon tone={tone} icon={icon} gradient />}
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-semibold leading-snug tracking-[-0.02em] text-[#101828]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-[#667085]">{subtitle}</p>}
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#667085] transition-colors hover:bg-[#F2F4F7] hover:text-[#101828]"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        )}
      </div>
    </div>
  );
}
