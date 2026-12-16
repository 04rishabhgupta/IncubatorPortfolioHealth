import * as React from 'react';
import { cn } from '@/lib/utils';
import { TONES, type Tone } from '@/lib/tones';

export interface SparklineProps {
  /** Values oldest → newest. Fewer than two points renders nothing. */
  values: number[];
  tone?: Tone;
  width?: number;
  height?: number;
  /** Draw in white, for use on a gradient card. */
  onGradient?: boolean;
  /** Fix the y-range (e.g. [0, 100] for scores) instead of fitting the data. */
  domain?: [number, number];
  /** Accessible summary; defaults to "Trend from X to Y". */
  label?: string;
  className?: string;
}

/** Tiny trend line with a soft area fill and an end dot. Pure SVG, theme-aware. */
export function Sparkline({ values, tone = 'ocean', width = 96, height = 28, onGradient = false, domain, label, className }: SparklineProps) {
  const gradId = `spark-${React.useId().replace(/:/g, '')}`;
  if (!values || values.length < 2) return null;

  const pad = 3;
  const lo = domain ? domain[0] : Math.min(...values);
  const hi = domain ? domain[1] : Math.max(...values);
  const span = hi - lo || 1;
  const step = (width - pad * 2) / (values.length - 1);
  const pts = values.map((v, i) => {
    const x = pad + i * step;
    // Flat series sit in the middle rather than on the floor.
    const y = hi === lo ? height / 2 : pad + (1 - (Math.min(hi, Math.max(lo, v)) - lo) / span) * (height - pad * 2);
    return [x, y] as const;
  });
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)},${height} L${pts[0][0].toFixed(1)},${height} Z`;
  const stroke = onGradient ? '#FFFFFF' : TONES[tone].hex;
  const [ex, ey] = pts[pts.length - 1];
  const summary = label ?? `Trend from ${values[0]} to ${values[values.length - 1]}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={cn('shrink-0 overflow-visible', className)}
      role="img"
      aria-label={summary}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity={onGradient ? 0.35 : 0.25} />
          <stop offset="100%" stopColor={stroke} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradId})`} />
      <path d={line} fill="none" stroke={stroke} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={ex} cy={ey} r={2.5} fill={stroke} stroke={onGradient ? 'rgb(255 255 255 / 0.35)' : 'var(--color-surface)'} strokeWidth={1.5} />
    </svg>
  );
}
