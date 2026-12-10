'use client';

import { useMemo, useState } from 'react';
import { Activity, BarChart3, ClipboardCheck, X } from 'lucide-react';
import { HealthAssessment, Startup } from '@/types';
import { avgHealthSeries, lastMonths, monthLabel } from '@/lib/kpiSeries';
import { getLatestApprovedAssessment } from '@/lib/derived';
import { TODAY } from '@/lib/clock';
import { cn } from '@/lib/utils';

const RANGES = [
  { key: '3M', months: 3 },
  { key: '6M', months: 6 },
  { key: '12M', months: 12 },
] as const;
type RangeKey = (typeof RANGES)[number]['key'];

const HATCH_IDLE = 'repeating-linear-gradient(135deg, #EDF1F5 0 6px, #F7F9FB 6px 12px)';
const HATCH_FILLED = 'repeating-linear-gradient(135deg, #DCE6EE 0 6px, #E9F0F5 6px 12px)';
const HATCH_ACTIVE = 'repeating-linear-gradient(135deg, #1D3557 0 7px, #274673 7px 14px)';

function Segmented({ value, onChange }: { value: RangeKey; onChange: (v: RangeKey) => void }) {
  return (
    <div className="inline-flex rounded-full border border-[#ECEEF1] bg-white p-1" role="tablist" aria-label="Time range">
      {RANGES.map((r) => (
        <button
          key={r.key}
          role="tab"
          aria-selected={value === r.key}
          onClick={() => onChange(r.key)}
          className={cn(
            'h-8 rounded-full px-3.5 text-[13px] font-medium transition-colors',
            value === r.key ? 'bg-[#1D3557] text-white' : 'text-[#475467] hover:text-[#101828]'
          )}
        >
          {r.key}
        </button>
      ))}
    </div>
  );
}

function CardHeading({ icon: Icon, children }: { icon: typeof Activity; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 font-heading text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#101828]">
      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E4E7EC] bg-white text-[#344054]">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      {children}
    </h2>
  );
}

/** Semicircle made of rounded segments, like the reference's sales-goal gauge. */
function SegmentGauge({ value }: { value: number }) {
  const segments = 16;
  const filled = Math.round((Math.max(0, Math.min(100, value)) / 100) * segments);
  const cx = 120;
  const cy = 118;
  const r = 92;
  return (
    <svg viewBox="0 0 240 132" className="w-full max-w-[260px]" aria-hidden="true">
      <defs>
        <pattern id="gaugeHatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#F2F5F8" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="#E2E7ED" strokeWidth="3" />
        </pattern>
      </defs>
      {Array.from({ length: segments }).map((_, i) => {
        const a0 = Math.PI + (i / segments) * Math.PI;
        const a1 = Math.PI + ((i + 1) / segments) * Math.PI;
        const am = (a0 + a1) / 2;
        const x = cx + r * Math.cos(am);
        const y = cy + r * Math.sin(am);
        const t = segments > 1 ? i / (segments - 1) : 0;
        const on = i < filled;
        const fill = on ? `color-mix(in oklab, #3E8E91 ${Math.round((1 - t) * 100)}%, #1D3557)` : 'url(#gaugeHatch)';
        return (
          <rect
            key={i}
            x={x - 8}
            y={y - 17}
            width={16}
            height={34}
            rx={7}
            transform={`rotate(${(am * 180) / Math.PI + 90} ${x} ${y})`}
            fill={fill}
            stroke={on ? 'none' : '#E4E9EE'}
            strokeWidth={on ? 0 : 1}
          />
        );
      })}
    </svg>
  );
}

export function OverviewHighlights({
  startups,
  assessments,
  runwayUnder3,
  atRiskCritical,
  assessedCount,
  runwaySeries,
  riskSeries,
}: {
  startups: Startup[];
  assessments: HealthAssessment[];
  runwayUnder3: number;
  atRiskCritical: number;
  assessedCount: number;
  runwaySeries?: number[];
  riskSeries?: number[];
}) {
  const [range, setRange] = useState<RangeKey>('6M');
  const [hover, setHover] = useState<number | null>(null);
  const [insightOpen, setInsightOpen] = useState(true);
  const n = RANGES.find((r) => r.key === range)!.months;

  const bars = useMemo(() => {
    const months = lastMonths(TODAY, n);
    const values = avgHealthSeries(startups, assessments, months);
    return months.map((m, i) => {
      const v = values[i];
      const p = i > 0 ? values[i - 1] : null;
      const change = v !== null && p !== null && p !== 0 ? Math.round(((v - p) / p) * 100) : null;
      return { key: m, label: monthLabel(m), value: v, change };
    });
  }, [startups, assessments, n]);

  let latestIdx = -1;
  for (let i = bars.length - 1; i >= 0; i--) {
    if (bars[i].value !== null) {
      latestIdx = i;
      break;
    }
  }
  const activeIdx = hover ?? latestIdx;
  const current = latestIdx >= 0 ? bars[latestIdx] : null;
  const previous = latestIdx > 0 ? bars[latestIdx - 1] : null;
  const mom = current?.value != null && previous?.value != null ? current.value - previous.value : null;

  const scored = useMemo(
    () => startups.map((s) => ({ s, a: getLatestApprovedAssessment(s.id, assessments) })).filter((x) => x.a),
    [startups, assessments]
  );
  const healthy = scored.filter((x) => x.a!.band === 'HEALTHY').length;
  const coverage = startups.length ? Math.round((assessedCount / startups.length) * 100) : 0;
  const moved = (series?: number[]) =>
    series && series.length >= 2 && series[series.length - 1] !== series[series.length - 2]
      ? series[series.length - 1] - series[series.length - 2]
      : null;
  const runwayMove = moved(runwaySeries);
  const riskMove = moved(riskSeries);
  const risky = atRiskCritical;

  const insight =
    runwayUnder3 > 0
      ? `${runwayUnder3} startup${runwayUnder3 > 1 ? 's have' : ' has'} under 3 months of runway`
      : risky > 0
        ? `${risky} startup${risky > 1 ? 's are' : ' is'} at risk or critical`
        : scored.length
          ? 'All scored startups are in good health'
          : 'No approved scorecards yet';

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      {/* Health overview (bar chart) */}
      <section className="relative overflow-hidden rounded-[var(--card-radius)] border border-[var(--card-border)] bg-white p-5 xl:col-span-2">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-40"
          style={{ background: 'linear-gradient(120deg, color-mix(in oklab, #F1FAEE 85%, transparent), transparent 45%, color-mix(in oklab, #A8DADC 22%, transparent))' }}
          aria-hidden="true"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <CardHeading icon={BarChart3}>Portfolio health</CardHeading>
          <Segmented value={range} onChange={setRange} />
        </div>

        <div className="relative mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-heading text-[2.5rem] font-semibold leading-none tracking-[-0.04em] text-[#101828]">
              {current?.value ?? '—'}
              <span className="text-xl font-medium text-[#98A2B3]">/100</span>
            </p>
            <p className="mt-2 text-[13px] text-[#475467]">
              <span className="font-semibold text-[#101828]">{healthy}</span> of {scored.length} scored startups healthy
              {' · '}
              {mom === null ? (
                'avg approved health score'
              ) : (
                <>
                  <span className={cn('font-semibold', mom > 0 ? 'text-[#2F6F72]' : mom < 0 ? 'text-[#C1121F]' : 'text-[#475467]')}>
                    {mom > 0 ? '+' : ''}
                    {mom} pts
                  </span>{' '}
                  compared to last month
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#475467]">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#1D3557]" />Current month</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#3E8E91]" />Improved</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#E63946]" />Declined</span>
          </div>
        </div>

        <div className="relative mt-8 flex gap-3">
          <div className="flex h-[240px] flex-col justify-between pb-7 text-right text-[11px] text-[#98A2B3]">
            {[100, 75, 50, 25, 0].map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
          <div className="flex h-[240px] flex-1 items-end gap-2 sm:gap-3">
            {bars.map((b, i) => {
              const active = i === activeIdx && b.value !== null;
              const edge = i === bars.length - 1 ? 'right' : i === 0 ? 'left' : null;
              return (
                <div
                  key={b.key}
                  className="relative flex h-full flex-1 flex-col items-center justify-end"
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                >
                  <div className="relative mx-auto flex w-full max-w-[72px] flex-1 items-end">
                    <div className="absolute inset-0 rounded-[18px]" style={{ background: HATCH_IDLE }} />
                    {b.value !== null && (
                      <div
                        className="relative w-full rounded-[18px] transition-[height] duration-300"
                        style={{ height: `${Math.max(4, b.value)}%`, background: active ? HATCH_ACTIVE : HATCH_FILLED }}
                      >
                        {b.change !== null && b.change !== 0 && (
                          <span
                            className={cn(
                              'absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-semibold text-white',
                              b.change > 0 ? 'bg-[#3E8E91]' : 'bg-[#E63946]'
                            )}
                          >
                            {b.change > 0 ? '+' : ''}
                            {b.change}%
                          </span>
                        )}
                      </div>
                    )}
                    {active && (
                      <div className="absolute left-1/2 z-10 w-36 -translate-x-1/2 rounded-xl bg-[#101828] px-3 py-2 text-white shadow-lg" style={{ bottom: `calc(${Math.max(4, b.value ?? 0)}% + 10px)`, ...(edge === 'right' ? { left: 'auto', right: 0, transform: 'none' } : edge === 'left' ? { left: 0, transform: 'none' } : {}) }}>
                        <p className="text-[11px] text-white/60">
                          {b.label} {b.key.slice(0, 4)}
                        </p>
                        <p className="mt-0.5 flex items-center justify-between text-[12px]">
                          <span className="flex items-center gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#A8DADC]" />
                            Avg score
                          </span>
                          <span className="font-semibold">{b.value}</span>
                        </p>
                      </div>
                    )}
                  </div>
                  <span className={cn('mt-2.5 text-xs', active ? 'font-semibold text-[#101828]' : 'text-[#667085]')}>{b.label}</span>
                </div>
              );
            })}
          </div>
        </div>
        {latestIdx < 0 && <p className="relative mt-3 text-center text-sm text-[#667085]">No approved assessments in this period yet.</p>}
      </section>

      {/* Assessments & risk (gauge = assessment coverage) */}
      <section className="flex flex-col rounded-[var(--card-radius)] border border-[var(--card-border)] bg-white p-5">
        <CardHeading icon={ClipboardCheck}>Assessments &amp; risk</CardHeading>

        <div className="relative mt-4 flex flex-col items-center">
          <SegmentGauge value={coverage} />
          <div className="absolute bottom-0 flex flex-col items-center">
            <span className="font-heading text-[2.5rem] font-semibold leading-none tracking-[-0.04em] text-[#101828]">{coverage}%</span>
            <span className="mt-1 text-xs text-[#475467]">
              Assessed · {assessedCount} of {startups.length} startups
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          {[
            { label: 'At risk & critical', value: risky, move: riskMove },
            { label: 'Runway < 3 months', value: runwayUnder3, move: runwayMove },
          ].map((t) => (
            <div key={t.label} className="rounded-2xl bg-[#F6F7F9] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#667085]">{t.label}</span>
                {t.move !== null && (
                  <span
                    className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-semibold text-white', t.move > 0 ? 'bg-[#E63946]' : 'bg-[#3E8E91]')}
                    title="vs last month"
                  >
                    {t.move > 0 ? '+' : ''}
                    {t.move}
                  </span>
                )}
              </div>
              <p className={cn('mt-3 font-heading text-[1.75rem] font-semibold leading-none tracking-[-0.03em]', t.value > 0 ? 'text-[#C1121F]' : 'text-[#101828]')}>
                {t.value}
              </p>
            </div>
          ))}
        </div>

        {insightOpen && (
          <div className="mt-auto pt-4">
            <div className="flex items-center gap-3 rounded-[22px] bg-[#1D3557] py-2 pl-2 pr-2 text-white">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15">
                <Activity className="h-4 w-4 text-[#A8DADC]" />
              </span>
              <span className="min-w-0 flex-1 text-[13px] leading-snug">{insight}</span>
              <button
                onClick={() => setInsightOpen(false)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                aria-label="Dismiss insight"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
