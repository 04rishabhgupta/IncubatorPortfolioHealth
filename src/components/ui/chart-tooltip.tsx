import * as React from 'react';
import { cn, formatINR } from '@/lib/utils';

/**
 * The one chart tooltip look for Folio OS: a surface card with ink text and a tone dot per row.
 * Built on theme tokens (bg-surface, ink-*), so it reads correctly in light and dark mode.
 * Use <ChartTooltipCard> directly for custom (non-recharts) tooltips, or pass `valueFormat`
 * to ChartTooltipContent in src/components/ui/chart.tsx for recharts tooltips.
 */

export type ChartValueFormat = 'number' | 'inr' | 'pct' | 'score' | 'months' | ((v: number) => string);

/** Format a chart value: ₹ in L/Cr, percentages, scores out of 100, months of runway. */
export function formatChartValue(value: unknown, format: ChartValueFormat = 'number'): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return value == null ? '—' : String(value);
  if (typeof format === 'function') return format(value);
  switch (format) {
    case 'inr':
      return formatINR(value);
    case 'pct':
      return `${Math.round(value)}%`;
    case 'score':
      return `${Math.round(value)}/100`;
    case 'months':
      return `${value.toFixed(1)} mo`;
    default:
      return value.toLocaleString('en-IN');
  }
}

export const chartTooltipClass =
  'pointer-events-none grid min-w-36 gap-1.5 rounded-xl border border-ink-100 bg-surface px-3 py-2 text-xs text-ink-700 shadow-[0_12px_28px_-12px_rgb(16_24_40/0.35)]';

export interface ChartTooltipRow {
  label: React.ReactNode;
  value: React.ReactNode;
  /** Dot colour (any CSS colour, e.g. a tone hex or var(--chart-1)). Omit for no dot. */
  color?: string;
}

export function ChartTooltipCard({
  title,
  rows,
  footer,
  className,
  style,
}: {
  title?: React.ReactNode;
  rows: ChartTooltipRow[];
  footer?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div className={cn(chartTooltipClass, className)} style={style} role="presentation">
      {title != null && <p className="text-[11px] font-medium text-ink-500">{title}</p>}
      {rows.map((r, i) => (
        <div key={i} className="flex items-center justify-between gap-4 leading-none">
          <span className="flex min-w-0 items-center gap-1.5 text-ink-600">
            {r.color && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.color }} aria-hidden />}
            <span className="truncate">{r.label}</span>
          </span>
          <span className="font-semibold tabular-nums text-ink-900">{r.value}</span>
        </div>
      ))}
      {footer}
    </div>
  );
}
