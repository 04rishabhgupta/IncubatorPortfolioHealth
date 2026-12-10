'use client';

import { useState } from 'react';
import { useStore } from '@/store';
import { useParams } from 'next/navigation';
import { getLatestApprovedAssessment, getRunwayMonths, getLatestMetrics } from '@/lib/derived';
import { TODAY } from '@/lib/clock';
import { DataTable } from '@/components/ui/data-table';
import { columns, PortfolioRow } from '@/app/(authenticated)/portfolio/columns';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { TONES, TonePill, ToneAvatar, scoreTone } from '@/lib/tones';
import { cn } from '@/lib/utils';
import { Building2, HeartPulse, Sparkles, IndianRupee, Hourglass, ShieldAlert, UserCheck, UserX } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { StartupComparison } from '@/components/portfolio/StartupComparison';
import { formatINR } from '@/lib/utils';
import { Startup } from '@/types';
import { generateStartupExcel } from '@/lib/excelService';
import { toast } from 'sonner';
import Link from 'next/link';

/** "Portfolio Head 1" -> "PH1", "Portfolio Manager 3" -> "PM3"; other names use ToneAvatar's own initials. */
const roleInitials = (label: string) => {
  const m = label.match(/^Portfolio (Head|Manager) (\S+)$/);
  return m ? `P${m[1][0]}${m[2]}` : undefined;
};

export default function ManagerDrillDown() {
  const params = useParams();
  const mgrId = params.id as string;
  const { startups, metrics, assessments, submissions, mentorMatches, milestones, dataRequests, users } = useStore();
  const [activeTab, setActiveTab] = useState<'portfolio' | 'associates' | 'compare'>('portfolio');

  const manager = users.find((u) => u.id === mgrId);
  if (!manager)
    return (
      <EmptyState
        framed
        icon={UserX}
        tone="rose"
        title="Manager not found"
        action={
          <Link href="/admin" className={cn('text-sm font-semibold hover:underline', TONES.ocean.text)}>
            Back to overview
          </Link>
        }
      />
    );

  const associates = users.filter((u) => u.managerId === mgrId);
  const mStartups = startups.filter((s) => s.managerId === mgrId && !s.archived);

  // Compute stats for manager
  let mHealth = 0,
    mCount = 0,
    mInvestTotal = 0,
    mInvestCount = 0,
    mAtRisk = 0,
    totalDisbursed = 0;

  const mBands = { HEALTHY: 0, WATCH: 0, AT_RISK: 0, CRITICAL: 0 };
  const mRunways: number[] = [];
  const mHealthHistory: Record<string, number> = { '2026-06': 0, '2026-09': 0 };
  const mHealthHistoryCounts: Record<string, number> = { '2026-06': 0, '2026-09': 0 };

  const tableData: PortfolioRow[] = [];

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
      toast.success(`Exported ${s.name} workbook`);
    } catch (e) {
      console.error(e);
      toast.error('Failed to export Excel');
    }
  };

  mStartups.forEach((s) => {
    const a = getLatestApprovedAssessment(s.id, assessments);
    if (a) {
      mHealth += a.total;
      mCount++;
      mBands[a.band]++;
      if (['AT_RISK', 'CRITICAL'].includes(a.band)) mAtRisk++;
    }

    if (s.investibility?.total) {
      mInvestTotal += s.investibility.total;
      mInvestCount++;
    }

    totalDisbursed += s.grantDisbursed;

    const r = getRunwayMonths(s.id, metrics);
    mRunways.push(r);

    const sMilestones = milestones.filter((m) => m.startupId === s.id);
    const overdueM = sMilestones.filter((m) => {
      if (['NOT_STARTED', 'IN_PROGRESS', 'DELAYED', 'AT_RISK'].includes(m.status)) {
        const target = m.revisedDate || m.targetDate;
        return (new Date(TODAY).getTime() - new Date(target).getTime()) / (1000 * 3600 * 24) > 14;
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

    const act = mentorMatches.filter((m) => m.startupId === s.id && m.status === 'ACTIVE').length;

    ['2026-06', '2026-09'].forEach((mon) => {
      const mh = assessments.find((ass) => ass.startupId === s.id && ass.month === mon && ass.status === 'APPROVED');
      if (mh) {
        mHealthHistory[mon] += mh.total;
        mHealthHistoryCounts[mon]++;
      }
    });

    // Populate TableRow
    const sMetrics = getLatestMetrics(s.id, metrics);
    const doneMilestones = sMilestones.filter((m) => m.status === 'COMPLETED').length;
    const openRequests = dataRequests.filter((req) => req.startupId === s.id && req.status === 'OPEN').length;

    tableData.push({
      startup: s,
      health: a ? { total: a.total, band: a.band, delta: a.delta3m } : null,
      investibility: s.investibility ? { total: s.investibility.total, grade: s.investibility.grade } : null,
      redFlags: s.aiAnalysis?.redFlags || [],
      runway: r,
      cash: sMetrics?.cashBalance || 0,
      burn: sMetrics?.monthlyBurn || 0,
      revenue: sMetrics?.monthlyRevenue || 0,
      milestonesText: `${doneMilestones}/${sMilestones.length} done`,
      overdueMilestones: overdueM,
      lastUpdateDays,
      openRequests,
      activeMentors: act,
      onDownload: (st) => handleDownloadExcel(st),
    });
  });

  mRunways.sort((a, b) => a - b);
  const mMedianRunway =
    mRunways.length > 0
      ? mRunways.length % 2 !== 0
        ? mRunways[Math.floor(mRunways.length / 2)]
        : (mRunways[mRunways.length / 2 - 1] + mRunways[mRunways.length / 2]) / 2
      : 0;

  const avgHealth = mCount > 0 ? Math.round(mHealth / mCount) : 0;
  const avgInvest = mInvestCount > 0 ? Math.round(mInvestTotal / mInvestCount) : 76;

  let change3m = 0;
  const avgSep = mHealthHistoryCounts['2026-09'] > 0 ? mHealthHistory['2026-09'] / mHealthHistoryCounts['2026-09'] : 0;
  const avgJun = mHealthHistoryCounts['2026-06'] > 0 ? mHealthHistory['2026-06'] / mHealthHistoryCounts['2026-06'] : 0;
  if (avgSep && avgJun) change3m = avgSep - avgJun;

  // Associates Breakdown
  const associateRows = associates.map((assoc) => {
    const aStartups = mStartups.filter((s) => s.associateId === assoc.id);
    let aHealth = 0,
      aCount = 0;
    aStartups.forEach((s) => {
      const ah = getLatestApprovedAssessment(s.id, assessments);
      if (ah) {
        aHealth += ah.total;
        aCount++;
      }
    });
    return {
      assoc,
      startupsCount: aStartups.length,
      avgHealth: aCount > 0 ? Math.round(aHealth / aCount) : 0,
    };
  });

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
    link.setAttribute('download', `${manager.label.replace(' ', '_')}_export.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const healthTone = mCount > 0 ? scoreTone(avgHealth) : 'neutral';
  // getRunwayMonths returns 99 when a startup has no burn data, so a median of 99+ means "unknown".
  const runwayKnown = mStartups.length > 0 && mMedianRunway < 99;

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      {/* Top Banner */}
      <PageHeader
        back={{ href: '/admin', label: 'Back to overview' }}
        eyebrow={
          <TonePill tone="ocean" dot>
            Top-Level View
          </TonePill>
        }
        title={
          <span className="flex items-center gap-3">
            <ToneAvatar name={manager.label} initials={roleInitials(manager.label)} size="lg" square className="shadow-[var(--shadow-tone)]" />
            <span className="min-w-0">{manager.label} Portfolio</span>
          </span>
        }
        subtitle={
          <>
            {associates.length} Portfolio Managers • {mStartups.length} Startups • Avg Health:{' '}
            <span className="font-semibold text-[#101828]">{avgHealth}</span>
            <span className={cn('ml-2 font-semibold', change3m >= 0 ? TONES.emerald.text : TONES.rose.text)}>
              ({change3m > 0 ? '▲' : '▼'} {Math.abs(change3m).toFixed(1)} vs 3m ago)
            </span>
          </>
        }
        actions={
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'portfolio' | 'associates' | 'compare')} className="w-full min-w-0 md:w-auto">
            <TabsList>
              <TabsTrigger value="portfolio">
                Portfolio Table ({mStartups.length})
              </TabsTrigger>
              <TabsTrigger value="compare">
                Compare Startups
              </TabsTrigger>
              <TabsTrigger value="associates">
                Portfolio Managers ({associates.length})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        }
      />

      {/* KPI Cards Strip: one gradient row (headline numbers), then a white secondary row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          tone="ocean"
          title="Startups"
          value={mStartups.length}
          icon={Building2}
          subtitle="Active ventures"
          emptyHint="No ventures assigned yet"
        />
        <StatCard
          tone={healthTone === 'neutral' ? undefined : healthTone}
          title="Avg Health"
          value={avgHealth}
          icon={HeartPulse}
          subtitle="0-100 score"
          emptyHint="No approved assessments yet"
        />
        <StatCard
          tone="rose"
          title="At Risk / Alerts"
          value={mAtRisk}
          icon={ShieldAlert}
          subtitle="Requires review"
          emptyHint="Nothing needs review"
        />
        <StatCard
          title="Investibility"
          value={`${avgInvest}/100`}
          icon={Sparkles}
          valueClassName={TONES.violet.text}
          trend="Grade A"
          trendTone="violet"
        />
        <StatCard
          title="Disbursed"
          value={formatINR(totalDisbursed)}
          icon={IndianRupee}
          valueClassName={totalDisbursed > 0 ? TONES.emerald.text : undefined}
          subtitle="Grants"
          emptyHint="No grants disbursed yet"
        />
        <StatCard
          title="Median Runway"
          value={runwayKnown ? `${mMedianRunway.toFixed(1)}m` : '—'}
          icon={Hourglass}
          valueClassName={runwayKnown && mMedianRunway < 6 ? (mMedianRunway < 3 ? TONES.rose.text : TONES.amber.text) : undefined}
          subtitle="Cash buffer"
          emptyHint="No runway data yet"
        />
      </div>

      {/* TAB 1: Manager Top-Level Portfolio Table */}
      {activeTab === 'portfolio' && (
        <Card tone="ocean" className="gap-0">
          <CardHeader>
            <CardTitle>
              <Building2 />
              <span className="min-w-0">
                <span className="block">{manager.label} Portfolio Companies</span>
                <span className="mt-0.5 block font-sans text-[0.8125rem] font-normal leading-5 tracking-normal text-[#667085]">
                  Comprehensive view of ventures supervised under this portfolio head.
                </span>
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-1 pt-0">
            <DataTable
              columns={columns.filter((c) => !('accessorKey' in c && c.accessorKey === 'managerId'))}
              data={tableData}
              showExport={true}
              onExport={handleExport}
            />
          </CardContent>
        </Card>
      )}

      {/* TAB 2: Startup Comparison */}
      {activeTab === 'compare' && (
        <StartupComparison availableStartups={mStartups} />
      )}

      {/* TAB 3: Associates Breakdown */}
      {activeTab === 'associates' && (
        <Card tone="emerald" className="gap-0 pb-2">
          <CardHeader className="pb-4">
            <CardTitle>
              <UserCheck />
              <span className="min-w-0">
                <span className="block">Assigned Portfolio Managers</span>
                <span className="mt-0.5 block font-sans text-[0.8125rem] font-normal leading-5 tracking-normal text-[#667085]">
                  Portfolio Managers reporting to {manager.label} and their respective portfolio health averages.
                </span>
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-3">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Portfolio Manager</TableHead>
                  <TableHead>Assigned Startups</TableHead>
                  <TableHead>Average Health</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {associateRows.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={3} className="whitespace-normal p-0">
                      <EmptyState
                        size="compact"
                        icon={UserCheck}
                        tone="emerald"
                        title="No portfolio managers assigned"
                        hint={`Portfolio Managers reporting to ${manager.label} will appear here.`}
                      />
                    </TableCell>
                  </TableRow>
                )}
                {associateRows.map((row) => {
                  const t = TONES[row.avgHealth > 0 ? scoreTone(row.avgHealth) : 'neutral'];
                  return (
                    <TableRow key={row.assoc.id}>
                      <TableCell className="py-3.5">
                        <div className="flex items-center gap-3">
                          <ToneAvatar name={row.assoc.label} initials={roleInitials(row.assoc.label)} />
                          <span className="font-semibold text-[#101828]">{row.assoc.label}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-3.5 font-semibold tabular-nums">{row.startupsCount}</TableCell>
                      <TableCell className="py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className={cn('w-14 tabular-nums', row.avgHealth > 0 ? 'font-semibold text-[#101828]' : 'text-[#98A2B3]')}>
                            {row.avgHealth}
                            <span className="font-normal text-[#98A2B3]">/100</span>
                          </span>
                          <span className="h-1.5 w-20 overflow-hidden rounded-full bg-[#EEF1F5]">
                            <span className={cn('block h-full rounded-full', t.solid)} style={{ width: `${row.avgHealth}%` }} />
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
