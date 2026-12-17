'use client';

import { ArrowDown } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RunwayBadge } from '@/components/ui/runway-badge';
import { cn } from '@/lib/utils';
import type { PortfolioItem } from '@/lib/portfolioRows';
import type { PortfolioSort } from '@/store/prefs';
import { TrendCell } from '@/app/(authenticated)/portfolio/columns';
import { FlagCounts, HealthInline, InvestibilityInline, Owners, StartupIdentity } from './PortfolioBits';
import { RowActionsMenu, type StartupActions } from './RowActionsMenu';

function SortHead({ label, sortKey, sort, onSort, className }: { label: string; sortKey?: PortfolioSort; sort: PortfolioSort; onSort: (s: PortfolioSort) => void; className?: string }) {
  if (!sortKey) return <TableHead className={className}>{label}</TableHead>;
  const active = sort === sortKey;
  return (
    <TableHead className={className} aria-sort={active ? (sortKey === 'investibility' ? 'descending' : 'ascending') : 'none'}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          '-ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--tint-ocean-ring)]',
          active ? 'text-ink-900' : 'text-ink-600 hover:text-ink-900',
        )}
      >
        {label}
        <ArrowDown className={cn('h-3.5 w-3.5', active ? 'text-[var(--tint-ocean-fg)]' : 'text-ink-300')} aria-hidden />
      </button>
    </TableHead>
  );
}

/**
 * The lean directory table: 8 columns that fit at desktop width. Clicking a row opens the
 * quick view; the name links to the full page and "⋯" holds every action (incl. Quick view
 * for keyboard users). Financials and milestones live in the quick view.
 */
export function PortfolioTable({
  items,
  actions,
  sort,
  onSort,
  showOwners,
  showHead,
  empty,
}: {
  items: PortfolioItem[];
  actions: StartupActions;
  sort: PortfolioSort;
  onSort: (s: PortfolioSort) => void;
  showOwners: boolean;
  showHead: boolean;
  empty: React.ReactNode;
}) {
  const cols = showOwners ? 8 : 7;
  return (
    <Table className="table-fixed">
      <colgroup>
        <col className="w-[26%]" />
        <col className="w-[14%]" />
        <col className="w-[12%]" />
        <col className="w-[13%]" />
        <col className="w-[12%]" />
        <col className="w-[12%]" />
        {showOwners && <col className={showHead ? 'w-[8%]' : 'w-[14%]'} />}
        <col className="w-[56px]" />
      </colgroup>
      <TableHeader>
        <TableRow>
          <SortHead label="Startup" sortKey="name" sort={sort} onSort={onSort} />
          <SortHead label="Health" sortKey="health" sort={sort} onSort={onSort} />
          <SortHead label="Investibility" sortKey="investibility" sort={sort} onSort={onSort} />
          <SortHead label="Runway" sortKey="runway" sort={sort} onSort={onSort} />
          <SortHead label="6-mo trend" sort={sort} onSort={onSort} />
          <SortHead label="Red flags" sort={sort} onSort={onSort} />
          {showOwners && <SortHead label={showHead ? 'Owners' : 'Manager'} sort={sort} onSort={onSort} />}
          <TableHead>
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.length === 0 ? (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={cols} className="whitespace-normal p-0">
              {empty}
            </TableCell>
          </TableRow>
        ) : (
          items.map((i) => (
            <TableRow
              key={i.startup.id}
              onClick={() => actions.onQuickView(i.startup)}
              className={cn('cursor-pointer', i.attention.needed && '[&>td:first-child]:shadow-[inset_3px_0_0_var(--tint-rose-fg)]')}
            >
              <TableCell className="py-3">
                <StartupIdentity item={i} pinned={actions.isPinned(i.startup.id)} />
              </TableCell>
              <TableCell>
                <HealthInline health={i.health} />
              </TableCell>
              <TableCell>
                <InvestibilityInline inv={i.investibility} />
              </TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                <RunwayBadge info={i.runway} />
              </TableCell>
              <TableCell>
                <TrendCell startupId={i.startup.id} />
              </TableCell>
              <TableCell className="whitespace-normal">
                <FlagCounts item={i} />
              </TableCell>
              {showOwners && (
                <TableCell>
                  <Owners headId={i.startup.managerId} managerId={i.startup.associateId} showHead={showHead} compact={showHead} />
                </TableCell>
              )}
              <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                <RowActionsMenu startup={i.startup} actions={actions} />
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
