'use client';

import React from 'react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
} from 'recharts';
import { ChartSummary } from '@/components/ui/chart-summary';
import { ChartTooltipCard } from '@/components/ui/chart-tooltip';

export interface RadarDataPoint {
  dimension: string;
  score: number;
  fullMark: number;
}

interface RadarChartProps {
  data: RadarDataPoint[];
  title?: string;
  height?: number;
  color?: string;
  fillColor?: string;
}

export function RadarChartComponent({
  data,
  title,
  height = 280,
  color = '#7C3AED',
  fillColor = 'var(--chart-2)',
}: RadarChartProps) {
  return (
    <div className="w-full flex flex-col items-center">
      {title && (
        <div className="mb-2 self-start text-xs font-semibold text-ink-500">
          {title}
        </div>
      )}
      <ChartSummary label={title ? `Radar chart: ${title}` : 'Radar chart'} items={data.map((d) => `${d.dimension}: ${d.score} of ${d.fullMark}`)} />
      <div style={{ width: '100%', height }} className="relative">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="75%" data={data}>
            <PolarGrid stroke="var(--color-ink-200)" />
            <PolarAngleAxis
              dataKey="dimension"
              tick={{ fill: 'var(--color-ink-700)', fontSize: 11, fontWeight: 500 }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, Math.max(...data.map(d => d.fullMark || 5))]}
              tick={{ fill: 'var(--color-ink-400)', fontSize: 10 }}
              stroke="var(--color-ink-200)"
            />
            <Tooltip
              cursor={false}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const item = payload[0].payload as RadarDataPoint;
                return <ChartTooltipCard title={item.dimension} rows={[{ label: 'Score', value: `${item.score} / ${item.fullMark}`, color }]} />;
              }}
            />
            <Radar
              name="Score"
              dataKey="score"
              stroke={color}
              strokeWidth={2}
              fill={fillColor}
              fillOpacity={0.22}
              dot={{ r: 3, fill: color, strokeWidth: 1, stroke: 'var(--color-surface)' }}
              activeDot={{ r: 5, fill: color, stroke: 'var(--color-surface)', strokeWidth: 2 }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
