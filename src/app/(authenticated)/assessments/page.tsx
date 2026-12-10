'use client';

import { useState } from 'react';
import { useStore } from '@/store';
import { scopeStartups } from '@/lib/rbac';
import { cn } from '@/lib/utils';
import { BandPill, TONES, TonePill, ToneAvatar, scoreTone, type Tone } from '@/lib/tones';
import { HealthAssessment } from '@/types';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import Link from 'next/link';
import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileEdit,
  ExternalLink,
  ArrowUpRight,
} from 'lucide-react';
import { toast } from 'sonner';

/** Approval workflow → tone. statusTone() alone reads AWAITING_APPROVAL / RETURNED as neutral. */
const ASSESSMENT_TONE: Record<HealthAssessment['status'], Tone> = {
  APPROVED: 'emerald',
  AWAITING_APPROVAL: 'amber',
  DRAFT: 'ocean',
  RETURNED: 'rose',
};

/** Count bubble inside a tab trigger; flips to white-on-gradient when its tab is active. */
function TabCount({ n }: { n: number }) {
  return (
    <span className="min-w-5 rounded-full bg-[#F2F4F7] px-1.5 py-px text-center text-[11px] font-semibold tabular-nums text-[#475467] group-data-active/tab:bg-white/20 group-data-active/tab:text-white">
      {n}
    </span>
  );
}

export default function AssessmentsPage() {
  const { currentUser, startups, assessments, updateAssessment, users } = useStore();
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'APPROVED' | 'AWAITING_APPROVAL' | 'DRAFT'>('ALL');

  if (!currentUser) return null;

  const accessibleStartups = scopeStartups(currentUser, startups);
  const startupIds = new Set(accessibleStartups.map((s) => s.id));

  const scopedAssessments = assessments
    .filter((a) => startupIds.has(a.startupId))
    .sort((a, b) => b.month.localeCompare(a.month));

  const approved = scopedAssessments.filter((a) => a.status === 'APPROVED');
  const awaiting = scopedAssessments.filter((a) => a.status === 'AWAITING_APPROVAL');
  const drafts = scopedAssessments.filter((a) => a.status === 'DRAFT');

  const avgScore =
    approved.length > 0
      ? Math.round(approved.reduce((acc, cur) => acc + cur.total, 0) / approved.length)
      : 0;

  const filteredAssessments = scopedAssessments.filter((a) => {
    if (activeFilter === 'ALL') return true;
    return a.status === activeFilter;
  });

  const handleQuickApprove = async (assessmentId: string) => {
    const ass = assessments.find((a) => a.id === assessmentId);
    if (!ass) return;
    const res = await updateAssessment({
      ...ass,
      status: 'APPROVED',
      approvedBy: currentUser.id,
    });
    if (res?.error) {
      toast.error(`Approval failed: ${res.error}`);
      return;
    }
    toast.success('Health assessment approved successfully');
  };

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      <PageHeader
        title="Health Assessments"
        subtitle="Quarterly and monthly venture health scorecards, risk band trajectory, and approval governance."
      />

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          tone="violet"
          title="Total Assessments"
          value={scopedAssessments.length}
          icon={Activity}
          trend="All evaluations"
          trendTone="violet"
          subtitle="across ventures"
          emptyHint="No scorecards prepared yet"
        />
        <StatCard
          tone="emerald"
          title="Approved Scorecards"
          value={approved.length}
          icon={CheckCircle2}
          trend={`Avg Score: ${avgScore}/100`}
          trendTone={scoreTone(avgScore)}
          subtitle="finalized"
          emptyHint="No approved scorecards yet"
        />
        <StatCard
          tone="amber"
          title="Awaiting Approval"
          value={awaiting.length}
          icon={Clock}
          trend="Pending action"
          trendTone="amber"
          subtitle="submitted by portfolio managers"
          emptyHint="Nothing waiting for sign-off"
        />
        <StatCard
          tone="ocean"
          title="Draft In-Progress"
          value={drafts.length}
          icon={FileEdit}
          trend="Open drafts"
          trendTone="ocean"
          subtitle="in preparation"
          emptyHint="No drafts in preparation"
        />
      </div>

      {/* Filter Tabs */}
      <Tabs
        value={activeFilter}
        onValueChange={(v) => setActiveFilter(v as 'ALL' | 'APPROVED' | 'AWAITING_APPROVAL' | 'DRAFT')}
        className="w-full"
      >
        <TabsList>
          <TabsTrigger value="ALL" className="group/tab">
            All Cycles <TabCount n={scopedAssessments.length} />
          </TabsTrigger>
          <TabsTrigger value="AWAITING_APPROVAL" className="group/tab">
            Awaiting Approval <TabCount n={awaiting.length} />
          </TabsTrigger>
          <TabsTrigger value="APPROVED" className="group/tab">
            Approved <TabCount n={approved.length} />
          </TabsTrigger>
          <TabsTrigger value="DRAFT" className="group/tab">
            Drafts <TabCount n={drafts.length} />
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Table Card */}
      <Card tone="violet">
        <CardHeader>
          <CardTitle>
            <ClipboardCheck />
            Assessment Scorecard Registry
          </CardTitle>
          <CardDescription className="sm:pl-12">
            Continuous quarterly evaluation of technology milestones, operations, and governance.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Startup</TableHead>
                <TableHead>Assessment Cycle</TableHead>
                <TableHead>Approval Status</TableHead>
                <TableHead>Health Score &amp; Band</TableHead>
                <TableHead>Prepared By</TableHead>
                <TableHead>Approved By</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAssessments.map((a) => {
                const s = accessibleStartups.find((st) => st.id === a.startupId);
                if (!s) return null;

                const preparer = users.find((u) => u.id === a.preparedBy);
                const approver = users.find((u) => u.id === a.approvedBy);
                const scoreT = TONES[scoreTone(a.total)];

                return (
                  <TableRow key={a.id}>
                    <TableCell className="min-w-[190px] whitespace-normal">
                      <Link href={`/startups/${s.id}`} className="group/link flex items-center gap-3">
                        <ToneAvatar name={s.name} size="sm" square />
                        <span className="font-medium text-[#101828] group-hover/link:text-[var(--tint-ocean-fg)] group-hover/link:underline">
                          {s.name}
                        </span>
                        <ExternalLink className="h-3 w-3 text-[#98A2B3]" />
                      </Link>
                    </TableCell>
                    <TableCell className="tabular-nums text-[#475467]">{a.month}</TableCell>
                    <TableCell>
                      <TonePill tone={ASSESSMENT_TONE[a.status] ?? 'neutral'} dot className="capitalize">
                        {a.status.replace(/_/g, ' ').toLowerCase()}
                      </TonePill>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <span className={cn('w-7 text-sm font-semibold tabular-nums', scoreT.text)}>{a.total}</span>
                        <span className="hidden h-1.5 w-10 overflow-hidden 2xl:block rounded-full bg-[#EEF1F5]" aria-hidden>
                          <span
                            className={cn('block h-full rounded-full', scoreT.solid)}
                            style={{ width: `${Math.max(0, Math.min(100, a.total))}%` }}
                          />
                        </span>
                        <BandPill band={a.band} />
                        {a.delta3m !== null && (
                          <TonePill tone={a.delta3m >= 0 ? 'emerald' : 'rose'} className="tabular-nums">
                            {a.delta3m > 0 ? '▲' : '▼'} {Math.abs(a.delta3m)}
                          </TonePill>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-normal text-[13px] text-[#475467]">{preparer?.label || 'Staff'}</TableCell>
                    <TableCell className="whitespace-normal text-[13px] text-[#475467]">{approver?.label || '—'}</TableCell>
                    <TableCell className="text-right">
                      {a.status === 'AWAITING_APPROVAL' && currentUser.role === 'INVESTMENT_MANAGER' ? (
                        <Button size="xs" variant="emerald" onClick={() => handleQuickApprove(a.id)}>
                          <CheckCircle2 />
                          Approve
                        </Button>
                      ) : (
                        <Link href={`/startups/${s.id}`}>
                          <Button variant="outline" size="xs">
                            Inspect
                            <ArrowUpRight />
                          </Button>
                        </Link>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              {filteredAssessments.length === 0 && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={7} className="whitespace-normal p-0">
                    <EmptyState
                      size="compact"
                      tone="violet"
                      icon={ClipboardCheck}
                      title="No assessments matching selected filter"
                      hint="Pick another cycle filter above, or open a startup to prepare its scorecard."
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
