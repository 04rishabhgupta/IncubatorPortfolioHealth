import * as React from 'react';
import { cn } from '@/lib/utils';
import type { Band } from '@/types';
import { bandFromPct } from '@/lib/oversight';

/**
 * Folio OS tone system. Every accent colour in the dashboard comes from here, and each
 * tone has one meaning so colour carries information:
 *   ocean   = portfolio, counts, info
 *   emerald = healthy, positive, funding
 *   violet  = AI, assessments, mentors
 *   amber   = watch, pending, runway
 *   rose    = at risk, red flags, critical
 *   neutral = everything else
 * Gradients and tints are CSS variables defined in src/app/globals.css (`--grad-*`, `--tint-*`).
 */
export type Tone = 'ocean' | 'emerald' | 'violet' | 'amber' | 'rose' | 'neutral';
export type AccentTone = Exclude<Tone, 'neutral'>;

type ToneClasses = {
  /** Gradient fill: use with white text (dark stop sits top-left, under the text). */
  grad: string;
  /** Soft tint: background + readable foreground, for badges, chips, icon wells. */
  soft: string;
  /** Inset ring in the tone's light shade, pairs with `soft`. */
  ring: string;
  /** Foreground only. */
  text: string;
  /** Small solid dot / bar fill. */
  solid: string;
  /** Raw colour for SVG / charts. */
  hex: string;
};

export const TONES: Record<Tone, ToneClasses> = {
  ocean: {
    grad: 'bg-[image:var(--grad-ocean)]',
    soft: 'bg-[var(--tint-ocean-bg)] text-[var(--tint-ocean-fg)]',
    ring: 'ring-1 ring-inset ring-[var(--tint-ocean-ring)]',
    text: 'text-[var(--tint-ocean-fg)]',
    solid: 'bg-[#2563EB]',
    hex: '#2563EB',
  },
  emerald: {
    grad: 'bg-[image:var(--grad-emerald)]',
    soft: 'bg-[var(--tint-emerald-bg)] text-[var(--tint-emerald-fg)]',
    ring: 'ring-1 ring-inset ring-[var(--tint-emerald-ring)]',
    text: 'text-[var(--tint-emerald-fg)]',
    solid: 'bg-[#10B981]',
    hex: '#10B981',
  },
  violet: {
    grad: 'bg-[image:var(--grad-violet)]',
    soft: 'bg-[var(--tint-violet-bg)] text-[var(--tint-violet-fg)]',
    ring: 'ring-1 ring-inset ring-[var(--tint-violet-ring)]',
    text: 'text-[var(--tint-violet-fg)]',
    solid: 'bg-[#8B5CF6]',
    hex: '#8B5CF6',
  },
  amber: {
    grad: 'bg-[image:var(--grad-amber)]',
    soft: 'bg-[var(--tint-amber-bg)] text-[var(--tint-amber-fg)]',
    ring: 'ring-1 ring-inset ring-[var(--tint-amber-ring)]',
    text: 'text-[var(--tint-amber-fg)]',
    solid: 'bg-[#F59E0B]',
    hex: '#F59E0B',
  },
  rose: {
    grad: 'bg-[image:var(--grad-rose)]',
    soft: 'bg-[var(--tint-rose-bg)] text-[var(--tint-rose-fg)]',
    ring: 'ring-1 ring-inset ring-[var(--tint-rose-ring)]',
    text: 'text-[var(--tint-rose-fg)]',
    solid: 'bg-[#F43F5E]',
    hex: '#F43F5E',
  },
  neutral: {
    grad: 'bg-[image:var(--grad-brand)]',
    soft: 'bg-[var(--tint-neutral-bg)] text-[var(--tint-neutral-fg)]',
    ring: 'ring-1 ring-inset ring-[var(--tint-neutral-ring)]',
    text: 'text-[var(--tint-neutral-fg)]',
    solid: 'bg-ink-400',
    hex: 'var(--color-ink-400)',
  },
};

/** Health band → tone. Used by every band pill, bar and chart. */
export function bandTone(band: Band | string | null | undefined): Tone {
  switch (band) {
    case 'HEALTHY':
      return 'emerald';
    case 'WATCH':
      return 'amber';
    case 'AT_RISK':
    case 'CRITICAL':
      return 'rose';
    default:
      return 'neutral';
  }
}

/** Score out of 100 → tone, via the app's own band thresholds (lib/oversight bandFromPct: 75 / 60 / 45). */
export function scoreTone(score: number | null | undefined): Tone {
  if (score == null || !Number.isFinite(score)) return 'neutral';
  return bandTone(bandFromPct(score));
}

const POSITIVE = /^(approved|accepted|completed|complete|done|active|live|verified|committed|term[_ ]?sheet|healthy|granted|resolved|closed[_ ]?won|on[_ ]?track)$/i;
const PENDING = /^(pending|submitted|awaiting|in[_ ]?review|under[_ ]?review|draft|requested|scheduled|upcoming|open|watch|needs[_ ]?review)$/i;
const NEGATIVE = /^(rejected|declined|passed|overdue|cancelled|canceled|failed|blocked|critical|at[_ ]?risk|expired|delayed)$/i;
const PROGRESS = /^(in[_ ]?progress|introduced|pitched|pitch[_ ]?scheduled|due[_ ]?diligence|matched|ongoing|proposed)$/i;

/** Workflow status string → tone (assessments, data requests, pitches, mentor matches, milestones). */
export function statusTone(status: string | null | undefined): Tone {
  const s = (status ?? '').trim();
  if (POSITIVE.test(s)) return 'emerald';
  if (NEGATIVE.test(s)) return 'rose';
  if (PENDING.test(s)) return 'amber';
  if (PROGRESS.test(s)) return 'ocean';
  return 'neutral';
}

const BAND_LABEL: Record<Band, string> = {
  HEALTHY: 'Healthy',
  WATCH: 'Watch',
  AT_RISK: 'At risk',
  CRITICAL: 'Critical',
};

/** The one health-band pill. CRITICAL is solid so it stands out from AT_RISK. */
export function BandPill({ band, className, children }: { band: Band; className?: string; children?: React.ReactNode }) {
  const tone = TONES[bandTone(band)];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold',
        band === 'CRITICAL' ? cn(tone.grad, 'text-white') : cn(tone.soft, tone.ring),
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', band === 'CRITICAL' ? 'bg-surface' : tone.solid)} aria-hidden />
      {children ?? BAND_LABEL[band]}
    </span>
  );
}

/** Soft tone pill for any status / label. */
export function TonePill({ tone, className, children, dot = false }: { tone: Tone; className?: string; children: React.ReactNode; dot?: boolean }) {
  const t = TONES[tone];
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', t.soft, t.ring, className)}>
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', t.solid)} aria-hidden />}
      {children}
    </span>
  );
}

/** Square icon well: `gradient` for emphasis (white icon), otherwise a soft tint. */
export function ToneIcon({
  tone,
  icon: Icon,
  gradient = false,
  size = 'md',
  className,
}: {
  tone: Tone;
  icon: React.ComponentType<{ className?: string }>;
  gradient?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const t = TONES[tone];
  const box = size === 'sm' ? 'h-8 w-8 rounded-[10px]' : size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-10 w-10 rounded-xl';
  const ico = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center',
        box,
        gradient ? cn(t.grad, 'text-white shadow-[var(--shadow-tone)]') : t.soft,
        className,
      )}
      aria-hidden
    >
      <Icon className={ico} />
    </span>
  );
}

const AVATAR_TONES: AccentTone[] = ['ocean', 'violet', 'emerald', 'amber'];

/** Stable decorative tone for a name/id, so the same person or startup gets the same colour everywhere. Never rose (rose means risk). */
export function hashTone(key: string): AccentTone {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return AVATAR_TONES[(h >>> 0) % AVATAR_TONES.length];
}

function initialsOf(name: string) {
  const words = name
    .replace(/\([^)]*\)/g, ' ') // "(Retd.)"
    .replace(/\b(Private|Pvt|Limited|Ltd|LLP|Dr|Mr|Mrs|Ms|Prof|Col|Capt|Maj|Gen|Lt|Shri|Smt)\b\.?/gi, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return '?';
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0]).toUpperCase();
}

/** Gradient initials avatar for people and startups. `square` for organisations (startups, funds). */
export function ToneAvatar({
  name,
  initials,
  tone,
  size = 'md',
  square = false,
  className,
}: {
  name: string;
  /** Override the derived initials (e.g. "PH1"). */
  initials?: string;
  tone?: Tone;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  square?: boolean;
  className?: string;
}) {
  const t = TONES[tone ?? hashTone(name)];
  const box = {
    xs: 'h-6 w-6 text-[9px]',
    sm: 'h-7 w-7 text-[10px]',
    md: 'h-9 w-9 text-xs',
    lg: 'h-11 w-11 text-sm',
  }[size];
  return (
    <span
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center font-bold text-white',
        square ? (size === 'lg' ? 'rounded-2xl' : 'rounded-xl') : 'rounded-full',
        box,
        t.grad,
        className,
      )}
      aria-hidden
    >
      {initials ?? initialsOf(name)}
    </span>
  );
}

/** Filter chip / segmented option. Pair with a `flex flex-wrap gap-1.5` container. */
export function chipClass(active: boolean) {
  return cn(
    'inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-medium transition-[background-color,color,border-color,box-shadow]',
    active
      ? 'bg-[image:var(--grad-brand)] text-white shadow-[0_6px_14px_-8px_rgb(29_53_87/0.7)]'
      : 'border border-ink-200 bg-surface text-ink-600 hover:border-ink-300 hover:text-ink-900',
  );
}
