'use client';

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useStore } from '@/store';
import { scopeStartups } from '@/lib/rbac';
import { TODAY } from '@/lib/clock';
import { getLatestMetrics, getRunwayMonths } from '@/lib/derived';
import { getStartupHealth, getStartupRedFlags } from '@/lib/oversight';
import { AdminOversight, MentorActivity } from '@/components/portfolio/AdminOversight';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { PinnedStrip } from '@/components/dashboard/PinnedStrip';
import { TONES, TonePill, ToneAvatar, ToneIcon, type AccentTone } from '@/lib/tones';
import { cn, plural } from '@/lib/utils';
import Link from 'next/link';
import { DataTable } from '@/components/ui/data-table';
import { columns, PortfolioRow } from './columns';
import { StartupEditModal } from '@/components/portfolio/StartupEditModal';
import { StartupComparison } from '@/components/portfolio/StartupComparison';
import { generateStartupExcel } from '@/lib/excelService';
import { ConnectStartupModal } from '@/components/demoday/ConnectStartupModal';
import { Startup } from '@/types';
import { toast } from 'sonner';
import { Send, Sparkles, Building2, ShieldAlert, Scale, Users } from 'lucide-react';
import { generateInsights } from '@/lib/insights';
import { regulatory as seedRegulatory } from '@/data/seed/regulatory';

function PortfolioContent() {
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab');

  const {
    currentUser,
    startups: allStartups,
    metrics,
    assessments,
    milestones,
    dataRequests,
    submissions,
    mentorMatches,
    mentors,
    regulatoryItems,
  } = useStore();

  const [editingStartup, setEditingStartup] = useState<Startup | null>(null);
  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [selectedStartupId, setSelectedStartupId] = useState<string | undefined>(undefined);

  if (!currentUser) return null;

  const startups = scopeStartups(currentUser, allStartups).filter((s) => !s.archived);

  const handleDownloadExcel = (s: Startup) => {
    try {
      const buffer = generateStartupExcel(s);
      const blob = new Blob([buffer as Uint8Array<ArrayBuffer>], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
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

  const handleExport = (data: PortfolioRow[]) => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'Startup,Sector,Stage,TRL,Health,Investibility,Runway,Cash,Burn,Revenue\n' +
      data
        .map(
          (e) =>
            `${e.startup.name},${e.startup.sector},${e.startup.stage},${e.startup.trl},${e.health?.total || ''},${
              e.investibility?.total || ''
            },${e.runway.toFixed(1)},${e.cash},${e.burn},${e.revenue}`
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'portfolio_export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // If tab is compare, show StartupComparison tool
  if (tab === 'compare') {
    return (
      <div className="space-y-6 animate-in fade-in-50 duration-200">
        <PageHeader
          back={{ href: '/portfolio', label: 'Back to directory' }}
          title="Startup Benchmarking"
          subtitle="Side-by-side comparative analysis of portfolio startups across valuation, health, runway, and TRL."
        />
        <StartupComparison availableStartups={startups} />
      </div>
    );
  }

  // If tab is insights, show AI Diagnostics
  if (tab === 'insights') {
    const activeRegulatory = regulatoryItems && regulatoryItems.length > 0 ? regulatoryItems : seedRegulatory;
    const insights = generateInsights(startups, activeRegulatory, metrics, assessments, mentors, mentorMatches, TODAY);

    const insightStyle: Record<string, { tone: AccentTone; icon: typeof Users }> = {
      PORTFOLIO_RISK: { tone: 'rose', icon: ShieldAlert },
      REGULATORY: { tone: 'amber', icon: Scale },
      MENTOR_RECOMMENDATION: { tone: 'violet', icon: Users },
    };

    return (
      <div className="space-y-6 animate-in fade-in-50 duration-200">
        <PageHeader
          back={{ href: '/portfolio', label: 'Back to directory' }}
          title="AI Diagnostics & Risk Signals"
          subtitle="Automated venture diagnostics, regulatory mandates, and risk intelligence feed."
        />

        <div className="space-y-5">
          <div className="flex flex-col gap-3 rounded-2xl border border-[var(--tint-violet-ring)] bg-[linear-gradient(135deg,var(--tint-violet-bg)_0%,#FFFFFF_75%)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className={cn('flex items-center gap-3 text-[13px] leading-5', TONES.violet.text)}>
              <ToneIcon tone="violet" icon={Sparkles} gradient size="sm" />
              <span>
                <b className="font-semibold">AI Diagnostics & Regulatory Intelligence Feed:</b> Grounded in database-synced regulatory mandates and portfolio performance.
              </span>
            </div>
            <TonePill tone="emerald" dot className="self-start sm:self-auto">
              Database Feed Active
            </TonePill>
          </div>
          {insights.length === 0 && (
            <EmptyState
              framed
              icon={Sparkles}
              tone="violet"
              title="No signals right now"
              hint="Regulatory, risk and mentor diagnostics for your startups will appear here."
            />
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {insights.map((ins) => {
              const { tone, icon: Icon } = insightStyle[ins.category] ?? { tone: 'ocean' as AccentTone, icon: Sparkles };
              return (
                <Card key={ins.id} tone={tone} accent>
                  <CardHeader className="gap-3">
                    <div className="flex items-center justify-between gap-3">
                      <TonePill tone={tone} dot className="capitalize">
                        {ins.category.replace(/_/g, ' ').toLowerCase()}
                      </TonePill>
                      <span className="text-xs font-medium text-ink-500">
                        {ins.startupsAffected.length} Startup{ins.startupsAffected.length > 1 ? 's' : ''} Affected
                      </span>
                    </div>
                    <CardTitle className="text-[0.9375rem] leading-snug">
                      <Icon />
                      {ins.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col gap-3">
                    <div className="rounded-xl bg-ink-25 px-3.5 py-3 text-[13px] leading-relaxed text-ink-600">
                      <b className="font-semibold text-ink-900">Why it matters:</b> {ins.whyItMatters}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ins.startupsAffected.map((s) => (
                        <Link
                          key={s.id}
                          href={`/startups/${s.id}`}
                          className="inline-flex h-7 items-center gap-1.5 rounded-full border border-ink-200 bg-surface pl-0.5 pr-2.5 text-xs font-medium text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-900"
                        >
                          <ToneAvatar name={s.name} size="xs" />
                          {s.name}
                        </Link>
                      ))}
                    </div>
                    <div className="mt-auto flex justify-end pt-1">
                      <Button variant="outline" size="sm">
                        {ins.suggestedAction.label}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Row Data for Startup Directory Table
  const tableData: PortfolioRow[] = startups.map((s) => {
    const health = getStartupHealth(s, assessments);
    const flags = getStartupRedFlags(s, { metrics, assessments, milestones, dataRequests, submissions }, TODAY);
    const runway = getRunwayMonths(s.id, metrics);
    const sMetrics = getLatestMetrics(s.id, metrics);
    const sMilestones = milestones.filter((m) => m.startupId === s.id);
    const doneMilestones = sMilestones.filter((m) => m.status === 'COMPLETED').length;
    const overdueMilestones = sMilestones.filter((m) => {
      if (['NOT_STARTED', 'IN_PROGRESS', 'DELAYED', 'AT_RISK'].includes(m.status)) {
        const target = m.revisedDate || m.targetDate;
        const diffDays = (new Date(TODAY).getTime() - new Date(target).getTime()) / (1000 * 3600 * 24);
        return diffDays > 14;
      }
      return false;
    }).length;

    const allAccepted = submissions
      .filter((sub) => sub.startupId === s.id && sub.status === 'ACCEPTED')
      .sort((a, b) => new Date(b.submittedOn).getTime() - new Date(a.submittedOn).getTime());
    let lastUpdateDays = null;
    if (allAccepted.length > 0) {
      lastUpdateDays = Math.floor(
        (new Date(TODAY).getTime() - new Date(allAccepted[0].submittedOn).getTime()) / (1000 * 3600 * 24)
      );
    }

    const openRequests = dataRequests.filter((r) => r.startupId === s.id && r.status === 'OPEN').length;
    const activeMentors = mentorMatches.filter((m) => m.startupId === s.id && m.status === 'ACTIVE').length;

    return {
      startup: s,
      health: health ? { total: health.total, band: health.band, delta: health.delta } : null,
      investibility: s.investibility ? { total: s.investibility.total, grade: s.investibility.grade } : null,
      redFlags: flags.map((f) => f.text),
      runway,
      cash: sMetrics?.cashBalance || 0,
      burn: sMetrics?.monthlyBurn || 0,
      revenue: sMetrics?.monthlyRevenue || 0,
      milestonesText: `${doneMilestones}/${sMilestones.length} done`,
      overdueMilestones,
      lastUpdateDays,
      openRequests,
      activeMentors,
      onEdit: (st) => setEditingStartup(st),
      onDownload: (st) => handleDownloadExcel(st),
    };
  });

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      <PageHeader
        title="Startup Directory"
        subtitle="Active portfolio startups with real-time health, investibility rating, red flag detection, and action tools."
        actions={
          <Button
            onClick={() => {
              setSelectedStartupId(undefined);
              setConnectModalOpen(true);
            }}
            className="h-10 gap-2 px-4"
          >
            <Send className="h-4 w-4" />
            Pitch to VC
          </Button>
        }
      />

      <PinnedStrip />

      {/* Startup Directory Table */}
      <Card tone="ocean" className="gap-0">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>
            <Building2 />
            Active cohort
            <TonePill tone="ocean" className="tabular-nums">
              {plural(startups.length, 'startup')}
            </TonePill>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-1 pt-0">
          <DataTable
            columns={columns.filter((c) => {
              const key = 'accessorKey' in c ? c.accessorKey : undefined;
              if (key === 'managerId') return currentUser.role === 'ADMIN';
              if (key === 'associateId')
                return currentUser.role === 'ADMIN' || currentUser.role === 'INVESTMENT_MANAGER';
              return true;
            })}
            data={tableData}
            showExport={currentUser.role !== 'INVESTMENT_ASSOCIATE'}
            onExport={handleExport}
          />
        </CardContent>
      </Card>

      {/* Portfolio Head only: health, red flags and Mentor Connect activity for their startups */}
      {currentUser.role === 'INVESTMENT_MANAGER' && <AdminOversight startups={startups} />}
      {currentUser.role === 'INVESTMENT_MANAGER' && <MentorActivity startups={startups} />}

      {/* Edit Modal */}
      {editingStartup && (
        <StartupEditModal
          startup={editingStartup}
          isOpen={!!editingStartup}
          onClose={() => setEditingStartup(null)}
          onDeleted={() => setEditingStartup(null)}
        />
      )}

      {/* Connect to VC Modal */}
      <ConnectStartupModal
        isOpen={connectModalOpen}
        onClose={() => setConnectModalOpen(false)}
        preselectedStartupId={selectedStartupId}
      />
    </div>
  );
}

export default function PortfolioDashboard() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-ink-400">Loading Startup Directory...</div>}>
      <PortfolioContent />
    </Suspense>
  );
}
