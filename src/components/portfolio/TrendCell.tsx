'use client';

import { useStore } from '@/store';
import { scoreTone } from '@/lib/tones';
import { lastMonths, startupHealthSeries, startupRunwaySeries, usableSeries } from '@/lib/kpiSeries';
import { TODAY } from '@/lib/clock';
import { Sparkline } from '@/components/ui/sparkline';

const TREND_MONTHS = lastMonths(TODAY, 6);

/** Six-month health and runway sparklines from real assessments / metrics; "—" with fewer than two points. */
export function TrendCell({ startupId }: { startupId: string }) {
  const assessments = useStore((s) => s.assessments);
  const metrics = useStore((s) => s.metrics);
  const health = usableSeries(startupHealthSeries(startupId, assessments, TREND_MONTHS));
  const runway = usableSeries(startupRunwaySeries(startupId, metrics, TREND_MONTHS));
  if (!health && !runway) return <span className="text-ink-400">—</span>;
  const line = (label: string, values: number[] | undefined, el: React.ReactNode) => (
    <span className="flex items-center gap-2">
      <span className="w-11 text-[10px] font-medium uppercase tracking-wide text-ink-400">{label}</span>
      {values ? el : <span className="text-[11px] text-ink-400">—</span>}
    </span>
  );
  return (
    <span className="flex flex-col gap-0.5 whitespace-nowrap">
      {line(
        'Health',
        health,
        health && (
          <Sparkline values={health} tone={scoreTone(health[health.length - 1])} domain={[0, 100]} width={64} height={16} label={`Health, last ${health.length} months: ${health.join(', ')}`} />
        ),
      )}
      {line(
        'Runway',
        runway,
        runway && <Sparkline values={runway} tone="amber" width={64} height={16} label={`Runway in months, last ${runway.length} months: ${runway.join(', ')}`} />,
      )}
    </span>
  );
}
