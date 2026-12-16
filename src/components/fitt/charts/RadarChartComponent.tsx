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
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload as RadarDataPoint;
                  return (
                    <div className="bg-surface px-3 py-2 border border-[var(--card-border)] rounded-[var(--card-radius)] text-xs shadow-[var(--shadow-card)]">
                      <p className="font-semibold text-ink-900">{item.dimension}</p>
                      <p className="font-bold text-[var(--tint-violet-fg)]">
                        Score: {item.score} / {item.fullMark}
                      </p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Radar
              name="Score"
              dataKey="score"
              stroke={color}
              strokeWidth={2}
              fill={fillColor}
              fillOpacity={0.22}
              dot={{ r: 3, fill: color, strokeWidth: 1, stroke: '#fff' }}
              activeDot={{ r: 5, fill: color, stroke: '#fff', strokeWidth: 2 }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
