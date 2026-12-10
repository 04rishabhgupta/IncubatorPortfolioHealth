'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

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
  /** Real monthly history, oldest first. Drawn as a sparkline with a "vs last month" delta. */
  series?: number[];
  /** Which direction is good for this metric (affects delta colour). Default 'up'. */
  goodDirection?: 'up' | 'down';
  /** Unit appended to the delta, e.g. ' pts'. */
  deltaUnit?: string;
}

type ChipTone = 'critical' | 'attention' | 'positive' | 'neutral';
function chipToneOf(text: string): ChipTone {
  if (/escalat|critical|immediate|overdue|risk|capital alert|urgent/i.test(text)) return 'critical';
  if (/needs|pending|awaiting|open drafts/i.test(text)) return 'attention';
  if (/healthy|verified|approved|completed|high engagement|vetted|active|live|reviewed|deployed/i.test(text)) return 'positive';
  return 'neutral';
}
function MiniRing({ value, stroke }: { value: number; stroke: string }) {
  const v = Math.max(0, Math.min(100, value));
  const r = 17;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-11 w-11 shrink-0" aria-hidden="true">
      <svg viewBox="0 0 44 44" className="h-11 w-11 -rotate-90">
        <circle cx="22" cy="22" r={r} fill="none" stroke="#EDF1F5" strokeWidth="5" />
        <circle cx="22" cy="22" r={r} fill="none" stroke={stroke} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-md-on-surface">{Math.round(v)}%</span>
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
}: StatCardProps) {
  const long = typeof value === 'string' && value.length > 12;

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
  const chip = cleanTrend ? chipToneOf(cleanTrend) : 'neutral';
  const PILL: Record<ChipTone, string> = {
    critical: 'bg-[#FDECEE] text-[#C1121F]',
    attention: 'bg-[#E6EFF5] text-[#2E5E7C]',
    positive: 'bg-[#E3F3F4] text-[#2F6F72]',
    neutral: 'bg-[#F2F4F7] text-[#344054]',
  };

  return (
    <div
      className={cn(
        'group/stat relative flex flex-col justify-between rounded-[var(--card-radius)] border border-[var(--card-border)] bg-white p-5 shadow-[var(--shadow-card)] transition-shadow duration-200 hover:shadow-[var(--shadow-card-hover)]',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="flex min-w-0 items-center gap-2.5 text-[0.8125rem] leading-5 text-[#667085]">
          {Icon && (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E4E7EC] text-[#344054]">
              <Icon className="h-4 w-4" />
            </span>
          )}
          <span className="truncate font-medium text-[#475467]">{title}</span>
        </p>
        {deltaText && diff !== 0 ? (
          <span
            className={cn(
              'shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold',
              deltaGood === null ? 'bg-[#F2F4F7] text-[#344054]' : deltaGood ? 'bg-[#E3F3F4] text-[#2F6F72]' : 'bg-[#FDECEE] text-[#C1121F]'
            )}
            title="vs last month"
          >
            {deltaText}
          </span>
        ) : null}
      </div>

      <div className="mt-5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div
            className={'text-metric ' + cn('tabular-nums text-[#101828]', valueClassName)}
            style={{ fontSize: long ? 'clamp(1.375rem, 1.8vw, 1.75rem)' : '2rem', lineHeight: 1.1 }}
          >
            {value}
          </div>
          <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            {cleanTrend && (
              <span className={cn('shrink-0 rounded-full px-2 py-0.5 font-semibold', PILL[chip])}>{cleanTrend}</span>
            )}
            {hasSeries && diff !== 0 ? (
              <span className="text-[#98A2B3]">vs last month</span>
            ) : (
              subtitle && <span className="truncate text-[#98A2B3]">{subtitle}</span>
            )}
          </div>
        </div>
        {typeof progress === 'number' && Number.isFinite(progress) && (
          <MiniRing value={progress} stroke="#1D3557" />
        )}
      </div>
    </div>
  );
}
