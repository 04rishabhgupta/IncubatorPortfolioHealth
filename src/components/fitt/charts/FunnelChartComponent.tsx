'use client';

import React from 'react';

export interface FunnelStage {
  label: string;
  name: string;
  value: number; // in Cr or currency
  unit?: string;
  percentage?: number;
  description?: string;
  color?: string;
}

interface FunnelChartProps {
  stages: FunnelStage[];
  cagr?: number;
  note?: string;
}

export function FunnelChartComponent({ stages, cagr, note }: FunnelChartProps) {
  const maxVal = Math.max(...stages.map(s => s.value));

  // Default stage colours from the app tokens: ocean → violet → emerald, each drawn as its gradient
  const defaultColors = ['#2563EB', '#8B5CF6', '#10B981'];
  const defaultGradients = ['var(--grad-ocean)', 'var(--grad-violet)', 'var(--grad-emerald)'];

  return (
    <div className="w-full flex flex-col gap-3 py-2">
      <div className="flex flex-col gap-2.5">
        {stages.map((stage, idx) => {
          const widthPct = Math.max(25, Math.round((stage.value / maxVal) * 100));
          const color = stage.color || defaultColors[idx % defaultColors.length];
          const fill = stage.color || defaultGradients[idx % defaultGradients.length];
          const prevVal = idx > 0 ? stages[idx - 1].value : null;
          const convRate = prevVal ? Math.round((stage.value / prevVal) * 100) : null;

          return (
            <div key={stage.label} className="group relative">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="flex items-center gap-1.5 font-semibold text-[#344054]">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  {stage.label} · {stage.name}
                </span>
                <span className="font-semibold tabular-nums text-[#101828]">
                  {stage.unit ? `${stage.unit} ` : '₹ '}{stage.value.toLocaleString('en-IN')} Cr
                </span>
              </div>

              {/* Funnel segment */}
              <div className="relative flex h-9 w-full items-center overflow-hidden rounded-xl bg-[#F2F4F7] p-1">
                <div
                  className="flex h-full items-center justify-end rounded-[9px] px-3 shadow-[0_6px_14px_-10px_rgb(16_24_40/0.6)] transition-all duration-500 ease-out"
                  style={{
                    width: `${widthPct}%`,
                    background: fill,
                  }}
                >
                  <span className="text-white text-xs font-semibold tracking-wider tabular-nums opacity-90">
                    {Math.round((stage.value / maxVal) * 100)}%
                  </span>
                </div>
              </div>

              {/* Conversion badge */}
              {convRate !== null && (
                <div className="mt-1 flex items-center gap-1 pl-4 text-[11px] tabular-nums text-[#667085]">
                  <span className="text-[#98A2B3]">└</span> {convRate}% of {stages[idx - 1].label}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {(cagr !== undefined || note) && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F2F5] pt-3 text-xs text-[#475467]">
          {cagr !== undefined && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--tint-emerald-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--tint-emerald-fg)] ring-1 ring-inset ring-[var(--tint-emerald-ring)]">
              CAGR {cagr}%
            </span>
          )}
          {note && <span className="text-[11px] italic text-[#667085]">{note}</span>}
        </div>
      )}
    </div>
  );
}
