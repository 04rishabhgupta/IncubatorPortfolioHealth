'use client';

import { useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Building2, FilterX, Inbox } from 'lucide-react';
import { toast } from 'sonner';
import { useStore } from '@/store';
import { usePrefsStore, useUserPrefs, DEFAULT_PORTFOLIO_FILTERS, type PortfolioFilters } from '@/store/prefs';
import { can } from '@/lib/rbac';
import { plural } from '@/lib/utils';
import { BAND_RANK, attentionOrder, prettyEnum, type PortfolioItem } from '@/lib/portfolioRows';
import { downloadStartupWorkbook } from '@/lib/portfolioExport';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { TonePill } from '@/lib/tones';
import type { Startup } from '@/types';
import { PortfolioSummary, type SummaryFilter } from './PortfolioSummary';
import { NeedsAttentionList } from './NeedsAttentionList';
import { DirectoryToolbar, activeFilterCount, type Option } from './DirectoryToolbar';
import { PortfolioTable } from './PortfolioTable';
import { StartupCard } from './StartupCard';
import { StartupQuickView } from './StartupQuickView';
import { StartupEditModal } from './StartupEditModal';
import type { StartupActions } from './RowActionsMenu';
import { ConnectStartupModal } from '@/components/demoday/ConnectStartupModal';

export const UNASSIGNED = '__none__';

export type DirectoryState = ReturnType<typeof useDirectory>;

/**
 * Search, filters, layout and pins for a startup directory, plus the filtered + sorted rows.
 * `persist` keeps filters in the user's prefs (the Portfolio page); otherwise they live only on
 * this page visit (a head's drilldown, so it never inherits the Portfolio page's filters).
 * Head / manager filters only apply when the page offers them.
 */
export function useDirectory(items: PortfolioItem[], { persist, byHead = false, byManager = false }: { persist: boolean; byHead?: boolean; byManager?: boolean }) {
  const userId = useStore((s) => s.currentUser?.id);
  const prefs = useUserPrefs(userId);
  const { setPortfolioView, setPortfolioFilters } = usePrefsStore();
  const [query, setQuery] = useState('');
  const [localFilters, setLocalFilters] = useState<PortfolioFilters>(DEFAULT_PORTFOLIO_FILTERS);

  const filters: PortfolioFilters = persist ? { ...DEFAULT_PORTFOLIO_FILTERS, ...prefs.portfolioFilters } : localFilters;
  const setFilters = (f: PortfolioFilters) => (persist ? userId && setPortfolioFilters(userId, f) : setLocalFilters(f));
  const layout = prefs.portfolioView ?? 'table';
  const setLayout = (v: 'table' | 'cards') => userId && setPortfolioView(userId, v);
  const pinnedIds = useMemo(() => new Set(prefs.pinned), [prefs.pinned]);

  const q = query.trim().toLowerCase();
  const visible = items
    .filter((i) => {
      const s = i.startup;
      if (q && ![s.name, s.sector, prettyEnum(s.sector), s.oneLiner ?? ''].some((t) => t.toLowerCase().includes(q))) return false;
      if (filters.bands.length && !filters.bands.includes(i.health ? i.health.band : 'NONE')) return false;
      if (filters.sectors.length && !filters.sectors.includes(s.sector)) return false;
      if (filters.stages.length && !filters.stages.includes(s.stage)) return false;
      if (byHead && filters.heads.length && !filters.heads.includes(s.managerId)) return false;
      if (byManager && filters.managers?.length && !filters.managers.includes(s.associateId || UNASSIGNED)) return false;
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

  const filtering = activeFilterCount(filters) > 0 || q.length > 0;
  return { query, setQuery, filters, setFilters, layout, setLayout, pinnedIds, visible, filtering };
}

/**
 * The Portfolio directory: summary tiles, "Needs attention" triage, the filterable table / card
 * grid, and the quick-view panel (opened via ?startup=<id>, so it can be linked and the back
 * button closes it). Used by /portfolio and by a portfolio head's drilldown.
 */
export function PortfolioDirectory({
  dir,
  items,
  headOptions,
  managerOptions,
  showOwners,
  showHead,
  empty,
}: {
  dir: DirectoryState;
  items: PortfolioItem[];
  headOptions?: Option[];
  managerOptions?: Option[];
  showOwners: boolean;
  showHead: boolean;
  /** Copy for when there are no startups at all. */
  empty: { title: string; hint: string };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const openId = searchParams.get('startup');
  const currentUser = useStore((s) => s.currentUser);
  const togglePin = usePrefsStore((s) => s.togglePin);

  const [editingStartup, setEditingStartup] = useState<Startup | null>(null);
  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [pitchStartupId, setPitchStartupId] = useState<string | undefined>(undefined);
  // Remember whether this page pushed the ?startup= entry, so closing the panel can pop it
  // (back button stays meaningful) instead of leaving a duplicate history entry.
  const openedHere = useRef(false);

  if (!currentUser) return null;
  const { query, setQuery, filters, setFilters, layout, setLayout, visible, filtering, pinnedIds } = dir;

  const hrefWith = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) p.delete(k);
      else p.set(k, v);
    }
    const qs = p.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };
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

  const actions: StartupActions = {
    onQuickView: openQuickView,
    onEdit: (s) => setEditingStartup(s),
    onExport: downloadStartupWorkbook,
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

  const emptyState =
    items.length === 0 ? (
      <EmptyState icon={Inbox} title={empty.title} hint={empty.hint} />
    ) : (
      <EmptyState
        icon={FilterX}
        title="No startups match these filters"
        hint={query.trim() ? `Nothing matches “${query}” with the current filters.` : 'Try removing a filter.'}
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
            managers={managerOptions}
            view={layout}
            onView={setLayout}
          />
          {layout === 'table' ? (
            <PortfolioTable
              items={visible}
              actions={actions}
              sort={filters.sort}
              onSort={(s) => setFilters({ ...filters, sort: s })}
              showOwners={showOwners}
              showHead={showHead}
              empty={emptyState}
            />
          ) : visible.length === 0 ? (
            <div className="rounded-[var(--card-radius)] border border-dashed border-ink-200">{emptyState}</div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {visible.map((i) => (
                <StartupCard key={i.startup.id} item={i} actions={actions} showOwners={showOwners} showHead={showHead} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <StartupQuickView item={openItem} open={Boolean(openItem)} onOpenChange={(o) => !o && closeQuickView()} actions={actions} />

      {editingStartup && (
        <StartupEditModal startup={editingStartup} isOpen={!!editingStartup} onClose={() => setEditingStartup(null)} onDeleted={() => setEditingStartup(null)} />
      )}

      <ConnectStartupModal isOpen={connectModalOpen} onClose={() => setConnectModalOpen(false)} preselectedStartupId={pitchStartupId} />
    </>
  );
}
