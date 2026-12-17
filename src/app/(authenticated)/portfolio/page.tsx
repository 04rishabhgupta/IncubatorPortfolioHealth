'use client';

import { Suspense, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Building2, Download, FilterX, Inbox } from 'lucide-react';
import { toast } from 'sonner';
import { useStore } from '@/store';
import { usePrefsStore, useUserPrefs, DEFAULT_PORTFOLIO_FILTERS, type PortfolioFilters } from '@/store/prefs';
import { can, scopeStartups } from '@/lib/rbac';
import { TODAY } from '@/lib/clock';
import { plural } from '@/lib/utils';
import { BAND_RANK, attentionOrder, buildPortfolioItem, prettyEnum, type PortfolioItem } from '@/lib/portfolioRows';
import { generateStartupExcel } from '@/lib/excelService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TonePill } from '@/lib/tones';
import { PortfolioSummary, type SummaryFilter } from '@/components/portfolio/PortfolioSummary';
import { NeedsAttentionList } from '@/components/portfolio/NeedsAttentionList';
import { DirectoryToolbar, activeFilterCount } from '@/components/portfolio/DirectoryToolbar';
import { PortfolioTable } from '@/components/portfolio/PortfolioTable';
import { StartupCard } from '@/components/portfolio/StartupCard';
import { StartupQuickView } from '@/components/portfolio/StartupQuickView';
import { PortfolioInsights } from '@/components/portfolio/PortfolioInsights';
import type { StartupActions } from '@/components/portfolio/RowActionsMenu';
import { StartupEditModal } from '@/components/portfolio/StartupEditModal';
import { StartupComparison } from '@/components/portfolio/StartupComparison';
import { ConnectStartupModal } from '@/components/demoday/ConnectStartupModal';
import type { Startup } from '@/types';

type View = 'directory' | 'compare' | 'insights';

const SUBTITLE: Record<string, string> = {
  ADMIN: 'Every active startup across all portfolio heads: health, runway, red flags and investibility at a glance.',
  INVESTMENT_MANAGER: 'The startups you head: what needs attention first, and how each one is doing.',
  INVESTMENT_ASSOCIATE: 'The startups assigned to you: what needs attention first, and how each one is doing.',
};

function csvCell(v: string | number) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function PortfolioContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const view: View = tabParam === 'compare' || tabParam === 'insights' ? tabParam : 'directory';
  const openId = searchParams.get('startup');

  const { currentUser, users, startups: allStartups, metrics, assessments, milestones, dataRequests, submissions, mentorMatches } = useStore();
  const prefs = useUserPrefs(currentUser?.id);
  const { togglePin, setPortfolioView, setPortfolioFilters } = usePrefsStore();

  const [query, setQuery] = useState('');
  const [editingStartup, setEditingStartup] = useState<Startup | null>(null);
  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [pitchStartupId, setPitchStartupId] = useState<string | undefined>(undefined);
  // Remember whether this page pushed the ?startup= entry, so closing the panel can pop it
  // (back button stays meaningful) instead of leaving a duplicate history entry.
  const openedHere = useRef(false);

  const startups = useMemo(
    () => (currentUser ? scopeStartups(currentUser, allStartups).filter((s) => !s.archived) : []),
    [currentUser, allStartups],
  );

  const items = useMemo(
    () => startups.map((s) => buildPortfolioItem(s, { metrics, assessments, milestones, dataRequests, submissions, mentorMatches }, TODAY)),
    [startups, metrics, assessments, milestones, dataRequests, submissions, mentorMatches],
  );

  if (!currentUser) return null;

  const role = currentUser.role;
  const isAdmin = role === 'ADMIN';
  const showOwners = role !== 'INVESTMENT_ASSOCIATE';
  const filters: PortfolioFilters = { ...DEFAULT_PORTFOLIO_FILTERS, ...prefs.portfolioFilters };
  const layout = prefs.portfolioView ?? 'table';
  const pinnedIds = new Set(prefs.pinned);
  const setFilters = (f: PortfolioFilters) => setPortfolioFilters(currentUser.id, f);

  // ── URL helpers (tab + quick view live in the query string, so both can be linked) ──
  const hrefWith = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) p.delete(k);
      else p.set(k, v);
    }
    const qs = p.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };
  const setView = (v: View) => router.replace(hrefWith({ tab: v === 'directory' ? null : v, startup: null }), { scroll: false });
  const openQuickView = (s: Startup) => {
    openedHere.current = true;
    router.push(hrefWith({ startup: s.id }), { scroll: false });
  };
  const closeQuickView = () => {
    if (openedHere.current) {
      openedHere.current = false;
      router.back();
    } else {
      router.replace(hrefWith({ startup: null }), { scroll: false });
    }
  };

  // ── Actions ──
  const handleDownloadExcel = (s: Startup) => {
    try {
      const buffer = generateStartupExcel(s);
      const blob = new Blob([buffer as Uint8Array<ArrayBuffer>], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${s.name.replace(/\s+/g, '_')}_FITT_Tracker.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`Exported ${s.name} Excel workbook`);
    } catch (e) {
      console.error(e);
      toast.error('Failed to export Excel');
    }
  };

  const actions: StartupActions = {
    onQuickView: openQuickView,
    onEdit: (s) => setEditingStartup(s),
    onExport: handleDownloadExcel,
    onPitch: (s) => {
      setPitchStartupId(s.id);
      setConnectModalOpen(true);
    },
    onTogglePin: (s) => {
      const nowPinned = togglePin(currentUser.id, s.id);
      toast.success(nowPinned ? `${s.name} pinned to the top` : `${s.name} unpinned`);
    },
    isPinned: (id) => pinnedIds.has(id),
    canEdit: (s) => can(currentUser, 'edit_startup', s),
    canPitch: (s) => can(currentUser, 'create_pitch_connection', s),
  };

  // ── Filter + sort ──
  const q = query.trim().toLowerCase();
  const visible = items
    .filter((i) => {
      const s = i.startup;
      if (q && ![s.name, s.sector, prettyEnum(s.sector), s.oneLiner ?? ''].some((t) => t.toLowerCase().includes(q))) return false;
      if (filters.bands.length && !filters.bands.includes(i.health ? i.health.band : 'NONE')) return false;
      if (filters.sectors.length && !filters.sectors.includes(s.sector)) return false;
      if (filters.stages.length && !filters.stages.includes(s.stage)) return false;
      if (isAdmin && filters.heads.length && !filters.heads.includes(s.managerId)) return false;
      if (filters.needsAttention && !i.attention.needed) return false;
      if (filters.criticalOnly && i.criticalFlags === 0) return false;
      if (filters.runwayUnder3 && !(i.runway.months !== null && i.runway.months < 3)) return false;
      if (filters.pinnedOnly && !pinnedIds.has(s.id)) return false;
      return true;
    })
    .sort((a, b) => {
      switch (filters.sort) {
        case 'name':
          return a.startup.name.localeCompare(b.startup.name);
        case 'health':
          return (a.health?.total ?? Infinity) - (b.health?.total ?? Infinity) || (a.health ? BAND_RANK[a.health.band] : 4) - (b.health ? BAND_RANK[b.health.band] : 4);
        case 'runway':
          return (a.runway.months ?? Infinity) - (b.runway.months ?? Infinity);
        case 'investibility':
          return (b.investibility?.total ?? -1) - (a.investibility?.total ?? -1);
        default:
          return attentionOrder(a, b);
      }
    })
    // Pinned startups always lead (stable sort keeps the chosen order within each group).
    .sort((a, b) => Number(pinnedIds.has(b.startup.id)) - Number(pinnedIds.has(a.startup.id)));

  const summaryActive: SummaryFilter = filters.needsAttention && !filters.runwayUnder3 ? 'attention' : filters.runwayUnder3 && !filters.needsAttention ? 'runway' : 'all';
  const onSummary = (f: SummaryFilter) => {
    if (f === 'all') {
      setQuery('');
      setFilters({ ...DEFAULT_PORTFOLIO_FILTERS, sort: filters.sort });
    } else {
      setFilters({ ...filters, needsAttention: f === 'attention', runwayUnder3: f === 'runway' });
    }
    document.getElementById('portfolio-directory')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const uniq = (vals: string[]) => [...new Set(vals)].sort().map((v) => ({ value: v, label: prettyEnum(v) }));
  const sectorOptions = uniq(items.map((i) => i.startup.sector));
  const stageOptions = uniq(items.map((i) => i.startup.stage));
  const headOptions = isAdmin ? users.filter((u) => u.role === 'INVESTMENT_MANAGER').map((u) => ({ value: u.id, label: u.label })) : undefined;

  const handleExportCsv = () => {
    const header = ['Startup', 'Sector', 'Stage', 'TRL', 'Health', 'Band', 'Investibility', 'Runway (months)', 'Cash', 'Net burn / mo', 'Revenue / mo', 'Red flags', 'Critical flags', 'Milestones done', 'Milestones overdue'];
    const rows = visible.map((i) => [
      i.startup.name,
      i.startup.sector,
      i.startup.stage,
      i.startup.trl,
      i.health?.total ?? '',
      i.health?.band ?? '',
      i.investibility?.total ?? '',
      i.runway.months === null ? '' : i.runway.months.toFixed(1),
      i.cash,
      i.burn,
      i.revenue,
      i.flags.length,
      i.criticalFlags,
      `${i.milestones.done}/${i.milestones.total}`,
      i.milestones.overdue,
    ]);
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'portfolio_export.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${plural(visible.length, 'startup')} to CSV`);
  };

  const filtering = activeFilterCount(filters) > 0 || q.length > 0;
  const emptyState =
    items.length === 0 ? (
      <EmptyState
        icon={Inbox}
        title={role === 'INVESTMENT_ASSOCIATE' ? 'No startups assigned to you yet' : 'No startups in your portfolio yet'}
        hint={
          role === 'INVESTMENT_ASSOCIATE'
            ? 'Your portfolio head assigns startups to you. They will show up here.'
            : 'Use Add Startup in the sidebar to bring the first one in.'
        }
      />
    ) : (
      <EmptyState
        icon={FilterX}
        title="No startups match these filters"
        hint={q ? `Nothing matches “${query}” with the current filters.` : 'Try removing a filter.'}
        action={
          filtering ? (
            <Button size="sm" variant="outline" onClick={() => onSummary('all')}>
              Clear filters
            </Button>
          ) : undefined
        }
      />
    );

  const openItem = openId ? items.find((i) => i.startup.id === openId) ?? null : null;

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      <PageHeader
        title="Portfolio"
        subtitle={SUBTITLE[role]}
        actions={
          view === 'directory' && can(currentUser, 'export_csv') ? (
            <Button variant="outline" onClick={handleExportCsv} className="h-10 gap-2 px-4" disabled={!visible.length}>
              <Download className="h-4 w-4" aria-hidden />
              Export CSV
            </Button>
          ) : undefined
        }
      />

      <Tabs value={view} onValueChange={(v) => setView(v as View)}>
        <TabsList aria-label="Portfolio views">
          <TabsTrigger value="directory">Directory</TabsTrigger>
          <TabsTrigger value="compare">Compare</TabsTrigger>
          <TabsTrigger value="insights">Insights</TabsTrigger>
        </TabsList>
      </Tabs>

      {view === 'compare' && <StartupComparison availableStartups={startups} />}
      {view === 'insights' && <PortfolioInsights startups={startups} />}

      {view === 'directory' && (
        <>
          <PortfolioSummary items={items} active={summaryActive} onFilter={onSummary} />

          <NeedsAttentionList items={items} onOpen={openQuickView} />

          <Card id="portfolio-directory" tone="ocean" className="scroll-mt-24 gap-0">
            <CardHeader className="flex flex-row items-center justify-between pb-4">
              <CardTitle>
                <Building2 />
                Directory
                <TonePill tone="ocean" className="tabular-nums">
                  {filtering ? `${visible.length} of ${items.length}` : plural(items.length, 'startup')}
                </TonePill>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 px-4 pb-4 pt-0">
              <DirectoryToolbar
                query={query}
                onQuery={setQuery}
                filters={filters}
                onFilters={setFilters}
                sectors={sectorOptions}
                stages={stageOptions}
                heads={headOptions}
                view={layout}
                onView={(v) => setPortfolioView(currentUser.id, v)}
              />
              {layout === 'table' ? (
                <PortfolioTable
                  items={visible}
                  actions={actions}
                  sort={filters.sort}
                  onSort={(s) => setFilters({ ...filters, sort: s })}
                  showOwners={showOwners}
                  showHead={isAdmin}
                  empty={emptyState}
                />
              ) : visible.length === 0 ? (
                <div className="rounded-[var(--card-radius)] border border-dashed border-ink-200">{emptyState}</div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
                  {visible.map((i: PortfolioItem) => (
                    <StartupCard key={i.startup.id} item={i} actions={actions} showOwners={showOwners} showHead={isAdmin} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <StartupQuickView item={openItem} open={Boolean(openItem)} onOpenChange={(o) => !o && closeQuickView()} actions={actions} />

      {editingStartup && (
        <StartupEditModal startup={editingStartup} isOpen={!!editingStartup} onClose={() => setEditingStartup(null)} onDeleted={() => setEditingStartup(null)} />
      )}

      <ConnectStartupModal isOpen={connectModalOpen} onClose={() => setConnectModalOpen(false)} preselectedStartupId={pitchStartupId} />
    </div>
  );
}

export default function PortfolioDashboard() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-ink-400">Loading portfolio…</div>}>
      <PortfolioContent />
    </Suspense>
  );
}
