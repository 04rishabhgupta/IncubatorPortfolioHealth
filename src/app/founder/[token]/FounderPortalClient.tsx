'use client';

import { useState } from 'react';
import { Card, CardAction, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  Startup,
  MonthlyMetrics,
  HealthAssessment,
  Milestone,
  MentorMatch,
  DataRequest,
  FounderActionItem,
  MilestoneStatus,
} from '@/types';
import { getLatestApprovedAssessment, getRunwayMonths } from '@/lib/derived';
import {
  submitFounderDataAction,
  updateFounderMilestoneAction,
  confirmFounderMilestonesAction,
} from '@/app/actions/founder';
import { uploadMilestoneEvidenceAction } from '@/app/actions/storage';
import { cn } from '@/lib/utils';
import { TONES, TonePill, ToneAvatar, ToneIcon, bandTone, statusTone, type AccentTone } from '@/lib/tones';
import { StatCard } from '@/components/ui/stat-card';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Activity,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  Flame,
  Send,
  ShieldCheck,
  Target,
  TrendingUp,
  Users,
  Paperclip,
  ExternalLink,
  FileCheck,
} from 'lucide-react';

interface FounderPortalClientProps {
  startup: Startup;
  metrics: MonthlyMetrics[];
  assessments: HealthAssessment[];
  initialMilestones: Milestone[];
  initialMentorMatches: MentorMatch[];
  initialDataRequests: DataRequest[];
  initialActionItems: FounderActionItem[];
  token: string;
}

export function FounderPortalClient({
  startup,
  metrics,
  assessments,
  initialMilestones,
  initialMentorMatches,
  initialDataRequests,
  initialActionItems,
  token,
}: FounderPortalClientProps) {
  const [dataRequests, setDataRequests] = useState<DataRequest[]>(initialDataRequests);
  const [milestones, setMilestones] = useState<Milestone[]>(initialMilestones);
  const [submittingReqId, setSubmittingReqId] = useState<string | null>(null);

  // Form states
  const [finForms, setFinForms] = useState<Record<string, { cashBalance: string; monthlyRevenue: string }>>({});
  const [tracForms, setTracForms] = useState<
    Record<string, { customerConversations: string; pilots: string; payingCustomers: string }>
  >({});

  const runway = getRunwayMonths(startup.id, metrics);
  const latestAss = getLatestApprovedAssessment(startup.id, assessments);
  const openRequests = dataRequests.filter((r) => r.status === 'OPEN');
  const completedMilestonesCount = milestones.filter((m) => m.status === 'COMPLETED').length;

  const handleFinancialSubmit = async (req: DataRequest) => {
    const form = finForms[req.id] || { cashBalance: '', monthlyRevenue: '' };
    if (!form.cashBalance && !form.monthlyRevenue) {
      toast.error('Please enter at least one metric to submit');
      return;
    }

    setSubmittingReqId(req.id);
    try {
      const res = await submitFounderDataAction({
        token,
        requestId: req.id,
        payload: {
          cashBalance: form.cashBalance ? Number(form.cashBalance) : undefined,
          monthlyRevenue: form.monthlyRevenue ? Number(form.monthlyRevenue) : undefined,
        },
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      // Optimistically update request status to SUBMITTED
      setDataRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: 'SUBMITTED' } : r))
      );
      toast.success('Financial metrics submitted successfully! Your investment manager has been notified.');
      setFinForms((prev) => ({ ...prev, [req.id]: { cashBalance: '', monthlyRevenue: '' } }));
    } catch {
      toast.error('Failed to submit financials');
    } finally {
      setSubmittingReqId(null);
    }
  };

  const handleTractionSubmit = async (req: DataRequest) => {
    const form = tracForms[req.id] || { customerConversations: '', pilots: '', payingCustomers: '' };
    if (!form.customerConversations && !form.pilots && !form.payingCustomers) {
      toast.error('Please enter at least one traction metric');
      return;
    }

    setSubmittingReqId(req.id);
    try {
      const res = await submitFounderDataAction({
        token,
        requestId: req.id,
        payload: {
          customerConversations: form.customerConversations ? Number(form.customerConversations) : undefined,
          pilots: form.pilots ? Number(form.pilots) : undefined,
          payingCustomers: form.payingCustomers ? Number(form.payingCustomers) : undefined,
        },
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      setDataRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: 'SUBMITTED' } : r))
      );
      toast.success('Traction data submitted successfully! Your team has been notified.');
      setTracForms((prev) => ({
        ...prev,
        [req.id]: { customerConversations: '', pilots: '', payingCustomers: '' },
      }));
    } catch {
      toast.error('Failed to submit traction data');
    } finally {
      setSubmittingReqId(null);
    }
  };

  const handleConfirmMilestones = async (req: DataRequest) => {
    setSubmittingReqId(req.id);
    try {
      const res = await confirmFounderMilestonesAction({
        token,
        requestId: req.id,
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      setDataRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: 'SUBMITTED' } : r))
      );
      toast.success('Milestone progress confirmed and submitted to management.');
    } catch {
      toast.error('Failed to confirm milestones');
    } finally {
      setSubmittingReqId(null);
    }
  };

  const handleMilestoneStatusChange = async (milestone: Milestone, newStatus: MilestoneStatus) => {
    const prevMilestones = milestones;
    setMilestones((prev) =>
      prev.map((m) =>
        m.id === milestone.id
          ? {
              ...m,
              status: newStatus,
              lastUpdatedBy: 'FOUNDER',
              lastUpdatedOn: new Date().toISOString().split('T')[0],
              completedOn: newStatus === 'COMPLETED' ? new Date().toISOString().split('T')[0] : m.completedOn,
              percentComplete: newStatus === 'COMPLETED' ? 100 : m.percentComplete,
            }
          : m
      )
    );

    try {
      const res = await updateFounderMilestoneAction({
        token,
        milestoneId: milestone.id,
        status: newStatus,
        percentComplete: newStatus === 'COMPLETED' ? 100 : milestone.percentComplete,
      });

      if (res.error) {
        setMilestones(prevMilestones);
        toast.error(res.error);
        return;
      }

      toast.success(`Milestone "${milestone.title}" updated to ${newStatus.replace('_', ' ')}`);
    } catch {
      setMilestones(prevMilestones);
      toast.error('Failed to update milestone status');
    }
  };

  const handleMilestonePercentChange = async (milestone: Milestone, percent: number) => {
    const clamped = Math.min(100, Math.max(0, percent));
    const nextStatus: MilestoneStatus = clamped === 100 ? 'COMPLETED' : clamped > 0 && milestone.status === 'NOT_STARTED' ? 'IN_PROGRESS' : milestone.status;

    setMilestones((prev) =>
      prev.map((m) =>
        m.id === milestone.id
          ? {
              ...m,
              percentComplete: clamped,
              status: nextStatus,
              lastUpdatedBy: 'FOUNDER',
              lastUpdatedOn: new Date().toISOString().split('T')[0],
            }
          : m
      )
    );

    try {
      const res = await updateFounderMilestoneAction({
        token,
        milestoneId: milestone.id,
        percentComplete: clamped,
        status: nextStatus,
      });

      if (res.error) {
        toast.error(res.error);
      }
    } catch {
      toast.error('Failed to save progress percentage');
    }
  };

  const handleMilestoneDelayReasonBlur = async (milestone: Milestone, reason: string) => {
    if (reason === milestone.delayReason) return;
    try {
      const res = await updateFounderMilestoneAction({
        token,
        milestoneId: milestone.id,
        delayReason: reason,
      });

      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success('Reason for delay saved');
      }
    } catch {
      toast.error('Failed to save delay reason');
    }
  };

  const [uploadingEvidenceId, setUploadingEvidenceId] = useState<string | null>(null);

  const handleEvidenceUpload = async (milestone: Milestone, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingEvidenceId(milestone.id);
    try {
      const formData = new FormData();
      formData.append('token', token);
      formData.append('milestoneId', milestone.id);
      formData.append('file', file);

      const res = await uploadMilestoneEvidenceAction(formData);
      if (res.error) {
        toast.error(res.error);
      } else {
        setMilestones((prev) =>
          prev.map((m) =>
            m.id === milestone.id
              ? {
                  ...m,
                  evidenceLink: res.evidenceLink || undefined,
                  lastUpdatedBy: 'FOUNDER',
                  lastUpdatedOn: new Date().toISOString().split('T')[0],
                }
              : m
          )
        );
        toast.success(`Evidence "${file.name}" uploaded to private cloud storage!`);
      }
    } catch {
      toast.error('Failed to upload evidence file');
    } finally {
      setUploadingEvidenceId(null);
    }
  };

  const healthTone = latestAss ? bandTone(latestAss.band) : 'neutral';

  return (
    <div className="folio-canvas min-h-screen pb-16 text-[#101828] antialiased">
      {/* Top Banner */}
      <div className="sticky top-0 z-30 border-b border-[#EEF0F3] bg-white/85 shadow-[0_8px_24px_-20px_rgb(16_24_40/0.35)] backdrop-blur-xl">
        <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-[image:var(--grad-hero)]" />
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex min-w-0 items-center gap-3.5">
            <ToneAvatar name={startup.name} size="lg" square className="shadow-[var(--shadow-tone)]" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <h1 className="font-heading text-xl font-semibold tracking-[-0.03em] text-[#101828] sm:text-2xl">{startup.name}</h1>
                <TonePill tone="emerald">
                  <ShieldCheck className="h-3 w-3" aria-hidden />
                  Verified Founder Access
                </TonePill>
              </div>
              <p className="mt-0.5 line-clamp-1 text-[13px] text-[#667085]">{startup.oneLiner}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <TonePill tone="neutral" className="py-1">
              Stage: {startup.stage.replace('_', ' ')}
            </TonePill>
            <TonePill tone="ocean" className="py-1">
              TRL {startup.trl}
            </TonePill>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-6xl space-y-7 px-4 pt-8 sm:px-6">
        {/* KPI Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            tone={runway < 3 ? 'rose' : 'amber'}
            icon={Flame}
            title="Operating Runway"
            value={
              <>
                {runway.toFixed(1)}
                <span className="ml-1.5 text-sm font-medium tracking-normal opacity-80">months</span>
              </>
            }
            subtitle="Based on reported cash & burn"
          />
          <StatCard
            tone={healthTone === 'neutral' ? undefined : (healthTone as AccentTone)}
            icon={Activity}
            title="Portfolio Health"
            value={latestAss ? latestAss.band.charAt(0) + latestAss.band.slice(1).toLowerCase().replace('_', ' ') : '—'}
            subtitle="Latest approved assessment"
            emptyHint="Pending Review"
          />
          <StatCard
            tone="emerald"
            icon={Target}
            title="Milestones"
            value={
              milestones.length === 0 ? (
                0
              ) : (
                <>
                  {completedMilestonesCount}
                  <span className="ml-1 text-xl font-medium opacity-75">/ {milestones.length}</span>
                </>
              )
            }
            progress={milestones.length ? (completedMilestonesCount / milestones.length) * 100 : undefined}
            subtitle="Completed targets"
          />
          <StatCard
            tone="violet"
            icon={Users}
            title="Active Mentors"
            value={
              initialMentorMatches.length === 0 ? (
                0
              ) : (
                <>
                  {initialMentorMatches.length}
                  <span className="ml-1.5 text-sm font-medium tracking-normal opacity-80">mentors matched</span>
                </>
              )
            }
            subtitle="FITT Mentor Connect"
            emptyHint="No mentors matched yet"
          />
        </div>

        {/* Action Items */}
        {initialActionItems.length > 0 && (
          <section className="relative overflow-hidden rounded-[var(--card-radius)] border border-[var(--tint-amber-ring)] bg-[linear-gradient(180deg,#FFFBEB_0%,#FFFFFF_70%)] p-5 shadow-[var(--shadow-card)] sm:p-6">
            <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-[image:var(--grad-amber)]" />
            <div className="flex items-center gap-3">
              <ToneIcon tone="amber" icon={Compass} gradient />
              <div className="min-w-0">
                <h2 className="font-heading text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#101828]">Recommended Action Items</h2>
                <p className="text-[0.8125rem] text-[#667085]">Key interventions and priorities shared by your incubator investment team.</p>
              </div>
            </div>
            <div className="mt-5 space-y-3">
              {initialActionItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#FDE68A]/70 bg-white p-4 shadow-[var(--shadow-card)] transition-colors hover:border-[var(--tint-amber-ring)]"
                >
                  <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-[#101828]">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#F59E0B]" aria-hidden />
                      {item.title}
                    </h3>
                    <TonePill tone="neutral" className="self-start tabular-nums sm:self-auto">
                      Shared {item.sharedOn}
                    </TonePill>
                  </div>
                  <div className="grid grid-cols-1 gap-3 text-xs leading-5 text-[#475467] md:grid-cols-3">
                    <div className="rounded-xl bg-[#F9FAFB] p-3 ring-1 ring-inset ring-[#EEF0F3]">
                      <span className="mb-1 block font-semibold text-[#344054]">Root Cause:</span>
                      {item.cause}
                    </div>
                    <div className="rounded-xl bg-[var(--tint-amber-bg)] p-3 ring-1 ring-inset ring-[var(--tint-amber-ring)]">
                      <span className="mb-1 block font-semibold text-[var(--tint-amber-fg)]">Potential Impact:</span>
                      {item.effect}
                    </div>
                    <div className="rounded-xl bg-[var(--tint-emerald-bg)] p-3 ring-1 ring-inset ring-[var(--tint-emerald-ring)]">
                      <span className="mb-1 block font-semibold text-[var(--tint-emerald-fg)]">Recommended Fix:</span>
                      {item.fix}
                    </div>
                  </div>
                  {item.note && (
                    <p className="mt-3 border-l-2 border-[#F59E0B] pl-3 text-xs italic text-[#667085]">&ldquo;{item.note}&rdquo;</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 2-Column Section: Data Requests & Milestones */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          {/* Data Requests */}
          <Card tone="ocean" accent>
            <CardHeader>
              <CardTitle>
                <FileText />
                Data Requests
              </CardTitle>
              <CardDescription>Submit requested monthly reporting and operating metrics to your investment team.</CardDescription>
              {openRequests.length > 0 && (
                <CardAction>
                  <TonePill tone="amber" dot className="tabular-nums">
                    {openRequests.length} Pending
                  </TonePill>
                </CardAction>
              )}
            </CardHeader>

            <CardContent className="space-y-4">
              {openRequests.length === 0 ? (
                <EmptyState
                  framed
                  size="compact"
                  icon={CheckCircle2}
                  tone="emerald"
                  title="You are all caught up!"
                  hint="There are no open data requests pending your response. New requests will appear here."
                />
              ) : (
                openRequests.map((req) => (
                  <div
                    key={req.id}
                    className="space-y-4 rounded-2xl border border-[#EEF0F3] bg-white p-4 transition-colors hover:border-[#E4E7EC] sm:p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-[#101828]">{req.title}</h4>
                        {req.message && <p className="mt-0.5 text-xs leading-5 text-[#667085]">{req.message}</p>}
                        <div className="mt-2 flex items-center gap-2 text-xs">
                          <span className="flex items-center gap-1 text-[#98A2B3]">
                            <Clock className="h-3.5 w-3.5" aria-hidden /> Due date:
                          </span>
                          <span className="font-semibold tabular-nums text-[var(--tint-rose-fg)]">{req.dueDate}</span>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <TonePill tone="neutral" className="text-[11px]">
                          {req.type.replace('_', ' ')}
                        </TonePill>
                        <TonePill tone={statusTone(req.status)} dot className="text-[11px]">
                          {req.status.charAt(0) + req.status.slice(1).toLowerCase()}
                        </TonePill>
                      </div>
                    </div>

                    {/* Monthly Financials Form */}
                    {req.type === 'MONTHLY_FINANCIALS' && (
                      <div className="space-y-3 border-t border-[#F0F2F5] pt-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <Label className={FIELD_LABEL}>Cash Balance (₹)</Label>
                            <Input
                              type="number"
                              placeholder="e.g. 5000000"
                              className={FIELD}
                              value={finForms[req.id]?.cashBalance || ''}
                              onChange={(e) =>
                                setFinForms((prev) => ({
                                  ...prev,
                                  [req.id]: {
                                    cashBalance: e.target.value,
                                    monthlyRevenue: prev[req.id]?.monthlyRevenue || '',
                                  },
                                }))
                              }
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className={FIELD_LABEL}>Monthly Revenue (₹)</Label>
                            <Input
                              type="number"
                              placeholder="e.g. 250000"
                              className={FIELD}
                              value={finForms[req.id]?.monthlyRevenue || ''}
                              onChange={(e) =>
                                setFinForms((prev) => ({
                                  ...prev,
                                  [req.id]: {
                                    cashBalance: prev[req.id]?.cashBalance || '',
                                    monthlyRevenue: e.target.value,
                                  },
                                }))
                              }
                            />
                          </div>
                        </div>
                        <Button
                          variant="ocean"
                          className="mt-1 w-full font-semibold"
                          disabled={submittingReqId === req.id}
                          onClick={() => handleFinancialSubmit(req)}
                        >
                          <Send className="h-4 w-4" />
                          {submittingReqId === req.id ? 'Submitting...' : 'Submit Financials'}
                        </Button>
                      </div>
                    )}

                    {/* Traction Form */}
                    {req.type === 'TRACTION' && (
                      <div className="space-y-3 border-t border-[#F0F2F5] pt-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div className="space-y-1.5">
                            <Label className={FIELD_LABEL}>Conversations</Label>
                            <Input
                              type="number"
                              placeholder="e.g. 25"
                              className={FIELD}
                              value={tracForms[req.id]?.customerConversations || ''}
                              onChange={(e) =>
                                setTracForms((prev) => ({
                                  ...prev,
                                  [req.id]: {
                                    customerConversations: e.target.value,
                                    pilots: prev[req.id]?.pilots || '',
                                    payingCustomers: prev[req.id]?.payingCustomers || '',
                                  },
                                }))
                              }
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className={FIELD_LABEL}>Active Pilots</Label>
                            <Input
                              type="number"
                              placeholder="e.g. 3"
                              className={FIELD}
                              value={tracForms[req.id]?.pilots || ''}
                              onChange={(e) =>
                                setTracForms((prev) => ({
                                  ...prev,
                                  [req.id]: {
                                    customerConversations: prev[req.id]?.customerConversations || '',
                                    pilots: e.target.value,
                                    payingCustomers: prev[req.id]?.payingCustomers || '',
                                  },
                                }))
                              }
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className={FIELD_LABEL}>Customers</Label>
                            <Input
                              type="number"
                              placeholder="e.g. 1"
                              className={FIELD}
                              value={tracForms[req.id]?.payingCustomers || ''}
                              onChange={(e) =>
                                setTracForms((prev) => ({
                                  ...prev,
                                  [req.id]: {
                                    customerConversations: prev[req.id]?.customerConversations || '',
                                    pilots: prev[req.id]?.pilots || '',
                                    payingCustomers: e.target.value,
                                  },
                                }))
                              }
                            />
                          </div>
                        </div>
                        <Button
                          variant="ocean"
                          className="mt-1 w-full font-semibold"
                          disabled={submittingReqId === req.id}
                          onClick={() => handleTractionSubmit(req)}
                        >
                          <TrendingUp className="h-4 w-4" />
                          {submittingReqId === req.id ? 'Submitting...' : 'Submit Traction Data'}
                        </Button>
                      </div>
                    )}

                    {/* Milestone Status Form */}
                    {req.type === 'MILESTONE_STATUS' && (
                      <div className="space-y-3 border-t border-[#F0F2F5] pt-4">
                        <p className="text-xs leading-5 text-[#475467]">
                          Please review and adjust your progress in the Milestones section. When your milestone
                          progress reflects current execution, click below to confirm.
                        </p>
                        <Button
                          variant="emerald"
                          className="w-full font-semibold"
                          disabled={submittingReqId === req.id}
                          onClick={() => handleConfirmMilestones(req)}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {submittingReqId === req.id ? 'Confirming...' : 'Confirm Milestones Updated'}
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Milestones Section */}
          <Card tone="emerald" accent>
            <CardHeader>
              <CardTitle>
                <Target />
                Milestones Progress
              </CardTitle>
              <CardDescription>Update progress percentages and statuses directly on your incubator milestones.</CardDescription>
              <CardAction>
                <TonePill tone={milestones.length && completedMilestonesCount === milestones.length ? 'emerald' : 'neutral'} className="tabular-nums">
                  {completedMilestonesCount} / {milestones.length} Completed
                </TonePill>
              </CardAction>
            </CardHeader>

            <CardContent className="space-y-4">
              {milestones.length === 0 ? (
                <EmptyState framed size="compact" icon={Target} tone="neutral" title="No active milestones configured for this startup." />
              ) : (
                milestones.map((m) => {
                  const mTone = statusTone(m.status);
                  return (
                    <div
                      key={m.id}
                      className="space-y-4 rounded-2xl border border-[#EEF0F3] bg-white p-4 transition-colors hover:border-[#E4E7EC]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold leading-snug text-[#101828]">{m.title}</h4>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs tabular-nums text-[#667085]">
                            <span>Target: {m.targetDate}</span>
                            {m.revisedDate && <span className="font-semibold text-[var(--tint-amber-fg)]">Revised: {m.revisedDate}</span>}
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          <TonePill tone={mTone} dot className="text-[11px]">
                            {MILESTONE_STATUS_LABEL[m.status] ?? m.status}
                          </TonePill>
                          <TonePill tone="neutral" className="text-[11px]">
                            {m.category}
                          </TonePill>
                        </div>
                      </div>

                      {/* Progress slider / % indicator */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs tabular-nums text-[#667085]">
                          <span>Progress</span>
                          <span className={cn('font-semibold', mTone === 'neutral' ? 'text-[#344054]' : TONES[mTone].text)}>{m.percentComplete}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF1F5]">
                          <div
                            className={cn('h-full rounded-full transition-all duration-300', mTone === 'neutral' ? 'bg-[#98A2B3]' : TONES[mTone].grad)}
                            style={{ width: `${m.percentComplete}%` }}
                          />
                        </div>
                      </div>

                      {/* Status & % Controls */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className={cn(FIELD_LABEL, 'mb-1.5 block')}>Status</Label>
                          <Select
                            value={m.status}
                            onValueChange={(val) => handleMilestoneStatusChange(m, val as MilestoneStatus)}
                          >
                            <SelectTrigger className="w-full rounded-xl border-[#D0D5DD] text-sm data-[size=default]:h-10">
                              <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="NOT_STARTED">Not Started</SelectItem>
                              <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                              <SelectItem value="DELAYED">Delayed</SelectItem>
                              <SelectItem value="AT_RISK">At Risk</SelectItem>
                              <SelectItem value="COMPLETED">Completed</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label className={cn(FIELD_LABEL, 'mb-1.5 block')}>Completion %</Label>
                          <div className="flex items-center gap-1.5">
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              className={FIELD}
                              value={m.percentComplete}
                              onChange={(e) => handleMilestonePercentChange(m, Number(e.target.value))}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Delay reason if delayed or at risk */}
                      {['DELAYED', 'AT_RISK'].includes(m.status) && (
                        <div className="space-y-1.5 rounded-xl bg-[var(--tint-amber-bg)] p-3 ring-1 ring-inset ring-[var(--tint-amber-ring)]">
                          <Label className="text-xs font-semibold text-[var(--tint-amber-fg)]">Reason for Delay / Roadblocks</Label>
                          <Input
                            placeholder="Explain challenges or delays for your incubator mentor..."
                            className={cn(FIELD, 'border-[var(--tint-amber-ring)] focus-visible:border-[#D97706]')}
                            defaultValue={m.delayReason || ''}
                            onBlur={(e) => handleMilestoneDelayReasonBlur(m, e.target.value)}
                          />
                        </div>
                      )}

                      {/* Evidence Attachment Section */}
                      <div className="flex flex-col justify-between gap-2 border-t border-[#F0F2F5] pt-3 text-xs sm:flex-row sm:items-center">
                        <div className="flex items-center gap-2">
                          <Paperclip className="h-3.5 w-3.5 shrink-0 text-[#98A2B3]" aria-hidden />
                          {m.evidenceLink ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <TonePill tone="emerald" className="text-[11px]">
                                <FileCheck className="h-3 w-3" aria-hidden />
                                Evidence Attached
                              </TonePill>
                              <a
                                href={m.evidenceLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-0.5 rounded text-[11px] font-semibold text-[var(--tint-ocean-fg)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint-ocean-ring)]"
                              >
                                View file <ExternalLink className="h-2.5 w-2.5" aria-hidden />
                              </a>
                            </div>
                          ) : (
                            <span className="text-[11px] italic text-[#98A2B3]">No evidence file attached yet</span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <label className="cursor-pointer">
                            <input
                              type="file"
                              className="peer sr-only"
                              disabled={uploadingEvidenceId === m.id}
                              accept=".pdf,.png,.jpg,.jpeg,.xlsx,.doc,.docx"
                              onChange={(e) => handleEvidenceUpload(m, e)}
                            />
                            <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E4E7EC] bg-white px-3 text-[11px] font-semibold text-[#344054] transition-colors hover:border-[#D0D5DD] hover:bg-[#F9FAFB] hover:text-[#101828] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--tint-ocean-ring)]">
                              <Paperclip className="h-3 w-3" aria-hidden />
                              {uploadingEvidenceId === m.id ? 'Uploading...' : m.evidenceLink ? 'Replace File' : 'Upload Evidence'}
                            </span>
                          </label>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

const FIELD_LABEL = 'text-[13px] font-medium text-[#344054]';
const FIELD = 'h-10 rounded-xl border-[#D0D5DD] text-sm tabular-nums';

const MILESTONE_STATUS_LABEL: Record<string, string> = {
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  DELAYED: 'Delayed',
  AT_RISK: 'At Risk',
  COMPLETED: 'Completed',
};
