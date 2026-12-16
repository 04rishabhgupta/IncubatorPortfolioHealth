'use client';

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  ReferenceLine,
} from 'recharts';
import { ChartSummary } from '@/components/ui/chart-summary';
import { ChartTooltipCard } from '@/components/ui/chart-tooltip';

export interface HorizontalBarItem {
  label: string;
  value: number;
  max: number;
  color?: string;
  unit?: string;
  category?: string;
  badge?: string;
}

interface HorizontalBarChartProps {
  data: HorizontalBarItem[];
  height?: number;
  showTicks?: boolean;
  valuePrefix?: string;
  valueSuffix?: string;
  referenceLines?: { value: number; label: string; stroke: string }[];
}

const BAND = { strong: '#10B981', moderate: '#F59E0B', watch: '#FB7185', weak: '#E11D48' };

export function HorizontalBarChartComponent({
  data,
  height,
  showTicks = false,
  valuePrefix = '',
  valueSuffix = '',
  referenceLines,
}: HorizontalBarChartProps) {
  const chartHeight = height || Math.max(160, data.length * 36 + 40);

  // Band colour resolver if no custom colour is given: the app-wide health-band colours
  const resolveColor = (val: number, max: number) => {
    const pct = (val / max) * 100;
    if (pct >= 75) return BAND.strong;
    if (pct >= 60) return BAND.moderate;
    if (pct >= 45) return BAND.watch;
    return BAND.weak;
  };

  const chartData = data.map(d => ({
    ...d,
    pct: Math.round((d.value / d.max) * 100),
    resolvedColor: d.color || resolveColor(d.value, d.max),
  }));

  const maxScale = Math.max(...data.map(d => d.max));

  return (
    <div className="w-full py-1">
      <ChartSummary
        label="Bar chart"
        items={chartData.map((d) => `${d.label}: ${valuePrefix}${d.value}${valueSuffix} of ${d.max} (${d.pct}%)`)}
      />
      <div style={{ width: '100%', height: chartHeight }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={chartData}
            margin={{ top: 8, right: 30, left: 10, bottom: 8 }}
          >
            <XAxis
              type="number"
              domain={[0, maxScale]}
              tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: 'var(--chart-grid)' }}
            />
            <YAxis
              dataKey="label"
              type="category"
              interval={0}
              width={140}
              tick={{ fill: 'var(--color-ink-700)', fontSize: 11, fontWeight: 500 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: 'var(--color-ink-50)' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const item = payload[0].payload as HorizontalBarItem & { pct: number; resolvedColor: string };
                return (
                  <ChartTooltipCard
                    title={item.category}
                    rows={[
                      {
                        label: item.label,
                        value: `${valuePrefix}${item.value}${valueSuffix} / ${item.max}${item.unit || ''}`,
                        color: item.resolvedColor,
                      },
                      { label: 'Share of max', value: `${item.pct}%` },
                    ]}
                    footer={
                      item.badge ? (
                        <span className="mt-0.5 inline-flex w-fit items-center gap-1 rounded-full bg-[var(--tint-neutral-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--tint-neutral-fg)]">
                          {item.badge}
                        </span>
                      ) : null
                    }
                  />
                );
              }}
            />
            {referenceLines?.map((ref, idx) => (
              <ReferenceLine
                key={idx}
                x={ref.value}
                stroke={ref.stroke}
                strokeDasharray="3 3"
                label={{
                  value: ref.label,
                  fill: ref.stroke,
                  fontSize: 10,
                  position: 'top',
                }}
              />
            ))}
            <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={14} background={{ fill: 'var(--color-ink-50)', radius: 8 }}>
              {chartData.map((entry, index) => (
                <Cell key={`bar-${index}`} fill={entry.resolvedColor} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {showTicks && (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-ink-50 px-1 pt-3 text-[11.5px] text-ink-600">
          <span className="flex items-center gap-1.5 font-medium">
            <span className="h-2 w-2 rounded-full" style={{ background: BAND.strong }} /> Strong &ge;75%
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="h-2 w-2 rounded-full" style={{ background: BAND.moderate }} /> Moderate 60-74%
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="h-2 w-2 rounded-full" style={{ background: BAND.watch }} /> Watch 45-59%
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="h-2 w-2 rounded-full" style={{ background: BAND.weak }} /> Weak &lt;45%
          </span>
        </div>
      )}
    </div>
  );
}
