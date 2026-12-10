'use client';

import type React from 'react';
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { modalStyles } from '@/components/ui/modal-chrome';
import { ToneIcon, type Tone } from '@/lib/tones';
import styles from './fitt.module.css';

export function DialogChrome({
  kicker,
  title,
  meta,
  icon,
  tone = 'ocean',
  tabs,
  onClose,
  children,
}: {
  kicker: string;
  title: string;
  meta?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: Tone;
  tabs: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const dlgRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    lastFocus.current = document.activeElement as HTMLElement;
    closeRef.current?.focus();
    return () => {
      lastFocus.current?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab' && dlgRef.current) {
        const focusable = Array.from(dlgRef.current.querySelectorAll<HTMLElement>('button,select,textarea,[href]')).filter(el => el.offsetParent);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className={modalStyles.overlay} aria-hidden="false" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={cn(modalStyles.panel, 'max-w-[720px]')} role="dialog" aria-modal="true" aria-labelledby="fittDlgTitle" ref={dlgRef}>
        {/* Mirrors modal-chrome's ModalHeader; local so the close button keeps its focus ref and the title its id. */}
        <div className="relative shrink-0 px-6 pb-4 pt-5">
          <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-[image:var(--grad-hero)]" />
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              {icon && <ToneIcon tone={tone} icon={icon} gradient />}
              <div className="min-w-0">
                <div className="text-[12px] font-medium text-[#667085]">{kicker}</div>
                <h2 id="fittDlgTitle" className="mt-0.5 font-heading text-lg font-semibold leading-snug tracking-[-0.02em] text-[#101828]">{title}</h2>
                {meta && <div className="mt-2">{meta}</div>}
              </div>
            </div>
            <button
              type="button"
              aria-label="Close"
              ref={closeRef}
              onClick={onClose}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#667085] transition-colors hover:bg-[#F2F4F7] hover:text-[#101828] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              <X className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>
        <div className={styles.dtabs} role="tablist">{tabs}</div>
        <div className={styles.dlgB}>{children}</div>
      </div>
    </div>
  );
}
