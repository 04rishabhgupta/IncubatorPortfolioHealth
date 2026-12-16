'use client';

import { useMemo, useState } from 'react';
import { Activity, BarChart3, ClipboardCheck, X } from 'lucide-react';
import { HealthAssessment, Startup } from '@/types';
import { avgHealthSeries, lastMonths, monthLabel } from '@/lib/kpiSeries';
import { getLatestApprovedAssessment } from '@/lib/derived';
import { TODAY } from '@/lib/clock';
import { cn, plural } from '@/lib/utils';
import { TONES, ToneIcon, scoreTone, type Tone } from '@/lib/tones';
import { ChartTooltipCard } from '@/components/ui/chart-tooltip';

const RANGES = [
  { key: '3M', months: 3 },
  { key: '6M', months: 6 },
  { key: '12M', months: 12 },
] as const;
type RangeKey = (typeof RANGES)[number]['key'];

const HATCH_IDLE = 'repeating-linear-gradient(135deg, var(--color-ink-50) 0 6px, var(--color-ink-25) 6px 12px)';
// Bars are coloured by the health band of their value (top → bottom stops).
const BAR_STOPS: Record<Tone, [string, string]> = {
  emerald: ['#34D399', '#059669'],
  amber: ['#FBBF24', '#D97706'],
  rose: ['#FB7185', '#E11D48'],
  ocean: ['#60A5FA', '#2563EB'],
  violet: ['#A78BFA', '#7C3AED'],
  neutral: ['#CBD5E1', '#94A3B8'],
};
const barFill = (value: number, active: boolean) => {
  const [top, bottom] = BAR_STOPS[scoreTone(value)];
  return active
    ? `linear-gradient(180deg, ${top}, ${bottom})`
    : `linear-gradient(180deg, color-mix(in oklab, ${top} 38%, var(--color-surface)), color-mix(in oklab, ${bottom} 45%, var(--color-surface)))`;
};

function Segmented({ value, onChange }: { value: RangeKey; onChange: (v: RangeKey) => void }) {
  return (
    <div className="inline-flex rounded-full border border-ink-100 bg-surface p-1 shadow-[0_1px_2px_rgb(16_24_40/0.04)]" role="tablist" aria-label="Time range">
      {RANGES.map((r) => (
        <button
          key={r.key}
          role="tab"
          aria-selected={value === r.key}
          onClick={() => onChange(r.key)}
          className={cn(
            'h-8 rounded-full px-3.5 text-[13px] font-medium transition-colors',
            value === r.key ? 'bg-[image:var(--grad-brand)] text-white shadow-[0_6px_14px_-8px_rgb(29_53_87/0.7)]' : 'text-ink-600 hover:text-ink-900'
          )}
        >
          {r.key}
        </button>
      ))}
    </div>
  );
}

function CardHeading({ icon, tone, children }: { icon: typeof Activity; tone: Tone; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 font-heading text-[1.0625rem] font-semibold tracking-[-0.02em] text-ink-900">
      <ToneIcon tone={tone} icon={icon} gradient />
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
          <rect width="6" height="6" style={{ fill: 'var(--tint-violet-bg)' }} />
          <line x1="0" y1="0" x2="0" y2="6" style={{ stroke: 'var(--tint-violet-ring)' }} strokeOpacity={0.6} strokeWidth="3" />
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
        // Violet (assessments) sweeping into ocean as coverage grows.
        const fill = on ? `color-mix(in oklab, #A78BFA ${Math.round((1 - t) * 100)}%, #4F46E5)` : 'url(#gaugeHatch)';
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
            style={on ? undefined : { stroke: 'var(--tint-violet-ring)' }}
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
      <section className="relative overflow-hidden rounded-[var(--card-radius)] border border-[var(--card-border)] bg-surface p-5 shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-18px_rgb(16_24_40/0.18)] xl:col-span-2">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-44"
          style={{ background: 'linear-gradient(120deg, color-mix(in oklab, var(--tint-ocean-bg) 85%, transparent), transparent 45%, color-mix(in oklab, var(--tint-violet-bg) 85%, transparent))' }}
          aria-hidden="true"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <CardHeading icon={BarChart3} tone="ocean">Portfolio health</CardHeading>
          <Segmented value={range} onChange={setRange} />
        </div>

        <div className="relative mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-heading text-[2.5rem] font-semibold leading-none tracking-[-0.04em] text-ink-900">
              {current?.value != null ? (
                <span className="bg-[image:var(--grad-ocean)] bg-clip-text text-transparent">{current.value}</span>
              ) : (
                '—'
              )}
              <span className="text-xl font-medium text-ink-400">/100</span>
            </p>
            <p className="mt-2 text-[13px] text-ink-600">
              <span className="font-semibold text-[var(--tint-emerald-fg)]">{healthy}</span> of {scored.length} scored startups healthy
              {' · '}
              {mom === null ? (
                'avg approved health score'
              ) : (
                <>
                  <span className={cn('font-semibold', mom > 0 ? 'text-[var(--tint-emerald-fg)]' : mom < 0 ? 'text-[var(--tint-rose-fg)]' : 'text-ink-600')}>
                    {mom > 0 ? '+' : ''}
                    {mom} pts
                  </span>{' '}
                  compared to last month
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-ink-600">
            <span className="flex items-center gap-1.5"><span className={cn('h-2 w-2 rounded-full', TONES.emerald.solid)} />Healthy ≥75</span>
            <span className="flex items-center gap-1.5"><span className={cn('h-2 w-2 rounded-full', TONES.amber.solid)} />Watch 60–74</span>
            <span className="flex items-center gap-1.5"><span className={cn('h-2 w-2 rounded-full', TONES.rose.solid)} />At risk &lt;60</span>
          </div>
        </div>

        <div className="relative mt-8 flex gap-3">
          <div className="flex h-[240px] flex-col justify-between pb-7 text-right text-[11px] text-ink-400">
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
                        className={cn('relative w-full rounded-[18px] transition-[height] duration-300', active && 'shadow-[0_12px_24px_-12px_rgb(16_24_40/0.45)]')}
                        style={{ height: `${Math.max(4, b.value)}%`, background: barFill(b.value, active) }}
                      >
                        {b.change !== null && b.change !== 0 && (
                          <span
                            className={cn(
                              'absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-semibold text-white',
                              b.change > 0 ? 'bg-[#059669]' : 'bg-[#E11D48]'
                            )}
                          >
                            {b.change > 0 ? '+' : ''}
                            {b.change}%
                          </span>
                        )}
                      </div>
                    )}
                    {active && (
                      <ChartTooltipCard
                        className="absolute left-1/2 z-10 w-40 -translate-x-1/2"
                        style={{
                          bottom: `calc(${Math.max(4, b.value ?? 0)}% + 10px)`,
                          ...(edge === 'right' ? { left: 'auto', right: 0, transform: 'none' } : edge === 'left' ? { left: 0, transform: 'none' } : {}),
                        }}
                        title={`${b.label} ${b.key.slice(0, 4)}`}
                        rows={[
                          { label: 'Avg health', value: `${b.value}/100`, color: BAR_STOPS[scoreTone(b.value)][1] },
                          ...(b.change !== null ? [{ label: 'vs prior month', value: `${b.change > 0 ? '+' : ''}${b.change}%` }] : []),
                        ]}
                      />
                    )}
                  </div>
                  <span className={cn('mt-2.5 text-xs', active ? 'font-semibold text-ink-900' : 'text-ink-500')}>{b.label}</span>
                </div>
              );
            })}
          </div>
        </div>
        {latestIdx < 0 && <p className="relative mt-3 text-center text-sm text-ink-500">No approved assessments in this period yet.</p>}
      </section>

      {/* Assessments & risk (gauge = assessment coverage) */}
      <section className="flex flex-col rounded-[var(--card-radius)] border border-[var(--card-border)] bg-surface p-5 shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-18px_rgb(16_24_40/0.18)]">
        <CardHeading icon={ClipboardCheck} tone="violet">Assessments &amp; risk</CardHeading>

        <div className="relative mt-4 flex flex-col items-center">
          <SegmentGauge value={coverage} />
          <div className="absolute bottom-0 flex flex-col items-center">
            <span className="bg-[image:var(--grad-violet)] bg-clip-text font-heading text-[2.5rem] font-semibold leading-none tracking-[-0.04em] text-transparent">{coverage}%</span>
            <span className="mt-1 text-xs text-ink-600">
              Assessed · {assessedCount} of {plural(startups.length, 'startup')}
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          {[
            { label: 'At risk & critical', value: risky, move: riskMove },
            { label: 'Runway < 3 months', value: runwayUnder3, move: runwayMove },
          ].map((t) => (
            <div
              key={t.label}
              className={cn(
                'rounded-2xl p-3.5 ring-1 ring-inset',
                t.value > 0 ? 'bg-[var(--tint-rose-bg)] ring-[var(--tint-rose-ring)]' : 'bg-[var(--tint-emerald-bg)] ring-[var(--tint-emerald-ring)]',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink-600">{t.label}</span>
                {t.move !== null && (
                  <span
                    className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-semibold text-white', t.move > 0 ? 'bg-[#E11D48]' : 'bg-[#059669]')}
                    title="vs last month"
                  >
                    {t.move > 0 ? '+' : ''}
                    {t.move}
                  </span>
                )}
              </div>
              <p
                className={cn(
                  'mt-3 font-heading text-[1.75rem] font-semibold leading-none tracking-[-0.03em]',
                  t.value > 0 ? 'text-[var(--tint-rose-fg)]' : 'text-[var(--tint-emerald-fg)]',
                )}
              >
                {t.value}
              </p>
            </div>
          ))}
        </div>

        {insightOpen && (
          <div className="mt-auto pt-4">
            <div
              className={cn(
                'flex items-center gap-3 rounded-[22px] py-2 pl-2 pr-2 text-white shadow-[0_10px_22px_-12px_rgb(16_24_40/0.5)]',
                runwayUnder3 > 0 || risky > 0 ? 'bg-[image:var(--grad-rose)]' : 'bg-[image:var(--grad-emerald)]',
              )}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20">
                <Activity className="h-4 w-4 text-white" />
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
