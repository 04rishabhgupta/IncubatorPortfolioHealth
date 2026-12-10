'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Startup } from '@/types';
import Link from 'next/link';
import { ArrowUpDown, Download, Eye, Pencil } from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { useStore } from '@/store';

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

function SortHeader({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="inline-flex items-center gap-1.5 text-[0.8125rem] font-normal text-[#667085] hover:text-[#101828]">
      {label} <ArrowUpDown className="h-3.5 w-3.5 text-[#98A2B3]" />
    </button>
  );
}

function Person({ label }: { label?: string }) {
  if (!label) return <span className="text-[#98A2B3]">Unassigned</span>;
  const initials = label.split(' ').map((w) => w[0]).filter(Boolean).slice(0, 2).join('');
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EAF0F7] text-[10px] font-semibold text-[#1D3557]">{initials}</span>
      {label}
    </span>
  );
}

const BAND_PILL: Record<string, string> = {
  HEALTHY: 'bg-[#E3F3F4] text-[#2F6F72]',
  WATCH: 'bg-[#E6EFF5] text-[#2E5E7C]',
  AT_RISK: 'bg-[#FDECEE] text-[#E63946]',
  CRITICAL: 'bg-[#FDECEE] text-[#B0141F]',
};

const iconBtn = 'inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E4E7EC] bg-white text-[#344054] hover:bg-[#F6F7F9]';

export const columns: ColumnDef<PortfolioRow>[] = [
  {
    accessorKey: 'name',
    header: ({ column }) => <SortHeader label="Startup" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')} />,
    accessorFn: (row) => row.startup.name,
    cell: ({ row }) => {
      const s = row.original.startup;
      return (
        <Link href={`/startups/${s.id}`} className="group flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F2F4F7] font-heading text-sm font-semibold text-[#1D3557]">
            {s.name.charAt(0)}
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block max-w-[220px] truncate font-medium text-[#101828] group-hover:underline">{s.name.replace(/ Private Limited$/, '')}</span>
            <span className="mt-0.5 block max-w-[220px] truncate text-xs text-[#98A2B3]">{s.oneLiner}</span>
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
      <span className="whitespace-nowrap rounded-full bg-[#F2F4F7] px-2.5 py-1 text-xs font-medium text-[#344054]">{pretty(row.original.startup.sector)}</span>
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
      <span className="whitespace-nowrap text-sm text-[#344054]">
        {pretty(row.original.startup.stage)}
        <span className="ml-2 rounded-full border border-[#E4E7EC] px-1.5 py-0.5 text-[10px] font-semibold text-[#475467]">TRL {row.original.startup.trl}</span>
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
      if (!h) return <span className="text-[#98A2B3]">—</span>;
      return (
        <span className="flex items-center gap-2 whitespace-nowrap">
          <span className="w-6 font-medium tabular-nums">{h.total}</span>
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${BAND_PILL[h.band] ?? BAND_PILL.WATCH}`}>{pretty(h.band)}</span>
          {h.delta !== null && h.delta !== 0 && (
            <span className={`text-xs font-semibold ${h.delta > 0 ? 'text-[#2F6F72]' : 'text-[#C1121F]'}`}>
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
      if (!inv) return <span className="text-[#98A2B3]">—</span>;
      const good = inv.grade === 'A+' || inv.grade === 'A';
      return (
        <span className="flex items-center gap-2 whitespace-nowrap">
          <span className="font-medium tabular-nums">{inv.total}</span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${good ? 'bg-[#1D3557] text-white' : 'bg-[#E6EFF5] text-[#2E5E7C]'}`}>Grade {inv.grade}</span>
        </span>
      );
    },
  },
  {
    accessorKey: 'redFlags',
    header: 'Red flags',
    cell: ({ row }) => {
      const flags = row.original.redFlags || [];
      if (flags.length === 0) return <span className="text-[#98A2B3]">None</span>;
      return (
        <span className="whitespace-nowrap rounded-full bg-[#FDECEE] px-2.5 py-1 text-xs font-semibold text-[#C1121F]" title={flags.join('; ')}>
          {flags.length} flag{flags.length > 1 ? 's' : ''}
        </span>
      );
    },
  },
  {
    accessorKey: 'runway',
    header: ({ column }) => <SortHeader label="Runway" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')} />,
    cell: ({ row }) => {
      const r = row.original.runway;
      if (r >= 99) return <span className="text-[#98A2B3]">No data</span>;
      return (
        <span className={`whitespace-nowrap font-medium tabular-nums ${r < 3 ? 'text-[#C1121F]' : r < 6 ? 'text-[#2E5E7C]' : 'text-[#101828]'}`}>
          {r.toFixed(1)} mo
        </span>
      );
    },
  },
  {
    accessorKey: 'cash',
    header: 'Cash',
    cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{formatINR(row.original.cash)}</span>,
  },
  {
    accessorKey: 'burn',
    header: 'Net burn / mo',
    cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{formatINR(row.original.burn)}</span>,
  },
  {
    accessorKey: 'revenue',
    header: 'Revenue / mo',
    cell: ({ row }) =>
      row.original.revenue > 0 ? (
        <span className="whitespace-nowrap tabular-nums">{formatINR(row.original.revenue)}</span>
      ) : (
        <span className="whitespace-nowrap text-[#98A2B3]">Pre-revenue</span>
      ),
  },
  {
    accessorKey: 'milestonesText',
    header: 'Milestones',
    cell: ({ row }) => (
      <span className="flex flex-col whitespace-nowrap leading-tight">
        <span>{row.original.milestonesText}</span>
        {row.original.overdueMilestones > 0 && <span className="mt-0.5 text-xs text-[#C1121F]">{row.original.overdueMilestones} overdue</span>}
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
