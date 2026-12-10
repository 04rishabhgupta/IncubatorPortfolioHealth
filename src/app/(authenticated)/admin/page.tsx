'use client';

import { useStore } from '@/store';
import { TODAY } from '@/lib/clock';
import { getLatestApprovedAssessment, getRunwayMonths, getNeedsAttentionRules } from '@/lib/derived';
import { formatINRExact } from '@/lib/utils';
import { Button } from '@/components/ui/button';

import {
  StatCard,
} from '@/components/ui/stat-card';
import { OverviewHighlights } from '@/components/portfolio/OverviewHighlights';
import { atRiskSeries, avgHealthSeries, lastMonths, runwayUnder3Series, usableSeries } from '@/lib/kpiSeries';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import Link from 'next/link';

import { useRouter } from 'next/navigation';
import {
  Radar,
  ArrowUpRight,
  Building2,
  IndianRupee,
  Users,
  FileText,
  ShieldAlert,
  Presentation,
} from 'lucide-react';

export default function AdminOverview() {
  const router = useRouter();
  const currentUser = useStore((st) => st.currentUser);
  const { startups, metrics, assessments, submissions, mentorMatches, milestones, dataRequests, users, investors, demoDays, pitchConnections } = useStore();

  const managers = users.filter((u) => u.role === 'INVESTMENT_MANAGER');

  // Compute Overall KPIs
  let totalDisbursed = 0;
  let totalSanctioned = 0;
  let runwayUnder3 = 0;
  const activeMatches = mentorMatches.filter((m) => m.status === 'ACTIVE').length;
  let atRiskCritical = 0;
  let totalHealth = 0;
  let healthCount = 0;
  let currentMonthAssApproved = 0;

  const demoDate = new Date(TODAY);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const prevMonthStr = `${demoDate.getFullYear()}-${String(demoDate.getMonth() + 1).padStart(2, '0')}`;

  startups.forEach((s) => {
    if (s.archived) return;
    totalDisbursed += s.grantDisbursed;
    totalSanctioned += s.grantSanctioned;

    const r = getRunwayMonths(s.id, metrics);
    if (r < 3) runwayUnder3++;

    const a = getLatestApprovedAssessment(s.id, assessments);
    if (a) {
      totalHealth += a.total;
      healthCount++;
      if (['AT_RISK', 'CRITICAL'].includes(a.band)) atRiskCritical++;
    }

    const hasApprovedPrev = assessments.some(
      (ass) => ass.startupId === s.id && ass.status === 'APPROVED'
    );
    if (hasApprovedPrev) currentMonthAssApproved++;
  });

  const pendingSubmissions = submissions.filter((s) => s.status === 'PENDING_REVIEW').length;

  // Manager Comparison Data
  const managerRows = managers.map((mgr) => {
    const mStartups = startups.filter((s) => s.managerId === mgr.id && !s.archived);
    const mAssociates = users.filter((u) => u.managerId === mgr.id).length;

    let mHealth = 0,
      mCount = 0,
      mAtRisk = 0,
      mRunwayU3 = 0,
      mOverdueMilestones = 0,
      mOverdueUpdates = 0,
      mPendingSubs = 0,
      mActiveMatches = 0;
    const mBands = { HEALTHY: 0, WATCH: 0, AT_RISK: 0, CRITICAL: 0 };
    const mRunways: number[] = [];
    const mHealthHistory: Record<string, number> = { '2026-06': 0, '2026-07': 0, '2026-08': 0, '2026-09': 0 };
    const mHealthHistoryCounts: Record<string, number> = { '2026-06': 0, '2026-07': 0, '2026-08': 0, '2026-09': 0 };

    let currentAssApproved = 0;

    mStartups.forEach((s) => {
      const a = getLatestApprovedAssessment(s.id, assessments);
      if (a) {
        mHealth += a.total;
        mCount++;
        if (['AT_RISK', 'CRITICAL'].includes(a.band)) mAtRisk++;
        mBands[a.band]++;
      }

      const r = getRunwayMonths(s.id, metrics);
      mRunways.push(r);
      if (r < 3) mRunwayU3++;

      const sMilestones = milestones.filter((m) => m.startupId === s.id);
      mOverdueMilestones += sMilestones.filter((m) => {
        if (['NOT_STARTED', 'IN_PROGRESS', 'DELAYED', 'AT_RISK'].includes(m.status)) {
          const target = m.revisedDate || m.targetDate;
          const diffDays = (new Date(TODAY).getTime() - new Date(target).getTime()) / (1000 * 3600 * 24);
          return diffDays > 14;
        }
        return false;
      }).length;

      const hasApproved = assessments.some((ass) => ass.startupId === s.id && ass.status === 'APPROVED');
      if (hasApproved) currentAssApproved++;

      const allAccepted = submissions
        .filter((sub) => sub.startupId === s.id && sub.status === 'ACCEPTED')
        .sort((x, y) => new Date(y.submittedOn).getTime() - new Date(x.submittedOn).getTime());
      if (allAccepted.length === 0) {
        mOverdueUpdates++;
      } else {
        const diffDays = (new Date(TODAY).getTime() - new Date(allAccepted[0].submittedOn).getTime()) / (1000 * 3600 * 24);
        if (diffDays > 35) mOverdueUpdates++;
      }

      mPendingSubs += submissions.filter((sub) => sub.startupId === s.id && sub.status === 'PENDING_REVIEW').length;
      mActiveMatches += mentorMatches.filter((mm) => mm.startupId === s.id && mm.status === 'ACTIVE').length;

      // History for trend
      assessments
        .filter((ass) => ass.startupId === s.id && ass.status === 'APPROVED')
        .forEach((ass) => {
          if (mHealthHistory[ass.month] !== undefined) {
            mHealthHistory[ass.month] += ass.total;
            mHealthHistoryCounts[ass.month]++;
          }
        });
    });

    const avgH = mCount > 0 ? Math.round(mHealth / mCount) : 0;
    mRunways.sort((x, y) => x - y);
    const medianRunway =
      mRunways.length > 0
        ? mRunways.length % 2 !== 0
          ? mRunways[Math.floor(mRunways.length / 2)]
          : (mRunways[mRunways.length / 2 - 1] + mRunways[mRunways.length / 2]) / 2
        : 0;

    const historyData = ['2026-06', '2026-07', '2026-08', '2026-09'].map((mon) => {
      const c = mHealthHistoryCounts[mon];
      return c > 0 ? Math.round(mHealthHistory[mon] / c) : 0;
    });

    // 3-month change from real history (latest approved score as of each month); null if not comparable.
    const hist3 = avgHealthSeries(mStartups, assessments, lastMonths(TODAY, 4));
    const change3m: number | null = hist3[0] !== null && hist3[3] !== null ? hist3[3] - hist3[0] : null;

    return {
      mgr,
      startupsCount: mStartups.length,
      associatesCount: mAssociates,
      avgHealth: avgH,
      mBands,
      mAtRisk,
      mMedianRunway: medianRunway,
      mRunwayU3,
      mOverdueMilestones,
      currentAssApproved,
      mOverdueUpdates,
      mPendingSubs,
      mActiveMatches,
      historyData,
      change3m,
    };
  });

  // Cross portfolio attention
  const crossPortfolioAttention = managers.map((mgr) => {
    const mStartups = startups.filter((s) => s.managerId === mgr.id && !s.archived);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mAttention: any[] = [];
    mStartups.forEach((s) => {
      const rules = getNeedsAttentionRules(s.id, { metrics, assessments, milestones, dataRequests, submissions }, TODAY);
      if (rules.length > 0) {
        mAttention.push({ startup: s, rules });
      }
    });
    return { mgr, attention: mAttention };
  });

  const kpiMonths = lastMonths(TODAY, 6);
  const riskSeries = usableSeries(atRiskSeries(startups, assessments, kpiMonths));
  const runwaySeries = usableSeries(runwayUnder3Series(startups, metrics, kpiMonths));

  return (
    <div className="space-y-6 lg:space-y-8 animate-in fade-in-50 duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="heading-display text-md-on-surface">
            Welcome back, {(currentUser?.label || 'Admin').split(' ')[0]} <span aria-hidden="true">👋</span>
          </h1>
          <p className="text-sm text-md-on-surface-variant mt-1">
            Admin Executive Overview · portfolio governance, manager performance and capital allocation across deeptech ventures.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/sectors">
            <Button variant="outline" className="h-11 gap-2 rounded-full border-[#ECEEF1] bg-white px-5 text-[#344054]">
              <Radar className="h-4 w-4" />
              Sector intel
            </Button>
          </Link>
          <Link href="/portfolio">
            <Button className="h-11 gap-2.5 rounded-full bg-[#1D3557] pl-1.5 pr-5 text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
                <Building2 className="h-4 w-4" />
              </span>
              View portfolio
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Stat Cards (Matching User Reference & shadcn dashboard-01) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Startups"
          value={startups.length}
          icon={Building2}
          trend={startups.length > 0 ? `~ ${startups.length} active` : '~ No active ventures'}
          subtitle="active ventures"
        />
        <StatCard
          title="Active Applications"
          value={pendingSubmissions}
          icon={FileText}
          trend={pendingSubmissions > 0 ? '~ Pending review' : '~ All reviewed'}
          subtitle="pending review"
        />
        <StatCard
          title="Funding Disbursed"
          value={formatINRExact(totalDisbursed)}
          icon={IndianRupee}
          trend={totalSanctioned > 0 ? `~ ${Math.round((totalDisbursed / totalSanctioned) * 100)}% deployed` : '~ Capital deployed'}
          progress={totalSanctioned > 0 ? (totalDisbursed / totalSanctioned) * 100 : undefined}
          subtitle={totalSanctioned > 0 ? `of ${formatINRExact(totalSanctioned)} sanctioned` : 'of sanctioned'}
        />
        <StatCard
          title="Mentors Active"
          value={activeMatches}
          icon={Users}
          trend="~ Active engagements"
          subtitle="engagements"
        />
      </div>

      <OverviewHighlights
        startups={startups}
        assessments={assessments}
        runwayUnder3={runwayUnder3}
        atRiskCritical={atRiskCritical}
        assessedCount={currentMonthAssApproved}
        runwaySeries={runwaySeries}
        riskSeries={riskSeries}
      />

      {/* Portfolio head comparison — reference "Recent Transaction" style */}
      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
          <PanelHeading icon={Users} subtitle="Click a portfolio head to open their drilldown.">Portfolio head comparison</PanelHeading>
          <Link href="/portfolio">
            <Button className="h-10 gap-2.5 rounded-full bg-[#1D3557] pl-1.5 pr-4 text-white">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15">
                <Building2 className="h-3.5 w-3.5" />
              </span>
              Open portfolio
            </Button>
          </Link>
        </div>
        <div className="mt-4 px-2 pb-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Portfolio head</TableHead>
                <TableHead>Startups</TableHead>
                <TableHead>Avg health</TableHead>
                <TableHead>3M change</TableHead>
                <TableHead className="min-w-[140px]">Band mix</TableHead>
                <TableHead className="text-center">At risk</TableHead>
                <TableHead>Median runway</TableHead>
                <TableHead className="text-center">Runway &lt; 3m</TableHead>
                <TableHead className="text-center">Overdue</TableHead>
                <TableHead>Assessed</TableHead>
                <TableHead className="text-right"> </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {managerRows.map((row) => {
                const bTotal = row.mBands.HEALTHY + row.mBands.WATCH + row.mBands.AT_RISK + row.mBands.CRITICAL;
                return (
                  <TableRow key={row.mgr.id} className="cursor-pointer" onClick={() => router.push(`/admin/managers/${row.mgr.id}`)}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF0F7] text-xs font-semibold text-[#1D3557]">
                          {row.mgr.label.replace('Portfolio Head ', 'PH')}
                        </span>
                        <div className="leading-tight">
                          <p className="font-medium text-[#101828]">{row.mgr.label}</p>
                          <p className="mt-0.5 text-xs text-[#98A2B3]">{row.associatesCount} portfolio managers</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">{row.startupsCount}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="w-12 tabular-nums font-medium">{row.avgHealth}/100</span>
                        <span className="h-1.5 w-14 overflow-hidden rounded-full bg-[#EEF1F5]">
                          <span className="block h-full rounded-full bg-[#1D3557]" style={{ width: `${row.avgHealth}%` }} />
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {row.change3m === null ? (
                        <span className="text-[#98A2B3]" title="Not enough assessment history">—</span>
                      ) : (
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                            row.change3m > 0 ? 'bg-[#E3F3F4] text-[#2F6F72]' : row.change3m < 0 ? 'bg-[#FDECEE] text-[#C1121F]' : 'bg-[#F2F4F7] text-[#475467]'
                          }`}
                        >
                          {row.change3m > 0 ? '+' : row.change3m < 0 ? '−' : ''}
                          {Math.abs(row.change3m)} pts
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-[#EEF1F5]">
                        {row.mBands.HEALTHY > 0 && <div style={{ width: `${(row.mBands.HEALTHY / bTotal) * 100}%` }} className="rounded-full bg-[#3E8E91]" />}
                        {row.mBands.WATCH > 0 && <div style={{ width: `${(row.mBands.WATCH / bTotal) * 100}%` }} className="rounded-full bg-[#457B9D]" />}
                        {row.mBands.AT_RISK > 0 && <div style={{ width: `${(row.mBands.AT_RISK / bTotal) * 100}%` }} className="rounded-full bg-[#F08A93]" />}
                        {row.mBands.CRITICAL > 0 && <div style={{ width: `${(row.mBands.CRITICAL / bTotal) * 100}%` }} className="rounded-full bg-[#E63946]" />}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      {row.mAtRisk > 0 ? (
                        <span className="rounded-full bg-[#FDECEE] px-2 py-0.5 text-xs font-semibold text-[#C1121F]">{row.mAtRisk}</span>
                      ) : (
                        <span className="text-[#98A2B3]">0</span>
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums">{row.mMedianRunway >= 99 ? '—' : `${row.mMedianRunway.toFixed(1)} mo`}</TableCell>
                    <TableCell className="text-center">
                      {row.mRunwayU3 > 0 ? (
                        <span className="rounded-full bg-[#FDECEE] px-2 py-0.5 text-xs font-semibold text-[#C1121F]">{row.mRunwayU3}</span>
                      ) : (
                        <span className="text-[#98A2B3]">0</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center tabular-nums">{row.mOverdueMilestones}</TableCell>
                    <TableCell className="tabular-nums">
                      {row.currentAssApproved} / {row.startupsCount}
                    </TableCell>
                    <TableCell className="text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/admin/managers/${row.mgr.id}`);
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E4E7EC] text-[#344054] hover:bg-[#F6F7F9]"
                        aria-label={`Open ${row.mgr.label}`}
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Panel>

      {/* Demo Day pipeline */}
      <Panel className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <PanelHeading icon={Presentation} subtitle="Investor connections, directory and cohort showcases">Demo Day &amp; VC pitch pipeline</PanelHeading>
          <Button onClick={() => router.push('/demo-day')} className="h-10 gap-2.5 rounded-full bg-[#1D3557] pl-4 pr-1.5 text-white">
            Open Demo Day
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15">
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </Button>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Active pitch tracks', value: pitchConnections.filter((p) => p.status !== 'PASSED').length },
            { label: 'Investors in directory', value: investors.length },
            { label: 'Upcoming demo days', value: demoDays.filter((d) => d.status === 'UPCOMING' || d.status === 'LIVE').length },
            { label: 'Term sheet / committed', value: pitchConnections.filter((p) => p.status === 'TERM_SHEET' || p.status === 'COMMITTED').length },
          ].map((t) => (
            <div key={t.label} className="rounded-2xl bg-[#F6F7F9] p-4">
              <p className="text-xs text-[#667085]">{t.label}</p>
              <p className="mt-3 font-heading text-[1.75rem] font-semibold leading-none tracking-[-0.03em] text-[#101828]">{t.value}</p>
            </div>
          ))}
        </div>
      </Panel>

      {/* Attention */}
      <Panel className="p-5">
        <PanelHeading icon={ShieldAlert} subtitle="Startups with open runway, reporting or milestone issues">Ventures requiring attention</PanelHeading>
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {crossPortfolioAttention.map((group) => (
            <div key={group.mgr.id} className="rounded-[18px] border border-[#E4E7EC] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2.5 text-sm font-medium text-[#101828]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EAF0F7] text-[11px] font-semibold text-[#1D3557]">
                    {group.mgr.label.replace('Portfolio Head ', 'PH')}
                  </span>
                  {group.mgr.label}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    group.attention.length ? 'bg-[#FDECEE] text-[#C1121F]' : 'bg-[#E3F3F4] text-[#2F6F72]'
                  }`}
                >
                  {group.attention.length ? `${group.attention.length} open` : 'All clear'}
                </span>
              </div>
              <div className="mt-3 divide-y divide-[#EEF0F3]">
                {group.attention.map((item) => (
                  <Link key={item.startup.id} href={`/startups/${item.startup.id}`} className="group flex items-start gap-3 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F2F4F7] text-xs font-semibold text-[#344054]">
                      {item.startup.name.charAt(0)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-[#101828] group-hover:underline">
                        {item.startup.name.replace(/ Private Limited$/, '')}
                      </span>
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      {item.rules.map((rule: any, i: number) => (
                        <span key={i} className="mt-1 flex items-center gap-1.5 text-xs text-[#667085]">
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#E63946]" />
                          {rule.text}
                        </span>
                      ))}
                    </span>
                    <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-[#98A2B3]" />
                  </Link>
                ))}
                {group.attention.length === 0 && (
                  <p className="py-3 text-sm text-[#667085]">All ventures under this head are in good standing.</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function Panel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`overflow-hidden rounded-[var(--card-radius)] border border-[var(--card-border)] bg-white ${className}`}>{children}</section>
  );
}

function PanelHeading({ icon: Icon, subtitle, children }: { icon: typeof Users; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E4E7EC] text-[#344054]">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <div>
        <h2 className="font-heading text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#101828]">{children}</h2>
        {subtitle && <p className="text-[0.8125rem] text-[#667085]">{subtitle}</p>}
      </div>
    </div>
  );
}
