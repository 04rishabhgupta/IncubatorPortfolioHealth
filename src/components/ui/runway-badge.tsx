'use client';

import * as React from 'react';
import { Tooltip } from '@base-ui/react/tooltip';
import { Info } from 'lucide-react';
import { cn, formatINR } from '@/lib/utils';
import { TONES, TonePill } from '@/lib/tones';
import type { RunwayInfo } from '@/lib/derived';

function monthName(month: string | null) {
  if (!month) return 'the latest';
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** "0.04" → "< 0.1", "4.27" → "4.3": never print a misleading "0.0". */
export function runwayText(months: number) {
  if (months > 0 && months < 0.1) return '< 0.1';
  return months.toFixed(1);
}

function explain(info: RunwayInfo): { title: string; body: string } {
  const asOf = `Based on ${monthName(info.month)} monthly metrics.`;
  switch (info.reason) {
    case 'no-data':
      return { title: 'Runway not available', body: 'No monthly metrics have been recorded for this startup yet.' };
    case 'no-burn':
      return {
        title: 'Runway not calculated',
        body: `Net monthly burn is zero or not reported, so cash ÷ burn can't be calculated. Cash on hand: ${formatINR(info.cash)}. ${asOf}`,
      };
    case 'no-cash':
      return {
        title: 'Cash reported as ₹0',
        body: `Runway is cash ÷ net monthly burn (${formatINR(info.burn)}/mo). Cash is recorded as ₹0, which may mean the figure is missing rather than the company being out of cash. ${asOf}`,
      };
    default:
      return {
        title: `${runwayText(info.months!)} months of runway`,
        body: `Cash ${formatINR(info.cash)} ÷ net burn ${formatINR(info.burn)}/mo = ${info.months! < 0.1 ? info.months!.toFixed(2) : info.months!.toFixed(1)} months. ${asOf}`,
      };
  }
}

/**
 * Runway value + a "< 3 mo" (rose) / "< 6 mo" (amber) flag, with a tooltip explaining the
 * calculation and what it's based on. `size="lg"` for comparison tables, default for data tables.
 */
export function RunwayBadge({ info, size = 'sm', className }: { info: RunwayInfo; size?: 'sm' | 'lg'; className?: string }) {
  const { title, body } = explain(info);
  const m = info.months;
  const tone = m === null ? null : m < 3 ? 'rose' : m < 6 ? 'amber' : null;

  const value =
    m === null ? (
      <span className={cn('text-ink-400', size === 'lg' ? 'text-sm font-medium' : 'text-sm')}>{info.reason === 'no-data' ? 'No data' : 'Not calculated'}</span>
    ) : (
      <span
        className={cn(
          'whitespace-nowrap font-semibold tabular-nums',
          size === 'lg' ? 'font-heading text-lg tracking-[-0.02em]' : 'text-sm',
          tone ? TONES[tone].text : 'text-ink-900',
        )}
      >
        {runwayText(m)} mo
      </span>
    );

  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        delay={150}
        render={<button type="button" />}
        aria-label={`${title}. ${body}`}
        className={cn(
          'group/runway inline-flex cursor-help flex-wrap items-center gap-1.5 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint-ocean-ring)]',
          size === 'lg' && 'flex-col items-start gap-1',
          className,
        )}
      >
        <span className="inline-flex items-center gap-1">
          {value}
          <Info className="h-3 w-3 text-ink-300 transition-colors group-hover/runway:text-ink-500" aria-hidden />
        </span>
        {tone && (
          <TonePill tone={tone} dot className="px-2 text-[10px]">
            Runway &lt; {tone === 'rose' ? 3 : 6} mo
          </TonePill>
        )}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner side="top" sideOffset={6} className="z-50">
          <Tooltip.Popup className="max-w-[260px] rounded-xl border border-ink-100 bg-surface px-3 py-2 text-xs text-ink-600 shadow-[0_12px_28px_-12px_rgb(16_24_40/0.35)] transition-opacity data-[ending-style]:opacity-0 data-[starting-style]:opacity-0">
            <p className="font-semibold text-ink-900">{title}</p>
            <p className="mt-0.5 leading-relaxed">{body}</p>
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
