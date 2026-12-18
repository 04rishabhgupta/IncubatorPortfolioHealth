'use client';

import { Suspense, useMemo } from 'react';
import Link from 'next/link';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronRight, Download, UserCheck, UserX } from 'lucide-react';
import { useStore } from '@/store';
import { DEFAULT_PORTFOLIO_FILTERS } from '@/store/prefs';
import { TODAY } from '@/lib/clock';
import { buildPortfolioItem, roleInitials, type PortfolioItem } from '@/lib/portfolioRows';
import { downloadPortfolioCsv } from '@/lib/portfolioExport';
import { BandPill, TONES, TonePill, ToneAvatar } from '@/lib/tones';
import { bandFromPct } from '@/lib/oversight';
import { cn, formatINR, plural } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PortfolioDirectory, UNASSIGNED, useDirectory } from '@/components/portfolio/PortfolioDirectory';
import { PortfolioInsights } from '@/components/portfolio/PortfolioInsights';
import { StartupComparison } from '@/components/portfolio/StartupComparison';

type View = 'directory' | 'compare' | 'insights' | 'managers';
const VIEWS: View[] = ['directory', 'compare', 'insights', 'managers'];

type ManagerRow = {
  id: string;
  label: string;
  items: PortfolioItem[];
  avg: number | null;
  attention: number;
  lowRunway: number;
  critical: number;
};

function summarize(id: string, label: string, items: PortfolioItem[]): ManagerRow {
  const scored = items.filter((i) => i.health);
  return {
    id,
    label,
    items,
    avg: scored.length ? Math.round(scored.reduce((a, i) => a + i.health!.total, 0) / scored.length) : null,
    attention: items.filter((i) => i.attention.needed).length,
    lowRunway: items.filter((i) => i.runway.months !== null && i.runway.months < 3).length,
    critical: items.reduce((a, i) => a + i.criticalFlags, 0),
  };
}

/** Count cell that stays quiet at zero and takes the tone's colour otherwise. */
function Count({ n, tone }: { n: number; tone: 'rose' | 'amber' }) {
  return <span className={cn('tabular-nums', n ? cn('font-semibold', TONES[tone].text) : 'text-ink-400')}>{n}</span>;
}

/** Portfolio managers under this head: how each one's startups are doing; a row filters the directory to them. */
function ManagersTable({ rows, onOpen }: { rows: ManagerRow[]; onOpen: (id: string) => void }) {
  return (
    <Card tone="emerald" className="gap-0 pb-2">
      <CardHeader className="pb-4">
        <CardTitle>
          <UserCheck />
          Portfolio managers
          <TonePill tone="emerald" className="tabular-nums">
            {rows.filter((r) => r.id !== UNASSIGNED).length}
          </TonePill>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3">
        {rows.length === 0 ? (
          <EmptyState size="compact" icon={UserCheck} tone="emerald" title="No portfolio managers assigned" hint="Portfolio managers reporting to this head will appear here." />
        ) : (
          <Table className="table-fixed">
            <colgroup>
              <col className="w-[28%]" />
              <col className="w-[12%]" />
              <col className="w-[20%]" />
              <col className="w-[13%]" />
              <col className="w-[13%]" />
              <col className="w-[11%]" />
              <col className="w-[48px]" />
            </colgroup>
            <TableHeader>
              <TableRow>
                <TableHead>Portfolio manager</TableHead>
                <TableHead>Startups</TableHead>
                <TableHead>Avg health</TableHead>
                <TableHead>Needs attention</TableHead>
                <TableHead>Runway &lt; 3 mo</TableHead>
                <TableHead>Critical flags</TableHead>
                <TableHead>
                  <span className="sr-only">Open</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const unassigned = r.id === UNASSIGNED;
                return (
                  <TableRow key={r.id} className={cn(r.items.length && 'cursor-pointer')} onClick={() => r.items.length && onOpen(r.id)}>
                    <TableCell className="py-3.5">
                      <span className="flex min-w-0 items-center gap-3">
                        {unassigned ? (
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-dashed border-ink-300 text-[10px] font-semibold text-ink-400">PM</span>
                        ) : (
                          <ToneAvatar name={r.label} initials={roleInitials(r.label)} />
                        )}
                        <span className={cn('truncate font-semibold', unassigned ? 'text-ink-500' : 'text-ink-900')}>{r.label}</span>
                      </span>
                    </TableCell>
                    <TableCell className="font-semibold tabular-nums text-ink-900">{r.items.length}</TableCell>
                    <TableCell>
                      {r.avg === null ? (
                        <span className="text-sm text-ink-400">{r.items.length ? 'No scores yet' : '—'}</span>
                      ) : (
                        <span className="flex items-center gap-2 whitespace-nowrap">
                          <span className="w-6 font-semibold tabular-nums text-ink-900">{r.avg}</span>
                          <BandPill band={bandFromPct(r.avg)} />
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Count n={r.attention} tone="rose" />
                    </TableCell>
                    <TableCell>
                      <Count n={r.lowRunway} tone="amber" />
                    </TableCell>
                    <TableCell>
                      <Count n={r.critical} tone="rose" />
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      {r.items.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onOpen(r.id)}
                          aria-label={`Show ${r.label}'s startups in the directory`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-400 outline-none transition-colors hover:bg-ink-50 hover:text-ink-900 focus-visible:ring-4 focus-visible:ring-[var(--tint-ocean-ring)]"
                        >
                          <ChevronRight className="h-4 w-4" aria-hidden />
                        </button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function HeadDrilldown() {
  const params = useParams();
  const headId = params.id as string;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab') as View | null;
  const view: View = tabParam && VIEWS.includes(tabParam) ? tabParam : 'directory';

  const { users, startups: allStartups, metrics, assessments, milestones, dataRequests, submissions, mentorMatches } = useStore();
  const head = users.find((u) => u.id === headId);

  const startups = useMemo(() => allStartups.filter((s) => s.managerId === headId && !s.archived), [allStartups, headId]);
  const items = useMemo(
    () => startups.map((s) => buildPortfolioItem(s, { metrics, assessments, milestones, dataRequests, submissions, mentorMatches }, TODAY)),
    [startups, metrics, assessments, milestones, dataRequests, submissions, mentorMatches],
  );
  const dir = useDirectory(items, { persist: false, byManager: true });

  if (!head)
    return (
      <EmptyState
        framed
        icon={UserX}
        tone="rose"
        title="Portfolio head not found"
        action={
          <Link href="/admin" className={cn('text-sm font-semibold hover:underline', TONES.ocean.text)}>
            Back to overview
          </Link>
        }
      />
    );

  // Managers reporting to this head, plus anyone assigned one of its startups, plus "Unassigned".
  const managerIds = [...new Set([...users.filter((u) => u.managerId === headId).map((u) => u.id), ...startups.map((s) => s.associateId).filter(Boolean) as string[]])];
  const managerRows = managerIds
    .map((id) => summarize(id, users.find((u) => u.id === id)?.label ?? 'Unknown manager', items.filter((i) => i.startup.associateId === id)))
    .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  const unassigned = items.filter((i) => !i.startup.associateId);
  if (unassigned.length) managerRows.push(summarize(UNASSIGNED, 'No manager yet', unassigned));
  const managerOptions = managerRows.map((r) => ({ value: r.id, label: r.label }));
  const managerCount = managerRows.filter((r) => r.id !== UNASSIGNED).length;
  const disbursed = startups.reduce((a, s) => a + (s.grantDisbursed || 0), 0);

  const setView = (v: View) => {
    const p = new URLSearchParams(searchParams.toString());
    if (v === 'directory') p.delete('tab');
    else p.set('tab', v);
    p.delete('startup');
    const qs = p.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const showManager = (id: string) => {
    dir.setQuery('');
    dir.setFilters({ ...DEFAULT_PORTFOLIO_FILTERS, sort: dir.filters.sort, managers: [id] });
    setView('directory');
  };

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      <PageHeader
        back={{ href: '/admin', label: 'Back to overview' }}
        eyebrow={
          <TonePill tone="ocean" dot>
            Portfolio head
          </TonePill>
        }
        title={
          <span className="flex items-center gap-3">
            <ToneAvatar name={head.label} initials={roleInitials(head.label)} size="lg" square className="shadow-[var(--shadow-tone)]" />
            <span className="min-w-0">{head.label}</span>
          </span>
        }
        subtitle={[plural(managerCount, 'portfolio manager'), plural(startups.length, 'startup'), disbursed ? `${formatINR(disbursed)} in grants disbursed` : null].filter(Boolean).join(' · ')}
        actions={
          view === 'directory' ? (
            <Button
              variant="outline"
              onClick={() => downloadPortfolioCsv(dir.visible, `${head.label.replace(/\s+/g, '_')}_export.csv`)}
              className="h-10 gap-2 px-4"
              disabled={!dir.visible.length}
            >
              <Download className="h-4 w-4" aria-hidden />
              Export CSV
            </Button>
          ) : undefined
        }
      />

      <Tabs value={view} onValueChange={(v) => setView(v as View)}>
        <TabsList aria-label={`${head.label} views`}>
          <TabsTrigger value="directory">Directory</TabsTrigger>
          <TabsTrigger value="compare">Compare</TabsTrigger>
          <TabsTrigger value="insights">Insights</TabsTrigger>
          <TabsTrigger value="managers">Portfolio managers ({managerCount})</TabsTrigger>
        </TabsList>
      </Tabs>

      {view === 'compare' && <StartupComparison availableStartups={startups} />}
      {view === 'insights' && <PortfolioInsights startups={startups} />}
      {view === 'managers' && <ManagersTable rows={managerRows} onOpen={showManager} />}
      {view === 'directory' && (
        <PortfolioDirectory
          dir={dir}
          items={items}
          managerOptions={managerOptions}
          showOwners
          showHead={false}
          empty={{ title: 'No startups under this portfolio head yet', hint: `Startups assigned to ${head.label} will show up here.` }}
        />
      )}
    </div>
  );
}

export default function ManagerDrillDown() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-ink-400">Loading portfolio…</div>}>
      <HeadDrilldown />
    </Suspense>
  );
}
