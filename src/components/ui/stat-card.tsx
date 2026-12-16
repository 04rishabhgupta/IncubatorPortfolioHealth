'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TONES, type AccentTone, type Tone } from '@/lib/tones';
import { CountUp } from '@/components/ui/count-up';
import { Sparkline } from '@/components/ui/sparkline';

export interface StatCardProps {
  title: string;
  value: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  trend?: string;
  subtitle?: string;
  className?: string;
  valueClassName?: string;
  /** Optional 0–100 ratio drawn as a small ring (e.g. % deployed, score out of 100). */
  progress?: number;
  /** Real monthly history, oldest first. Drawn as a sparkline (unless `progress` is set) with a "vs last month" delta. */
  series?: number[];
  /** Which direction is good for this metric (affects delta colour). Default 'up'. */
  goodDirection?: 'up' | 'down';
  /** Unit appended to the delta, e.g. ' pts'. */
  deltaUnit?: string;
  /** Accent tone. Set it to render the gradient-filled card; leave it out for a plain white card. */
  tone?: AccentTone;
  /** Tone of the trend pill. Defaults to a guess from the trend text. */
  trendTone?: Tone;
  /** Shown instead of trend/subtitle when the value is empty (0, '0', '—', null). */
  emptyHint?: string;
  /** Optional call to action on the empty state. */
  emptyAction?: { label: string; href?: string; onClick?: () => void };
}

// Back-compat for callers that pass free-text trends without a tone.
function guessTrendTone(text: string): Tone {
  if (/escalat|critical|immediate|overdue|risk|capital alert|urgent/i.test(text)) return 'rose';
  if (/needs|pending|awaiting|open drafts/i.test(text)) return 'amber';
  if (/healthy|verified|approved|completed|high engagement|vetted|active|live|reviewed|deployed/i.test(text)) return 'emerald';
  return 'neutral';
}

function isEmptyValue(v: React.ReactNode) {
  if (v === null || v === undefined || v === '') return true;
  if (typeof v === 'number') return v === 0;
  if (typeof v === 'string') return /^(0|—|-|₹0|0%)$/.test(v.trim());
  return false;
}

function MiniRing({ value, onGradient }: { value: number; onGradient: boolean }) {
  const v = Math.max(0, Math.min(100, value));
  const r = 17;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-12 w-12 shrink-0" aria-hidden="true">
      <svg viewBox="0 0 44 44" className="h-12 w-12 -rotate-90">
        <circle cx="22" cy="22" r={r} fill="none" stroke={onGradient ? 'rgb(255 255 255 / 0.25)' : 'var(--color-ink-100)'} strokeWidth="5" />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke={onGradient ? '#fff' : 'var(--color-ink-800)'}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={`${(v / 100) * c} ${c}`}
        />
      </svg>
      <span className={cn('absolute inset-0 flex items-center justify-center text-[10px] font-bold', onGradient ? 'text-white' : 'text-md-on-surface')}>
        {Math.round(v)}%
      </span>
    </div>
  );
}

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  subtitle,
  className,
  valueClassName,
  progress,
  series,
  goodDirection = 'up',
  deltaUnit = '',
  tone,
  trendTone,
  emptyHint,
  emptyAction,
}: StatCardProps) {
  const long = typeof value === 'string' && value.length > 12;
  const empty = isEmptyValue(value);
  // A zero never gets the loud gradient: it reads as "nothing here yet", not as a highlight.
  const filled = !!tone && !empty;
  const t = TONES[tone ?? 'ocean'];

  // Month-over-month change from real history only.
  const hasSeries = Array.isArray(series) && series.length >= 2 && new Set(series).size > 1;
  const prev = hasSeries ? series![series!.length - 2] : 0;
  const last = hasSeries ? series![series!.length - 1] : 0;
  const diff = last - prev;
  const deltaGood = !hasSeries || diff === 0 ? null : (diff > 0) === (goodDirection === 'up');
  const deltaText = !hasSeries
    ? null
    : prev !== 0
      ? `${diff > 0 ? '+' : ''}${Math.round((diff / Math.abs(prev)) * 100)}%`
      : `${diff > 0 ? '+' : ''}${diff}${deltaUnit}`;

  const cleanTrend = trend?.replace(/^~\s*/, '');
  const pillTone = trendTone ?? (cleanTrend ? guessTrendTone(cleanTrend) : 'neutral');
  const pillClass = filled ? 'bg-white/20 text-white ring-1 ring-inset ring-white/25' : cn(TONES[pillTone].soft, TONES[pillTone].ring);
  const deltaClass = filled
    ? 'bg-white/20 text-white'
    : deltaGood === null
      ? TONES.neutral.soft
      : deltaGood
        ? TONES.emerald.soft
        : TONES.rose.soft;

  return (
    <div
      data-slot="stat-card"
      className={cn(
        'group/stat relative isolate flex flex-col overflow-hidden rounded-[var(--card-radius)] p-5 transition-[box-shadow,transform] duration-200',
        filled
          ? cn(t.grad, 'text-white shadow-[0_14px_30px_-16px_rgb(16_24_40/0.45)] hover:-translate-y-0.5 hover:shadow-[0_20px_36px_-16px_rgb(16_24_40/0.5)]')
          : 'border border-[var(--card-border)] bg-surface shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)]',
        className,
      )}
    >
      {filled && (
        <>
          {/* Soft light blooms for depth */}
          <span aria-hidden className="pointer-events-none absolute -right-12 -top-16 -z-10 h-44 w-44 rounded-full bg-white/15 blur-2xl" />
          <span aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 -z-10 h-40 w-40 rounded-full bg-black/10 blur-2xl" />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 opacity-[0.18]"
            style={{
              backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.6) 1px, transparent 1px)',
              backgroundSize: '14px 14px',
              maskImage: 'linear-gradient(225deg, black, transparent 55%)',
              WebkitMaskImage: 'linear-gradient(225deg, black, transparent 55%)',
            }}
          />
        </>
      )}

      <div className="flex items-start justify-between gap-3">
        <p className="flex min-w-0 items-center gap-2.5 text-[0.8125rem] leading-5">
          {Icon && (
            <span
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                filled ? 'border border-white/25 bg-white/15 text-white backdrop-blur-sm' : TONES[tone ?? 'neutral'].soft,
              )}
            >
              <Icon className="h-[18px] w-[18px]" />
            </span>
          )}
          <span className={cn('line-clamp-2 font-medium leading-snug', filled ? 'text-white/90' : 'text-ink-600')}>{title}</span>
        </p>
        {deltaText && diff !== 0 ? (
          <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold', deltaClass)} title="vs last month">
            {deltaText}
          </span>
        ) : null}
      </div>

      <div className="mt-5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div
            className={cn(
              'font-heading font-semibold tabular-nums tracking-[-0.035em]',
              filled ? 'text-white' : empty ? 'text-ink-400' : 'text-ink-900',
              valueClassName,
            )}
            style={{ fontSize: long ? 'clamp(1.375rem, 1.8vw, 1.75rem)' : '2rem', lineHeight: 1.1 }}
          >
            {!empty && (typeof value === 'string' || typeof value === 'number') ? <CountUp value={value} /> : value}
          </div>
          <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            {empty && (emptyHint || emptyAction) ? (
              <>
                {emptyHint && <span className="text-ink-500">{emptyHint}</span>}
                {emptyAction &&
                  (emptyAction.href ? (
                    <Link href={emptyAction.href} className={cn('inline-flex items-center gap-1 font-semibold hover:underline', TONES[tone ?? 'ocean'].text)}>
                      {emptyAction.label} <ArrowRight className="h-3 w-3" aria-hidden />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={emptyAction.onClick}
                      className={cn('inline-flex items-center gap-1 font-semibold hover:underline', TONES[tone ?? 'ocean'].text)}
                    >
                      {emptyAction.label} <ArrowRight className="h-3 w-3" aria-hidden />
                    </button>
                  ))}
              </>
            ) : (
              <>
                {cleanTrend && <span className={cn('shrink-0 rounded-full px-2 py-0.5 font-semibold', pillClass)}>{cleanTrend}</span>}
                {hasSeries && diff !== 0 ? (
                  <span className={filled ? 'text-white/75' : 'text-ink-400'}>vs last month</span>
                ) : (
                  subtitle && <span className={cn('truncate', filled ? 'text-white/75' : 'text-ink-400')}>{subtitle}</span>
                )}
              </>
            )}
          </div>
        </div>
        {typeof progress === 'number' && Number.isFinite(progress) ? (
          <MiniRing value={progress} onGradient={filled} />
        ) : hasSeries && !empty ? (
          <Sparkline
            values={series!}
            tone={tone ?? (deltaGood === false ? 'rose' : deltaGood ? 'emerald' : 'ocean')}
            onGradient={filled}
            width={84}
            height={32}
            className="mb-1"
            label={`${title}: last ${series!.length} months, from ${series![0]} to ${series![series!.length - 1]}`}
          />
        ) : null}
      </div>
    </div>
  );
}
