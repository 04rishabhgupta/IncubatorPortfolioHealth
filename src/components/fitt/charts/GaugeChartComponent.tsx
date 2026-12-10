'use client';

import React, { useId } from 'react';
import { AlertTriangle } from 'lucide-react';

interface GaugeChartProps {
  value: number; // 0 - 100
  title: string;
  subtitle?: string;
  threshold?: number;
  dangerAbove?: boolean;
  unit?: string;
}

export function GaugeChartComponent({
  value,
  title,
  subtitle,
  threshold = 50,
  dangerAbove = true,
  unit = '%',
}: GaugeChartProps) {
  const isDanger = dangerAbove ? value >= threshold : value <= threshold;
  const color = isDanger ? 'var(--tint-rose-fg)' : 'var(--tint-emerald-fg)';
  const bgColor = 'var(--chart-grid)';
  const gradId = `gauge-${useId().replace(/:/g, '')}`;
  const stops = isDanger ? ['#F59E0B', '#E11D48'] : ['#34D399', '#059669'];

  // Semi-circle SVG coordinates
  // Radius = 65, stroke = 12
  const r = 65;
  const strokeWidth = 12;
  const circumference = Math.PI * r;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference;

  return (
    <div className="w-full flex flex-col items-center py-2">
      <div className="relative w-44 h-26 flex items-center justify-center">
        <svg viewBox="0 0 160 90" className="w-full h-full overflow-visible">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={stops[0]} />
              <stop offset="100%" stopColor={stops[1]} />
            </linearGradient>
          </defs>
          {/* Background track */}
          <path
            d="M 15 80 A 65 65 0 0 1 145 80"
            fill="none"
            stroke={bgColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          {/* Active progress */}
          <path
            d="M 15 80 A 65 65 0 0 1 145 80"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        </svg>

        {/* Center reading */}
        <div className="absolute bottom-1 left-0 right-0 flex flex-col items-center">
          <span className="font-heading text-2xl font-semibold tabular-nums tracking-[-0.03em]" style={{ color }}>
            {value}{unit}
          </span>
          <span className="text-[11px] font-semibold text-[#667085]">
            {title}
          </span>
        </div>
      </div>

      {subtitle && (
        <p className="mt-2 max-w-xs text-center text-xs leading-relaxed text-[#475467]">
          {subtitle}
        </p>
      )}

      {isDanger && (
        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--tint-rose-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--tint-rose-fg)] ring-1 ring-inset ring-[var(--tint-rose-ring)]">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden /> High Concentration Risk
        </div>
      )}
    </div>
  );
}
