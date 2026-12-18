'use client';

import { Suspense, useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Download } from 'lucide-react';
import { useStore } from '@/store';
import { can, scopeStartups } from '@/lib/rbac';
import { TODAY } from '@/lib/clock';
import { buildPortfolioItem } from '@/lib/portfolioRows';
import { downloadPortfolioCsv } from '@/lib/portfolioExport';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PortfolioDirectory, useDirectory } from '@/components/portfolio/PortfolioDirectory';
import { PortfolioInsights } from '@/components/portfolio/PortfolioInsights';
import { StartupComparison } from '@/components/portfolio/StartupComparison';

type View = 'directory' | 'compare' | 'insights';

const SUBTITLE: Record<string, string> = {
  ADMIN: 'Every active startup across all portfolio heads: health, runway, red flags and investibility at a glance.',
  INVESTMENT_MANAGER: 'The startups you head: what needs attention first, and how each one is doing.',
  INVESTMENT_ASSOCIATE: 'The startups assigned to you: what needs attention first, and how each one is doing.',
};

function PortfolioContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const view: View = tabParam === 'compare' || tabParam === 'insights' ? tabParam : 'directory';

  const { currentUser, users, startups: allStartups, metrics, assessments, milestones, dataRequests, submissions, mentorMatches } = useStore();

  const startups = useMemo(
    () => (currentUser ? scopeStartups(currentUser, allStartups).filter((s) => !s.archived) : []),
    [currentUser, allStartups],
  );
  const items = useMemo(
    () => startups.map((s) => buildPortfolioItem(s, { metrics, assessments, milestones, dataRequests, submissions, mentorMatches }, TODAY)),
    [startups, metrics, assessments, milestones, dataRequests, submissions, mentorMatches],
  );
  const isAdmin = currentUser?.role === 'ADMIN';
  const dir = useDirectory(items, { persist: true, byHead: isAdmin });

  if (!currentUser) return null;
  const role = currentUser.role;

  // Tab lives in the query string so each view can be linked; switching closes any quick view.
  const setView = (v: View) => {
    const p = new URLSearchParams(searchParams.toString());
    if (v === 'directory') p.delete('tab');
    else p.set('tab', v);
    p.delete('startup');
    const qs = p.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const headOptions = isAdmin ? users.filter((u) => u.role === 'INVESTMENT_MANAGER').map((u) => ({ value: u.id, label: u.label })) : undefined;

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      <PageHeader
        title="Portfolio"
        subtitle={SUBTITLE[role]}
        actions={
          view === 'directory' && can(currentUser, 'export_csv') ? (
            <Button variant="outline" onClick={() => downloadPortfolioCsv(dir.visible, 'portfolio_export.csv')} className="h-10 gap-2 px-4" disabled={!dir.visible.length}>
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
        <PortfolioDirectory
          dir={dir}
          items={items}
          headOptions={headOptions}
          showOwners={role !== 'INVESTMENT_ASSOCIATE'}
          showHead={isAdmin}
          empty={
            role === 'INVESTMENT_ASSOCIATE'
              ? { title: 'No startups assigned to you yet', hint: 'Your portfolio head assigns startups to you. They will show up here.' }
              : { title: 'No startups in your portfolio yet', hint: 'Use Add Startup in the sidebar to bring the first one in.' }
          }
        />
      )}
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
