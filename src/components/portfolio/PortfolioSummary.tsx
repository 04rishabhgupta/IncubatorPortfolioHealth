'use client';

import * as React from 'react';
import { AlertTriangle, Building2, Flame, Hourglass, HeartPulse } from 'lucide-react';
import { StatCard } from '@/components/ui/stat-card';
import { cn, formatINR, plural } from '@/lib/utils';
import { scoreTone } from '@/lib/tones';
import type { PortfolioItem } from '@/lib/portfolioRows';

export type SummaryFilter = 'all' | 'attention' | 'runway';

/** A StatCard that can be clicked to filter the directory; shows a ring when its filter is on. */
function FilterTile({ active, onClick, label, children }: { active: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      className={cn(
        'group/tile block h-full rounded-[var(--card-radius)] text-left outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-[var(--tint-ocean-ring)]',
        active && 'ring-2 ring-[var(--tint-ocean-fg)] ring-offset-2 ring-offset-[var(--background)]',
      )}
    >
      {children}
    </button>
  );
}

export function PortfolioSummary({
  items,
  active,
  onFilter,
}: {
  items: PortfolioItem[];
  active: SummaryFilter;
  onFilter: (f: SummaryFilter) => void;
}) {
  const scored = items.filter((i) => i.health);
  const count = (band: string) => scored.filter((i) => i.health!.band === band).length;
  const healthy = count('HEALTHY');
  const watch = count('WATCH');
  const atRisk = count('AT_RISK') + count('CRITICAL');
  const avg = scored.length ? Math.round(scored.reduce((a, i) => a + i.health!.total, 0) / scored.length) : null;
  const attention = items.filter((i) => i.attention.needed).length;
  const lowRunway = items.filter((i) => i.runway.months !== null && i.runway.months < 3).length;
  const burn = items.reduce((a, i) => a + i.burn, 0);
  const cash = items.reduce((a, i) => a + i.cash, 0);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <FilterTile active={false} onClick={() => onFilter('all')} label={`${plural(items.length, 'startup')}. Show all`}>
        <StatCard
          tone="ocean"
          icon={Building2}
          className="h-full"
          title="Startups"
          value={items.length}
          subtitle={!scored.length ? 'No health scores yet' : watch + atRisk === 0 ? `All ${healthy} healthy` : [healthy && `${healthy} healthy`, watch && `${watch} watch`, atRisk && `${atRisk} at risk`].filter(Boolean).join(' · ')}
          emptyHint="No startups in your portfolio yet"
        />
      </FilterTile>

      <StatCard
        tone={avg === null ? undefined : scoreTone(avg) === 'neutral' ? 'ocean' : (scoreTone(avg) as 'emerald' | 'amber' | 'rose')}
        icon={HeartPulse}
        title="Avg health"
        value={avg === null ? '—' : avg}
        progress={avg ?? undefined}
        subtitle={avg === null ? undefined : `${scored.length} scored`}
        emptyHint="No approved assessments yet"
      />

      <FilterTile active={active === 'attention'} onClick={() => onFilter(active === 'attention' ? 'all' : 'attention')} label={`${attention} need attention. Filter the list`}>
        <StatCard
          icon={AlertTriangle}
          className="h-full"
          title="Needs attention"
          value={attention}
          valueClassName={attention ? 'text-[var(--tint-rose-fg)]' : undefined}
          subtitle="See the list below"
          emptyHint="Everything looks on track"
        />
      </FilterTile>

      <FilterTile active={active === 'runway'} onClick={() => onFilter(active === 'runway' ? 'all' : 'runway')} label={`${lowRunway} with under 3 months of runway. Filter the list`}>
        <StatCard
          icon={Hourglass}
          className="h-full"
          title="Runway < 3 mo"
          value={lowRunway}
          valueClassName={lowRunway ? 'text-[var(--tint-amber-fg)]' : undefined}
          subtitle="Cash ÷ net burn"
          emptyHint="No one is short on runway"
        />
      </FilterTile>

      <StatCard
        icon={Flame}
        title="Monthly net burn"
        value={burn ? formatINR(burn) : '—'}
        subtitle={`Cash on hand ${formatINR(cash)}`}
        emptyHint="No burn reported yet"
      />
    </div>
  );
}
