'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Activity, BarChart3, CalendarClock, Newspaper, type LucideIcon } from 'lucide-react';
import { Sector } from '@/types';
import { ScoredRegulation } from '@/lib/sectorIntel';
import { TONES, ToneIcon, type AccentTone } from '@/lib/tones';
import { EmptyState } from '@/components/ui/empty-state';
import { useSectorFeed } from '@/components/sectors/SectorUI';

/*
 * Colours come from the Folio OS tone system (src/lib/tones.tsx), so impact reads the same as the pills:
 *   High → rose #F43F5E · Medium → amber #F59E0B · Opportunity → emerald #10B981
 * Bars stack in the order High → Opportunity → Medium, which keeps rose and amber from touching, and every
 * segment has a surface-coloured edge. Single series use --chart-1 (ocean). Every chart also has a legend and a table view.
 */
export const IMPACT_COLORS = { High: TONES.rose.hex, Opportunity: TONES.emerald.hex, Medium: TONES.amber.hex } as const;
const SERIES = 'var(--chart-1)';
const GRID = 'var(--chart-grid)';
const AXIS_TICK = { fontSize: 11, fill: 'var(--chart-tick)' };
const CURSOR = { fill: 'var(--color-ink-50)' };
const LABEL_FILL = 'var(--color-ink-600)';

const impactConfig = {
  High: { label: 'High impact', color: IMPACT_COLORS.High },
  Opportunity: { label: 'Opportunity', color: IMPACT_COLORS.Opportunity },
  Medium: { label: 'Medium impact', color: IMPACT_COLORS.Medium },
} satisfies ChartConfig;

type ImpactKey = keyof typeof IMPACT_COLORS;
// Stack order matters: emerald sits between rose and amber.
const IMPACT_KEYS: ImpactKey[] = ['High', 'Opportunity', 'Medium'];

// ---------------------------------------------------------------------------
// Shared chrome: card, legend, table view
// ---------------------------------------------------------------------------

export function ChartCard({
  title,
  description,
  children,
  table,
  icon,
  tone = 'ocean',
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  table?: { columns: string[]; rows: (string | number)[][] };
  /** Optional heading icon, drawn as a soft tone chip. */
  icon?: LucideIcon;
  tone?: AccentTone;
}) {
  return (
    <figure className="flex flex-col rounded-[var(--card-radius)] border border-[var(--card-border)] bg-surface p-5 shadow-[var(--shadow-card)] transition-shadow duration-200 hover:shadow-[var(--shadow-card-hover)]">
      <figcaption className="flex items-start gap-3">
        {icon && <ToneIcon tone={tone} icon={icon} size="sm" />}
        <div className="min-w-0">
          <h3 className="font-heading text-[0.9375rem] font-semibold tracking-[-0.015em] text-ink-900">{title}</h3>
          {description && <p className="mt-0.5 text-[0.8125rem] leading-5 text-ink-500">{description}</p>}
        </div>
      </figcaption>
      <div className="mt-4 flex-1">{children}</div>
      {table && table.rows.length > 0 && (
        <details className="mt-3 text-xs">
          <summary className="w-fit cursor-pointer select-none rounded font-semibold text-[var(--tint-ocean-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint-ocean-ring)]">
            View as table
          </summary>
          <div className="mt-2 max-h-64 overflow-auto rounded-xl border border-ink-50">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-ink-25 text-ink-500">
                <tr>
                  {table.columns.map((c) => (
                    <th key={c} scope="col" className="px-3 py-1.5 font-semibold">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-50 text-ink-700">
                {table.rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((v, j) => (
                      <td key={j} className={`px-3 py-1.5 ${j > 0 ? 'tabular-nums' : ''}`}>
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  );
}

function EmptyChart({ text, icon = BarChart3 }: { text: string; icon?: LucideIcon }) {
  return (
    <div className="flex h-48 items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-ink-25">
      <EmptyState size="compact" icon={icon} tone="neutral" title={text} className="py-4" />
    </div>
  );
}

function ChartSkeleton() {
  return <div className="h-48 rounded-2xl bg-ink-50 motion-safe:animate-pulse" aria-label="Loading chart" />;
}

// ---------------------------------------------------------------------------
// 1. Live headline volume per day (sector page)
// ---------------------------------------------------------------------------

const volumeConfig = { count: { label: 'Headlines', color: SERIES } } satisfies ChartConfig;

function shortDate(d: string) {
  return new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export function HeadlineVolumeChart({ sector }: { sector: Sector }) {
  const { daily, total, loading } = useSectorFeed(sector, 'market');
  const data = useMemo(() => daily.map((d) => ({ ...d, label: shortDate(d.date) })), [daily]);
  const peak = data.reduce((m, d) => Math.max(m, d.count), 0);

  return (
    <ChartCard
      title="News momentum"
      description={`Relevant market headlines per day, last 30 days${total ? ` · ${total} in total` : ''}. Live.`}
      table={{ columns: ['Date', 'Headlines'], rows: data.filter((d) => d.count > 0).map((d) => [d.label, d.count]) }}
      icon={Newspaper}
      tone="ocean"
    >
      {loading && data.length === 0 ? (
        <ChartSkeleton />
      ) : peak === 0 ? (
        <EmptyChart text="No relevant headlines in the last 30 days." icon={Newspaper} />
      ) : (
        <ChartContainer config={volumeConfig} className="aspect-auto h-48 w-full">
          <BarChart data={data} margin={{ top: 4, right: 4, left: -24, bottom: 0 }} barCategoryGap={2}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} interval={6} />
            <YAxis allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <ChartTooltip cursor={CURSOR} content={<ChartTooltipContent />} />
            <Bar dataKey="count" fill="var(--color-count)" radius={[4, 4, 0, 0]} maxBarSize={14} />
          </BarChart>
        </ChartContainer>
      )}
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------
// 2. Regulatory calendar: key dates in the next 12 months (sector page)
// ---------------------------------------------------------------------------

export function RegulatoryCalendarChart({ upcoming, today }: { upcoming: ScoredRegulation[]; today: string }) {
  const data = useMemo(() => {
    const start = new Date(today);
    const months = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
      return {
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        month: `${d.toLocaleDateString('en-IN', { month: 'short' })} '${String(d.getFullYear()).slice(2)}`,
        High: 0,
        Medium: 0,
        Opportunity: 0,
      };
    });
    for (const r of upcoming) {
      if (!r.keyDate || r.impact === 'Low') continue;
      const m = months.find((x) => x.key === r.keyDate!.date.slice(0, 7));
      if (m) m[r.impact as ImpactKey] += 1;
    }
    return months;
  }, [upcoming, today]);

  const total = data.reduce((n, d) => n + d.High + d.Medium + d.Opportunity, 0);

  return (
    <ChartCard
      title="Regulatory calendar"
      description="When upcoming rules take effect or close consultation, next 12 months."
      icon={CalendarClock}
      tone="amber"
      table={{
        columns: ['Month', 'High', 'Opportunity', 'Medium'],
        rows: data.filter((d) => d.High + d.Medium + d.Opportunity > 0).map((d) => [d.month, d.High, d.Opportunity, d.Medium]),
      }}
    >
      {total === 0 ? (
        <EmptyChart text="No key regulatory dates in the next 12 months." icon={CalendarClock} />
      ) : (
        <ChartContainer config={impactConfig} className="aspect-auto h-48 w-full">
          <BarChart data={data} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="month" tick={AXIS_TICK} tickLine={false} axisLine={false} interval={0} />
            <YAxis allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <ChartTooltip cursor={CURSOR} content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent className="text-ink-600" />} />
            {IMPACT_KEYS.map((k, i) => (
              <Bar
                key={k}
                dataKey={k}
                name={impactConfig[k].label}
                stackId="cal"
                fill={`var(--color-${k})`}
                stroke="var(--color-surface)"
                strokeWidth={2}
                radius={i === IMPACT_KEYS.length - 1 ? [4, 4, 0, 0] : 0}
                maxBarSize={22}
              />
            ))}
          </BarChart>
        </ChartContainer>
      )}
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------
// 3. Health of our startups in the sector (sector page, 2+ startups)
// ---------------------------------------------------------------------------

const healthConfig = { health: { label: 'Health score', color: SERIES } } satisfies ChartConfig;

export function PortfolioHealthChart({ data }: { data: { name: string; health: number }[] }) {
  return (
    <ChartCard
      title="Health of our startups"
      description="Latest health score out of 100 (75+ is healthy)."
      table={{ columns: ['Startup', 'Health'], rows: data.map((d) => [d.name, d.health]) }}
      icon={Activity}
      tone="emerald"
    >
      <ChartContainer config={healthConfig} className="aspect-auto w-full" style={{ height: Math.max(120, data.length * 36) }}>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 28, left: 0, bottom: 0 }} barCategoryGap={6}>
          <CartesianGrid horizontal={false} stroke={GRID} />
          <XAxis type="number" domain={[0, 100]} tick={AXIS_TICK} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="name" width={140} tick={AXIS_TICK} tickLine={false} axisLine={false} />
          <ChartTooltip cursor={CURSOR} content={<ChartTooltipContent valueFormat="score" />} />
          <Bar
            dataKey="health"
            fill="var(--color-health)"
            radius={[0, 4, 4, 0]}
            maxBarSize={20}
            label={{ position: 'right', fontSize: 11, fill: LABEL_FILL }}
          />
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------
// 4. Live coverage by topic, last 30 days (sector page)
// ---------------------------------------------------------------------------

const topicConfig = { headlines: { label: 'Headlines', color: SERIES } } satisfies ChartConfig;

export function CoverageByTopicChart({ sector }: { sector: Sector }) {
  const market = useSectorFeed(sector, 'market');
  const regulation = useSectorFeed(sector, 'regulation');
  const funding = useSectorFeed(sector, 'funding');
  const competitors = useSectorFeed(sector, 'competitors');
  const loading = market.loading || regulation.loading || funding.loading || competitors.loading;

  const data = [
    { topic: 'Market', headlines: market.total },
    { topic: 'Regulation', headlines: regulation.total },
    { topic: 'Funding', headlines: funding.total },
    { topic: 'Competitors', headlines: competitors.total },
  ];
  const total = data.reduce((n, d) => n + d.headlines, 0);

  return (
    <ChartCard
      title="Coverage by topic"
      description="Relevant headlines per topic in the last 30 days. Live."
      table={{ columns: ['Topic', 'Headlines'], rows: data.map((d) => [d.topic, d.headlines]) }}
      icon={BarChart3}
      tone="violet"
    >
      {loading && total === 0 ? (
        <ChartSkeleton />
      ) : total === 0 ? (
        <EmptyChart text="No relevant headlines in the last 30 days." />
      ) : (
        <ChartContainer config={topicConfig} className="aspect-auto h-48 w-full">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 28, left: 0, bottom: 0 }} barCategoryGap={8}>
            <CartesianGrid horizontal={false} stroke={GRID} />
            <XAxis type="number" allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="topic" width={84} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <ChartTooltip cursor={CURSOR} content={<ChartTooltipContent />} />
            <Bar
              dataKey="headlines"
              fill="var(--color-headlines)"
              radius={[0, 4, 4, 0]}
              maxBarSize={22}
              label={{ position: 'right', fontSize: 11, fill: LABEL_FILL }}
            />
          </BarChart>
        </ChartContainer>
      )}
    </ChartCard>
  );
}
