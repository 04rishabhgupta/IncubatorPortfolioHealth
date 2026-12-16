'use client';

import { useStore } from '@/store';
import { TODAY } from '@/lib/clock';
import { getLatestApprovedAssessment, getRunwayMonths, getNeedsAttentionRules } from '@/lib/derived';
import { cn, formatINRExact } from '@/lib/utils';
import { TONES, TonePill, ToneIcon, scoreTone, type AccentTone } from '@/lib/tones';
import { PageHeader, heroButton } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';

import {
  StatCard,
} from '@/components/ui/stat-card';
import { OverviewHighlights } from '@/components/portfolio/OverviewHighlights';
import { PinnedStrip } from '@/components/dashboard/PinnedStrip';
import { CustomizeOverview, OVERVIEW_SECTIONS, useOverviewVisibility } from '@/components/dashboard/CustomizeOverview';
import { EmptyState } from '@/components/ui/empty-state';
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
  TrendingUp,
  Landmark,
  CalendarDays,
  BadgeCheck,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react';

export default function AdminOverview() {
  const router = useRouter();
  const currentUser = useStore((st) => st.currentUser);
  const { startups, metrics, assessments, submissions, mentorMatches, milestones, dataRequests, users, investors, demoDays, pitchConnections } = useStore();

  const show = useOverviewVisibility();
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

  const firstName = (currentUser?.label || 'Admin').split(' ')[0];
  const kpiVisible = (['kpi.startups', 'kpi.applications', 'kpi.funding', 'kpi.mentors'] as const).filter((id) => show(id)).length;
  const hiddenCount = OVERVIEW_SECTIONS.filter((sec) => !show(sec.id)).length;
  const sanctionedPct = totalSanctioned > 0 ? Math.round((totalDisbursed / totalSanctioned) * 100) : null;
  const headTones: AccentTone[] = ['ocean', 'violet', 'emerald', 'amber', 'rose'];
  const pipeline = [
    {
      label: 'Active pitch tracks',
      value: pitchConnections.filter((p) => p.status !== 'PASSED').length,
      icon: TrendingUp,
      tone: 'ocean' as AccentTone,
      hint: 'No startups pitching yet',
      action: { label: 'Connect a startup', href: '/demo-day' },
    },
    {
      label: 'Investors in directory',
      value: investors.length,
      icon: Landmark,
      tone: 'violet' as AccentTone,
      hint: 'Directory is empty',
      action: { label: 'Add an investor', href: '/demo-day' },
    },
    {
      label: 'Upcoming demo days',
      value: demoDays.filter((d) => d.status === 'UPCOMING' || d.status === 'LIVE').length,
      icon: CalendarDays,
      tone: 'amber' as AccentTone,
      hint: 'Nothing scheduled',
      action: { label: 'Schedule one', href: '/demo-day' },
    },
    {
      label: 'Term sheet / committed',
      value: pitchConnections.filter((p) => p.status === 'TERM_SHEET' || p.status === 'COMMITTED').length,
      icon: BadgeCheck,
      tone: 'emerald' as AccentTone,
      hint: 'No commitments yet',
    },
  ];

  return (
    <div className="space-y-6 lg:space-y-7 animate-in fade-in-50 duration-200">
      <PageHeader
        hero
        eyebrow={
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white/85 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" aria-hidden />
            Admin executive overview ·{' '}
            {new Date(TODAY).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
        }
        title={
          <>
            Welcome back, {firstName} <span aria-hidden="true">👋</span>
          </>
        }
        subtitle="Portfolio governance, portfolio head performance and capital allocation across deeptech ventures."
        actions={
          <>
            <CustomizeOverview className={heroButton.secondary} />
            <Link href="/sectors" className={heroButton.secondary}>
              <Radar className="h-4 w-4" aria-hidden />
              Sector intel
            </Link>
            <Link href="/portfolio" className={heroButton.primary}>
              <Building2 className="h-4 w-4" aria-hidden />
              View portfolio
            </Link>
          </>
        }
      />

      {show('pinned') && <PinnedStrip />}

      {/* KPIs (each can be hidden from Customize) */}
      {kpiVisible > 0 && (
        <div className={cn('grid grid-cols-1 gap-4 sm:grid-cols-2', kpiVisible >= 4 ? 'xl:grid-cols-4' : kpiVisible === 3 ? 'xl:grid-cols-3' : '')}>
          {show('kpi.startups') && (
            <StatCard
              tone="ocean"
              title="Total startups"
              value={startups.length}
              icon={Building2}
              trend={startups.length > 0 ? `${startups.length} active` : undefined}
              subtitle="ventures in portfolio"
              emptyHint="No ventures yet"
              emptyAction={{ label: 'Add a startup', href: '/portfolio' }}
            />
          )}
          {show('kpi.applications') && (
            <StatCard
              tone="violet"
              title="Active applications"
              value={pendingSubmissions}
              icon={FileText}
              trend="Pending review"
              subtitle="founder submissions"
              emptyHint="Nothing waiting for review"
            />
          )}
          {show('kpi.funding') && (
            <StatCard
              tone="emerald"
              title="Funding disbursed"
              value={formatINRExact(totalDisbursed)}
              icon={IndianRupee}
              trend={sanctionedPct !== null ? `${sanctionedPct}% deployed` : undefined}
              progress={sanctionedPct ?? undefined}
              subtitle={totalSanctioned > 0 ? `of ${formatINRExact(totalSanctioned)}` : 'of sanctioned'}
              emptyHint="No grants disbursed yet"
            />
          )}
          {show('kpi.mentors') && (
            <StatCard
              tone="amber"
              title="Mentors active"
              value={activeMatches}
              icon={Users}
              trend="Live engagements"
              subtitle="mentor matches"
              emptyHint="No active mentorships"
              emptyAction={{ label: 'Open Mentor Connect', href: '/mentor-connect' }}
            />
          )}
        </div>
      )}

      {show('highlights') && (
        <OverviewHighlights
          startups={startups}
          assessments={assessments}
          runwayUnder3={runwayUnder3}
          atRiskCritical={atRiskCritical}
          assessedCount={currentMonthAssApproved}
          runwaySeries={runwaySeries}
          riskSeries={riskSeries}
        />
      )}

      {/* Portfolio head comparison */}
      {show('heads') && (
        <Panel>
          <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
            <PanelHeading icon={Users} tone="ocean" subtitle="Click a portfolio head to open their drilldown.">
              Portfolio head comparison
            </PanelHeading>
            <Link href="/portfolio">
              <Button className="h-10 gap-2 px-4">
                <Building2 className="h-4 w-4" />
                Open portfolio
              </Button>
            </Link>
          </div>
          <div className="mt-4 px-3 pb-3">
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
                {managerRows.map((row, idx) => {
                  const bTotal = row.mBands.HEALTHY + row.mBands.WATCH + row.mBands.AT_RISK + row.mBands.CRITICAL;
                  // Health only means something once at least one startup has an approved scorecard.
                  const hasData = bTotal > 0;
                  const healthTone = TONES[hasData ? scoreTone(row.avgHealth) : 'neutral'];
                  return (
                    <TableRow key={row.mgr.id} className="cursor-pointer" onClick={() => router.push(`/admin/managers/${row.mgr.id}`)}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span
                            className={cn(
                              'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white',
                              TONES[headTones[idx % headTones.length]].grad,
                            )}
                          >
                            {row.mgr.label.replace('Portfolio Head ', 'PH')}
                          </span>
                          <div className="leading-tight">
                            <p className="font-medium text-ink-900">{row.mgr.label}</p>
                            <p className="mt-0.5 text-xs text-ink-400">{row.associatesCount} portfolio managers</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="tabular-nums font-medium">{row.startupsCount}</TableCell>
                      <TableCell>
                        {hasData ? (
                          <div className="flex items-center gap-2">
                            <span className="w-12 tabular-nums font-semibold">{row.avgHealth}/100</span>
                            <span className="h-1.5 w-16 overflow-hidden rounded-full bg-ink-50">
                              <span className={cn('block h-full rounded-full', healthTone.solid)} style={{ width: `${row.avgHealth}%` }} />
                            </span>
                          </div>
                        ) : (
                          <span className="text-ink-400">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {row.change3m === null ? (
                          <span className="text-ink-400" title="Not enough assessment history">—</span>
                        ) : (
                          <TonePill tone={row.change3m > 0 ? 'emerald' : row.change3m < 0 ? 'rose' : 'neutral'} className="tabular-nums">
                            {row.change3m > 0 ? '+' : row.change3m < 0 ? '−' : ''}
                            {Math.abs(row.change3m)} pts
                          </TonePill>
                        )}
                      </TableCell>
                      <TableCell>
                        {bTotal > 0 ? (
                          <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-ink-50">
                            {row.mBands.HEALTHY > 0 && <div style={{ width: `${(row.mBands.HEALTHY / bTotal) * 100}%` }} className="rounded-full bg-[#10B981]" />}
                            {row.mBands.WATCH > 0 && <div style={{ width: `${(row.mBands.WATCH / bTotal) * 100}%` }} className="rounded-full bg-[#F59E0B]" />}
                            {row.mBands.AT_RISK > 0 && <div style={{ width: `${(row.mBands.AT_RISK / bTotal) * 100}%` }} className="rounded-full bg-[#FB7185]" />}
                            {row.mBands.CRITICAL > 0 && <div style={{ width: `${(row.mBands.CRITICAL / bTotal) * 100}%` }} className="rounded-full bg-[#E11D48]" />}
                          </div>
                        ) : (
                          <span className="text-xs text-ink-400">No assessments</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {row.mAtRisk > 0 ? <TonePill tone="rose">{row.mAtRisk}</TonePill> : <span className="text-ink-400">0</span>}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {row.startupsCount === 0 || row.mMedianRunway >= 99 ? <span className="text-ink-400">—</span> : `${row.mMedianRunway.toFixed(1)} mo`}
                      </TableCell>
                      <TableCell className="text-center">
                        {row.mRunwayU3 > 0 ? <TonePill tone="amber">{row.mRunwayU3}</TonePill> : <span className="text-ink-400">0</span>}
                      </TableCell>
                      <TableCell className="text-center tabular-nums">
                        {row.mOverdueMilestones > 0 ? <TonePill tone="amber">{row.mOverdueMilestones}</TonePill> : <span className="text-ink-400">0</span>}
                      </TableCell>
                      <TableCell className="tabular-nums text-ink-600">
                        {row.currentAssApproved} / {row.startupsCount}
                      </TableCell>
                      <TableCell className="text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/admin/managers/${row.mgr.id}`);
                          }}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ink-200 bg-surface text-ink-700 transition-colors hover:border-transparent hover:bg-[image:var(--grad-ocean)] hover:text-white"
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
      )}

      {/* Demo Day pipeline */}
      {show('pipeline') && (
        <Panel className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <PanelHeading icon={Presentation} tone="amber" subtitle="Investor connections, directory and cohort showcases">
              Demo Day &amp; VC pitch pipeline
            </PanelHeading>
            <Button variant="outline" onClick={() => router.push('/demo-day')} className="h-10 gap-2 px-4">
              Open Demo Day
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {pipeline.map((t) => (
              <StatCard
                key={t.label}
                tone={t.tone}
                title={t.label}
                value={t.value}
                icon={t.icon}
                emptyHint={t.hint}
                emptyAction={t.action}
                className="shadow-none"
              />
            ))}
          </div>
        </Panel>
      )}

      {/* Attention */}
      {show('attention') && (
        <Panel className="p-5">
          <PanelHeading icon={ShieldAlert} tone="rose" subtitle="Startups with open runway, reporting or milestone issues">
            Ventures requiring attention
          </PanelHeading>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {crossPortfolioAttention.map((group, idx) => {
              const open = group.attention.length > 0;
              return (
                <div
                  key={group.mgr.id}
                  className={cn(
                    'relative overflow-hidden rounded-[18px] border p-4',
                    open ? 'border-[var(--tint-rose-ring)] bg-[linear-gradient(180deg,var(--tint-rose-bg)_0%,var(--color-surface)_55%)]' : 'border-ink-50 bg-surface',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2.5 text-sm font-semibold text-ink-900">
                      <span
                        className={cn(
                          'flex h-8 w-8 items-center justify-center rounded-[10px] text-[11px] font-bold text-white',
                          TONES[headTones[idx % headTones.length]].grad,
                        )}
                      >
                        {group.mgr.label.replace('Portfolio Head ', 'PH')}
                      </span>
                      {group.mgr.label}
                    </span>
                    <TonePill tone={open ? 'rose' : 'emerald'} dot>
                      {open ? `${group.attention.length} open` : 'All clear'}
                    </TonePill>
                  </div>
                  <div className="mt-3 divide-y divide-ink-50">
                    {group.attention.map((item) => (
                      <Link key={item.startup.id} href={`/startups/${item.startup.id}`} className="group flex items-start gap-3 py-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--tint-rose-bg)] text-xs font-bold text-[var(--tint-rose-fg)]">
                          {item.startup.name.charAt(0)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink-900 group-hover:underline">
                            {item.startup.name.replace(/ Private Limited$/, '')}
                          </span>
                          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                          {item.rules.map((rule: any, i: number) => (
                            <span key={i} className="mt-1 flex items-center gap-1.5 text-xs text-ink-500">
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#F43F5E]" />
                              {rule.text}
                            </span>
                          ))}
                        </span>
                        <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-ink-400 transition-colors group-hover:text-[var(--tint-rose-fg)]" />
                      </Link>
                    ))}
                    {!open && (
                      <p className="flex items-center gap-2 py-3 text-sm text-ink-500">
                        <CheckCircle2 className="h-4 w-4 text-[var(--tint-emerald-fg)]" aria-hidden />
                        All ventures under this head are in good standing.
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      )}

      {hiddenCount === OVERVIEW_SECTIONS.length && (
        <EmptyState framed icon={SlidersHorizontal} title="Everything is hidden" hint="Use Customize in the header to bring sections back." />
      )}
    </div>
  );
}

function Panel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        'overflow-hidden rounded-[var(--card-radius)] border border-[var(--card-border)] bg-surface shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-18px_rgb(16_24_40/0.18)]',
        className,
      )}
    >
      {children}
    </section>
  );
}

function PanelHeading({
  icon,
  tone,
  subtitle,
  children,
}: {
  icon: typeof Users;
  tone: AccentTone;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3">
      <ToneIcon tone={tone} icon={icon} gradient />
      <div>
        <h2 className="font-heading text-[1.0625rem] font-semibold tracking-[-0.02em] text-ink-900">{children}</h2>
        {subtitle && <p className="text-[0.8125rem] text-ink-500">{subtitle}</p>}
      </div>
    </div>
  );
}
