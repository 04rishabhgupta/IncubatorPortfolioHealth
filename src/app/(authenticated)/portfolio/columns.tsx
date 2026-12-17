'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Band, Startup } from '@/types';
import Link from 'next/link';
import { AlertTriangle, ArrowUpDown, Download, Eye, Pencil } from 'lucide-react';
import { cn, formatINR } from '@/lib/utils';
import { useStore } from '@/store';
import { BandPill, TONES, TonePill, ToneAvatar, scoreTone } from '@/lib/tones';
import { getRunwayInfo } from '@/lib/derived';
import { lastMonths, startupHealthSeries, startupRunwaySeries, usableSeries } from '@/lib/kpiSeries';
import { TODAY } from '@/lib/clock';
import { Sparkline } from '@/components/ui/sparkline';
import { RunwayBadge } from '@/components/ui/runway-badge';

export type PortfolioRow = {
  startup: Startup;
  health: { total: number; band: string; delta: number | null } | null;
  investibility: { total: number; grade: string } | null;
  redFlags: string[];
  runway: number;
  cash: number;
  burn: number;
  revenue: number;
  milestonesText: string;
  overdueMilestones: number;
  lastUpdateDays: number | null;
  openRequests: number;
  activeMentors: number;
  onEdit?: (startup: Startup) => void;
  onUpload?: (startup: Startup) => void;
  onDownload?: (startup: Startup) => void;
};


/** 'ADVANCED_MATERIALS' -> 'Advanced materials', 'LATE_INCUBATION' -> 'Late incubation' */
const pretty = (v: string) => {
  const special: Record<string, string> = { AI_ML: 'AI / ML', MEDTECH: 'MedTech', AGRITECH: 'AgriTech', DEEPTECH: 'DeepTech', IOT: 'IoT' };
  if (special[v]) return special[v];
  const t = v.replace(/_/g, ' ').toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** "Portfolio Head 1" -> "PH1", "Portfolio Manager 3" -> "PM3"; other names use ToneAvatar's own initials. */
const roleInitials = (label: string) => {
  const m = label.match(/^Portfolio (Head|Manager) (\S+)$/);
  return m ? `P${m[1][0]}${m[2]}` : undefined;
};

function SortHeader({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="-ml-1 inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 text-xs font-semibold text-ink-600 transition-colors hover:text-ink-900"
    >
      {label} <ArrowUpDown className="h-3.5 w-3.5 text-ink-400" />
    </button>
  );
}

function Person({ label }: { label?: string }) {
  if (!label) return <span className="text-ink-400">Unassigned</span>;
  return (
    <span className="flex items-center gap-2 whitespace-nowrap text-ink-700">
      <ToneAvatar name={label} initials={roleInitials(label)} size="sm" />
      {label}
    </span>
  );
}

function RunwayCell({ startupId }: { startupId: string }) {
  const metrics = useStore((s) => s.metrics);
  return <RunwayBadge info={getRunwayInfo(startupId, metrics)} />;
}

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

const iconBtn =
  'inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink-200 bg-surface text-ink-700 transition-colors hover:border-transparent hover:bg-[image:var(--grad-ocean)] hover:text-white';

export const columns: ColumnDef<PortfolioRow>[] = [
  {
    accessorKey: 'name',
    header: ({ column }) => <SortHeader label="Startup" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')} />,
    accessorFn: (row) => row.startup.name,
    cell: ({ row }) => {
      const s = row.original.startup;
      return (
        <Link href={`/startups/${s.id}`} className="group flex items-center gap-3">
          <ToneAvatar name={s.name} square className="h-10 w-10 text-[13px] shadow-[0_6px_14px_-8px_rgb(16_24_40/0.45)]" />
          <span className="min-w-0 leading-tight">
            <span className="block max-w-[220px] truncate font-semibold text-ink-900 transition-colors group-hover:text-[var(--tint-ocean-fg)]">
              {s.name.replace(/ Private Limited$/, '')}
            </span>
            <span className="mt-0.5 block max-w-[220px] truncate text-xs text-ink-400">{s.oneLiner}</span>
          </span>
        </Link>
      );
    },
  },
  {
    accessorKey: 'sector',
    accessorFn: (row) => row.startup.sector,
    header: 'Sector',
    cell: ({ row }) => (
      <TonePill tone="neutral" className="font-medium">
        {pretty(row.original.startup.sector)}
      </TonePill>
    ),
    filterFn: (row, id, value: string[]) => {
      return value.includes(row.getValue(id));
    },
  },
  {
    accessorKey: 'stage',
    accessorFn: (row) => row.startup.stage,
    header: 'Stage',
    cell: ({ row }) => (
      <span className="flex items-center gap-2 whitespace-nowrap text-sm text-ink-700">
        {pretty(row.original.startup.stage)}
        <span className={cn('rounded-md px-1.5 py-0.5 text-[10px] font-semibold', TONES.ocean.soft)}>TRL {row.original.startup.trl}</span>
      </span>
    ),
    filterFn: (row, id, value: string[]) => {
      return value.includes(row.getValue(id));
    },
  },
  {
    accessorKey: 'managerId',
    accessorFn: (row) => row.startup.managerId,
    header: 'Portfolio head',
    cell: ({ row }) => <Person label={useStore.getState().users.find((u) => u.id === row.original.startup.managerId)?.label} />,
    filterFn: (row, id, value: string[]) => {
      return value.includes(row.getValue(id));
    },
  },
  {
    accessorKey: 'associateId',
    accessorFn: (row) => row.startup.associateId,
    header: 'Portfolio manager',
    cell: ({ row }) => <Person label={useStore.getState().users.find((u) => u.id === row.original.startup.associateId)?.label} />,
    filterFn: (row, id, value: string[]) => {
      return value.includes(row.getValue(id));
    },
  },
  {
    accessorKey: 'healthTotal',
    accessorFn: (row) => row.health?.total || 0,
    header: ({ column }) => <SortHeader label="Health" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')} />,
    cell: ({ row }) => {
      const h = row.original.health;
      if (!h) return <span className="text-ink-400">—</span>;
      return (
        <span className="flex items-center gap-2 whitespace-nowrap">
          <span className="w-6 font-semibold tabular-nums text-ink-900">{h.total}</span>
          <BandPill band={h.band as Band} />
          {h.delta !== null && h.delta !== 0 && (
            <span className={cn('text-xs font-semibold tabular-nums', h.delta > 0 ? TONES.emerald.text : TONES.rose.text)}>
              {h.delta > 0 ? '+' : '−'}
              {Math.abs(h.delta)}
            </span>
          )}
        </span>
      );
    },
  },
  {
    accessorKey: 'investibility',
    accessorFn: (row) => row.investibility?.total || 0,
    header: ({ column }) => <SortHeader label="Investibility" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')} />,
    cell: ({ row }) => {
      const inv = row.original.investibility;
      if (!inv) return <span className="text-ink-400">—</span>;
      const good = inv.grade === 'A+' || inv.grade === 'A';
      return (
        <span className="flex items-center gap-2 whitespace-nowrap">
          <span className="font-semibold tabular-nums text-ink-900">{inv.total}</span>
          {good ? (
            <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold text-white shadow-[0_4px_10px_-6px_rgb(124_58_237/0.8)]', TONES.violet.grad)}>
              Grade {inv.grade}
            </span>
          ) : (
            <TonePill tone="violet">Grade {inv.grade}</TonePill>
          )}
        </span>
      );
    },
  },
  {
    accessorKey: 'redFlags',
    header: 'Red flags',
    cell: ({ row }) => {
      const flags = row.original.redFlags || [];
      if (flags.length === 0) return <span className="text-ink-400">None</span>;
      return (
        <span title={flags.join('; ')}>
          <TonePill tone="rose">
            <AlertTriangle className="h-3 w-3" aria-hidden />
            {flags.length} flag{flags.length > 1 ? 's' : ''}
          </TonePill>
        </span>
      );
    },
  },
  {
    accessorKey: 'runway',
    header: ({ column }) => <SortHeader label="Runway" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')} />,
    cell: ({ row }) => <RunwayCell startupId={row.original.startup.id} />,
  },
  {
    id: 'trend',
    header: '6-mo trend',
    enableSorting: false,
    cell: ({ row }) => <TrendCell startupId={row.original.startup.id} />,
  },
  {
    accessorKey: 'cash',
    header: 'Cash',
    cell: ({ row }) => <span className="whitespace-nowrap font-medium tabular-nums text-ink-900">{formatINR(row.original.cash)}</span>,
  },
  {
    accessorKey: 'burn',
    header: 'Net burn / mo',
    cell: ({ row }) => <span className="whitespace-nowrap tabular-nums text-ink-600">{formatINR(row.original.burn)}</span>,
  },
  {
    accessorKey: 'revenue',
    header: 'Revenue / mo',
    cell: ({ row }) =>
      row.original.revenue > 0 ? (
        <span className={cn('whitespace-nowrap font-semibold tabular-nums', TONES.emerald.text)}>{formatINR(row.original.revenue)}</span>
      ) : (
        <span className="whitespace-nowrap text-ink-400">Pre-revenue</span>
      ),
  },
  {
    accessorKey: 'milestonesText',
    header: 'Milestones',
    cell: ({ row }) => (
      <span className="flex flex-col whitespace-nowrap leading-tight text-ink-700">
        <span className="tabular-nums">{row.original.milestonesText}</span>
        {row.original.overdueMilestones > 0 && (
          <span className={cn('mt-1 text-xs font-semibold', TONES.rose.text)}>{row.original.overdueMilestones} overdue</span>
        )}
      </span>
    ),
  },
  {
    accessorKey: 'actions',
    header: '',
    cell: ({ row }) => {
      const s = row.original.startup;
      return (
        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
          <Link href={`/startups/${s.id}`} className={iconBtn} title="View startup" aria-label={`View ${s.name}`}>
            <Eye className="h-4 w-4" />
          </Link>
          {row.original.onEdit && (
            <button onClick={() => row.original.onEdit?.(s)} className={iconBtn} title="Edit startup" aria-label={`Edit ${s.name}`}>
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          {row.original.onDownload && (
            <button onClick={() => row.original.onDownload?.(s)} className={iconBtn} title="Download Excel template / backup" aria-label={`Download ${s.name} workbook`}>
              <Download className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      );
    },
  },
];
