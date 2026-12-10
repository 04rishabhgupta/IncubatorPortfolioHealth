'use client';

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';

export interface DonutSegment {
  name: string;
  value: number;
  color: string;
  subtitle?: string;
}

interface DonutChartProps {
  data: DonutSegment[];
  centerLabel?: string;
  centerValue?: string;
  height?: number;
  innerRadius?: number;
  outerRadius?: number;
  showLegend?: boolean;
}

export function DonutChartComponent({
  data,
  centerLabel = 'Total',
  centerValue = '100%',
  height = 240,
  innerRadius = 60,
  outerRadius = 88,
  showLegend = true,
}: DonutChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const activeSegment = activeIndex !== null ? data[activeIndex] : null;

  return (
    <div className="w-full flex flex-col md:flex-row items-center gap-6 py-2">
      <div style={{ width: height, height }} className="relative shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload as DonutSegment;
                  return (
                    <div className="bg-white px-3 py-1.5 border border-[var(--card-border)] rounded-[var(--card-radius)] text-xs shadow-[var(--shadow-card)]">
                      <p className="font-semibold text-[#101828]">{item.name}</p>
                      <p className="font-bold tabular-nums" style={{ color: item.color }}>
                        {item.value}%
                      </p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={innerRadius}
              outerRadius={outerRadius}
              paddingAngle={2}
              dataKey="value"
              onMouseEnter={(_, index) => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(null)}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color}
                  stroke="#fff"
                  strokeWidth={2}
                  style={{
                    opacity: activeIndex === null || activeIndex === index ? 1 : 0.45,
                    transition: 'opacity 0.2s ease, transform 0.2s ease',
                    cursor: 'pointer',
                  }}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        {/* Center Typography */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
          <span className="text-[11px] font-semibold text-[#667085]">
            {activeSegment ? activeSegment.name : centerLabel}
          </span>
          <span className="font-heading text-xl font-semibold tabular-nums tracking-[-0.03em] text-[#101828]">
            {activeSegment ? `${activeSegment.value}%` : centerValue}
          </span>
        </div>
      </div>

      {showLegend && (
        <div className="grid w-full flex-1 grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-2 text-xs">
          {data.map((item, idx) => {
            const isHovered = activeIndex === idx;
            return (
              <div
                key={item.name}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
                className={`flex cursor-pointer items-center justify-between rounded-xl border px-2.5 py-2 transition-all ${
                  isHovered
                    ? 'border-[#D0D5DD] bg-[#F8FAFC] shadow-[0_6px_14px_-10px_rgb(16_24_40/0.35)]'
                    : 'border-[#EEF1F5] bg-white hover:bg-[#F8FAFC]'
                }`}
              >
                <div className="flex items-center gap-2 overflow-hidden">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <div className="truncate">
                    <p className="truncate font-medium text-[#344054]">{item.name}</p>
                    {item.subtitle && (
                      <p className="truncate text-[10px] text-[#667085]">{item.subtitle}</p>
                    )}
                  </div>
                </div>
                <span className="ml-2 shrink-0 font-semibold tabular-nums text-[#101828]">
                  {item.value}%
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
