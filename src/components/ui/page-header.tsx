import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface PageHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Buttons / controls on the right. In `hero` mode use `heroButton` classes for contrast. */
  actions?: React.ReactNode;
  /** Small label or badges above the title. */
  eyebrow?: React.ReactNode;
  back?: { href: string; label: string };
  /** Render inside a gradient band (white text). Use once per page at most, for landing pages. */
  hero?: boolean;
  /** Optional content under the title row (e.g. stats strip) – only rendered in hero mode. */
  children?: React.ReactNode;
  className?: string;
}

/** Glass buttons that read well on the hero gradient. */
export const heroButton = {
  primary:
    'inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-[#1D3557] shadow-[0_8px_20px_-10px_rgb(0_0_0/0.5)] transition hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
  secondary:
    'inline-flex h-10 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 text-sm font-medium text-white backdrop-blur transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
};

export function PageHeader({ title, subtitle, actions, eyebrow, back, hero = false, children, className }: PageHeaderProps) {
  const backLink = back && (
    <Link
      href={back.href}
      data-page-back=""
      className={cn(
        'mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors',
        hero ? 'text-white/75 hover:text-white' : 'text-ink-500 hover:text-ink-900',
      )}
    >
      <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> {back.label}
    </Link>
  );

  const body = (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-2 flex flex-wrap items-center gap-2">{eyebrow}</div>}
        <h1
          className={cn(
            'font-heading text-[1.75rem] font-semibold leading-tight tracking-[-0.035em] sm:text-[2rem]',
            hero ? 'text-white' : 'text-ink-900',
          )}
        >
          {title}
        </h1>
        {subtitle && (
          <p className={cn('mt-1.5 max-w-3xl text-[14px] leading-relaxed', hero ? 'text-white/75' : 'text-ink-500')}>{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );

  if (!hero) {
    return (
      <header className={cn('mb-6', className)}>
        {backLink}
        {body}
      </header>
    );
  }

  return (
    <header
      className={cn(
        'relative isolate mb-6 overflow-hidden rounded-[var(--card-radius)] bg-[image:var(--grad-hero)] px-6 py-7 text-white shadow-[0_20px_40px_-24px_rgb(30_64_175/0.6)] sm:px-8 sm:py-8',
        className,
      )}
    >
      {/* Decorative blooms + dot texture */}
      <span aria-hidden className="pointer-events-none absolute -right-24 -top-28 -z-10 h-80 w-80 rounded-full bg-[#8B5CF6]/40 blur-3xl" />
      <span aria-hidden className="pointer-events-none absolute -bottom-32 left-1/3 -z-10 h-72 w-72 rounded-full bg-[#0EA5E9]/30 blur-3xl" />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-30"
        style={{
          backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.35) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
          maskImage: 'linear-gradient(to left, black, transparent 70%)',
          WebkitMaskImage: 'linear-gradient(to left, black, transparent 70%)',
        }}
      />
      {backLink}
      {body}
      {children && <div className="mt-6">{children}</div>}
    </header>
  );
}
