'use client';

import { useState } from 'react';
import { useStore } from '@/store';
import { scopeStartups } from '@/lib/rbac';
import { cn } from '@/lib/utils';
import { TonePill, ToneAvatar, type Tone } from '@/lib/tones';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Link from 'next/link';
import { toast } from 'sonner';
import { DataRequest, RequestType } from '@/types';
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Plus,
  ExternalLink,
  FileCheck,
  Send,
  X,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { ModalHeader, modalStyles } from '@/components/ui/modal-chrome';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

/** Data request status → tone (statusTone() would leave RETURNED neutral and SUBMITTED amber). */
const REQUEST_STATUS_TONE: Record<DataRequest['status'], Tone> = {
  OPEN: 'amber',
  SUBMITTED: 'ocean',
  ACCEPTED: 'emerald',
  RETURNED: 'rose',
};

/** Count bubble inside a tab trigger; flips to white-on-gradient when its tab is active. */
function TabCount({ n }: { n: number }) {
  return (
    <span className="min-w-5 rounded-full bg-ink-50 px-1.5 py-px text-center text-[11px] font-semibold tabular-nums text-ink-600 group-data-active/tab:bg-white/20 group-data-active/tab:text-white">
      {n}
    </span>
  );
}

/** Startup name cell: gradient initials + link to the startup page. */
function StartupLink({ id, name }: { id: string; name: string }) {
  return (
    <Link href={`/startups/${id}`} className="group/link flex items-center gap-3">
      <ToneAvatar name={name} size="sm" square />
      <span className="font-medium text-ink-900 group-hover/link:text-[var(--tint-ocean-fg)] group-hover/link:underline">
        {name}
      </span>
      <ExternalLink className="h-3 w-3 text-ink-400" />
    </Link>
  );
}

/** Request category chip, e.g. MONTHLY_FINANCIALS → "Monthly Financials". */
function CategoryTag({ type }: { type: string }) {
  return (
    <span className="inline-flex rounded-full bg-ink-50 px-2.5 py-0.5 text-xs font-medium capitalize text-ink-700">
      {type.replace(/_/g, ' ').toLowerCase()}
    </span>
  );
}

export default function SubmissionsPage() {
  const { currentUser, users, startups, submissions, dataRequests, updateSubmission, addDataRequest } = useStore();
  const reviewerName = (id?: string) => {
    if (!id) return 'Associate review';
    const u = users.find((x) => x.id === id);
    return u ? u.label || u.email : 'Unknown reviewer';
  };
  const [activeTab, setActiveTab] = useState<'pending' | 'accepted' | 'requests'>('pending');
  const [requestModalOpen, setRequestModalOpen] = useState(false);

  // New Request Form State
  const [targetStartupId, setTargetStartupId] = useState('');
  const [reqTitle, setReqTitle] = useState('');
  const [reqType, setReqType] = useState<RequestType>('MONTHLY_FINANCIALS');
  const [dueDate, setDueDate] = useState('');

  if (!currentUser) return null;

  const accessibleStartups = scopeStartups(currentUser, startups);
  const startupIds = new Set(accessibleStartups.map((s) => s.id));

  const scopedSubmissions = submissions
    .filter((s) => startupIds.has(s.startupId))
    .sort((a, b) => new Date(b.submittedOn).getTime() - new Date(a.submittedOn).getTime());

  const scopedRequests = dataRequests
    .filter((r) => startupIds.has(r.startupId))
    .sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime());

  const pending = scopedSubmissions.filter((s) => s.status === 'PENDING_REVIEW');
  const accepted = scopedSubmissions.filter((s) => s.status === 'ACCEPTED');
  const openRequests = scopedRequests.filter((r) => r.status === 'OPEN');
  const overdueRequests = openRequests.filter((r) => new Date().getTime() > new Date(r.dueDate).getTime());

  /** Put a reviewed submission back to how it was before the review (Undo in the toast). */
  const undoReview = async (before: (typeof submissions)[number]) => {
    // null (not undefined) so the server clears reviewed_on when the submission had none.
    const res = await updateSubmission({ ...before, reviewedOn: (before.reviewedOn ?? null) as string | undefined });
    if (res?.error) {
      toast.error('Could not undo', { description: res.error });
      return;
    }
    toast.info('Review undone', { description: 'The submission is back in Pending Review.' });
  };

  const review = async (subId: string, status: 'ACCEPTED' | 'RETURNED') => {
    const sub = submissions.find((s) => s.id === subId);
    if (!sub) return;
    const res = await updateSubmission({
      ...sub,
      status,
      reviewedBy: currentUser.id,
      reviewedOn: new Date().toISOString().split('T')[0],
    });
    if (res?.error) {
      toast.error(res.error);
      return;
    }
    const action = { label: 'Undo', onClick: () => void undoReview(sub) };
    if (status === 'ACCEPTED') {
      toast.success('Submission accepted and logged', { action });
    } else {
      toast.warning('Submission returned for founder revision', { action });
    }
  };

  const handleApprove = (subId: string) => review(subId, 'ACCEPTED');
  const handleReject = (subId: string) => review(subId, 'RETURNED');

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const stId = targetStartupId || accessibleStartups[0]?.id;
    if (!stId) {
      toast.error('Please select a startup');
      return;
    }
    if (!reqTitle.trim()) {
      toast.error('Please provide a request title');
      return;
    }
    if (!dueDate) {
      toast.error('Please select a due date');
      return;
    }

    const res = await addDataRequest({
      id: crypto.randomUUID(),
      startupId: stId,
      createdBy: currentUser.id,
      createdOn: new Date().toISOString().split('T')[0],
      title: reqTitle.trim(),
      type: reqType,
      dueDate,
      status: 'OPEN',
    });

    if (res?.error) {
      toast.error(res.error);
      return;
    }

    toast.success('Data request created successfully');
    setRequestModalOpen(false);
    setReqTitle('');
    setDueDate('');
  };

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      <PageHeader
        title="Founder Submissions"
        subtitle="Review monthly MIS uploads, financial accounts, and track pending compliance data requests."
        actions={
          <Button variant="amber" onClick={() => setRequestModalOpen(true)}>
            <Plus />
            <span>New Data Request</span>
          </Button>
        }
      />

      {/* Metric Cards Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          tone="amber"
          title="Pending Reviews"
          value={pending.length}
          icon={Clock}
          trend="Needs action"
          trendTone="amber"
          subtitle="awaiting verification"
          emptyHint="Nothing waiting for review"
        />
        <StatCard
          tone="emerald"
          title="Accepted Submissions"
          value={accepted.length}
          icon={FileCheck}
          trend="Verified & logged"
          trendTone="emerald"
          subtitle="records synced"
          emptyHint="No accepted filings yet"
        />
        <StatCard
          tone="ocean"
          title="Open Data Requests"
          value={openRequests.length}
          icon={FileText}
          trend="Active requests"
          trendTone="ocean"
          subtitle="dispatched to founders"
          emptyHint="No open requests"
          emptyAction={{ label: 'New data request', onClick: () => setRequestModalOpen(true) }}
        />
        <StatCard
          tone="rose"
          title="Overdue Filings"
          value={overdueRequests.length}
          icon={AlertTriangle}
          trend="Escalation required"
          trendTone="rose"
          subtitle="past submission deadline"
          emptyHint="Nothing overdue"
        />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'pending' | 'accepted' | 'requests')} className="w-full">
        <TabsList>
          <TabsTrigger value="pending" className="group/tab">
            Pending Review <TabCount n={pending.length} />
          </TabsTrigger>
          <TabsTrigger value="accepted" className="group/tab">
            Accepted <TabCount n={accepted.length} />
          </TabsTrigger>
          <TabsTrigger value="requests" className="group/tab">
            Open Requests <TabCount n={openRequests.length} />
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: PENDING */}
        <TabsContent value="pending" className="mt-4">
          <Card tone="amber">
            <CardHeader>
              <CardTitle>
                <Clock />
                Submissions Awaiting Verification
              </CardTitle>
              <CardDescription className="sm:pl-12">
                Founders have submitted data files. Review and verify to update venture records.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-3">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Startup</TableHead>
                    <TableHead>Submitted On</TableHead>
                    <TableHead>Request Title</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pending.map((sub) => {
                    const s = accessibleStartups.find((st) => st.id === sub.startupId);
                    const req = scopedRequests.find((r) => r.id === sub.requestId);
                    return (
                      <TableRow key={sub.id}>
                        <TableCell>{s ? <StartupLink id={s.id} name={s.name} /> : <span className="text-ink-400">-</span>}</TableCell>
                        <TableCell className="tabular-nums text-ink-600">{sub.submittedOn}</TableCell>
                        <TableCell className="font-medium text-ink-900">{req?.title || 'Monthly Operating Update'}</TableCell>
                        <TableCell>
                          <CategoryTag type={req?.type || 'MIS'} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-2">
                            <Button size="xs" variant="emerald" onClick={() => handleApprove(sub.id)}>
                              <CheckCircle2 />
                              Approve
                            </Button>
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => handleReject(sub.id)}
                              className="text-[var(--tint-rose-fg)] hover:border-[var(--tint-rose-ring)] hover:bg-[var(--tint-rose-bg)]"
                            >
                              <X />
                              Reject
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {pending.length === 0 && (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={5} className="whitespace-normal p-0">
                        <EmptyState
                          size="compact"
                          tone="emerald"
                          icon={CheckCircle2}
                          title="No pending submissions"
                          hint="All portfolio company filings are verified!"
                        />
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: ACCEPTED */}
        <TabsContent value="accepted" className="mt-4">
          <Card tone="emerald">
            <CardHeader>
              <CardTitle>
                <FileCheck />
                Accepted Submissions History
              </CardTitle>
              <CardDescription className="sm:pl-12">
                Historical record of all approved filings, metrics, and certificates.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-3">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Startup</TableHead>
                    <TableHead>Submitted On</TableHead>
                    <TableHead>Request Title</TableHead>
                    <TableHead>Reviewed By</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accepted.map((sub) => {
                    const s = accessibleStartups.find((st) => st.id === sub.startupId);
                    const req = scopedRequests.find((r) => r.id === sub.requestId);
                    return (
                      <TableRow key={sub.id}>
                        <TableCell>{s ? <StartupLink id={s.id} name={s.name} /> : <span className="text-ink-400">-</span>}</TableCell>
                        <TableCell className="tabular-nums text-ink-600">{sub.submittedOn}</TableCell>
                        <TableCell className="font-medium text-ink-900">{req?.title || 'Operating Metrics'}</TableCell>
                        <TableCell className="text-[13px] text-ink-600">{reviewerName(sub.reviewedBy)}</TableCell>
                        <TableCell>
                          <TonePill tone="emerald" dot>
                            Verified
                          </TonePill>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {accepted.length === 0 && (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={5} className="whitespace-normal p-0">
                        <EmptyState
                          size="compact"
                          tone="emerald"
                          icon={FileCheck}
                          title="No accepted submissions recorded"
                          hint="Approved filings will be listed here once reviewed."
                        />
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: OPEN REQUESTS */}
        <TabsContent value="requests" className="mt-4">
          <Card tone="ocean">
            <CardHeader>
              <CardTitle>
                <FileText />
                Active Data Requests
              </CardTitle>
              <CardDescription className="sm:pl-12">
                Formal data requests issued to portfolio founders with statutory deadlines.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-3">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Startup</TableHead>
                    <TableHead>Request Title</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scopedRequests.map((req) => {
                    const s = accessibleStartups.find((st) => st.id === req.startupId);
                    const isOverdue = new Date().getTime() > new Date(req.dueDate).getTime() && req.status === 'OPEN';
                    return (
                      <TableRow key={req.id}>
                        <TableCell>{s ? <StartupLink id={s.id} name={s.name} /> : <span className="text-ink-400">-</span>}</TableCell>
                        <TableCell className="font-medium text-ink-900">{req.title}</TableCell>
                        <TableCell>
                          <CategoryTag type={req.type} />
                        </TableCell>
                        <TableCell
                          className={cn(
                            'tabular-nums',
                            isOverdue ? 'font-semibold text-[var(--tint-rose-fg)]' : 'text-ink-600',
                          )}
                        >
                          {req.dueDate} {isOverdue && '(Overdue)'}
                        </TableCell>
                        <TableCell>
                          <TonePill tone={isOverdue ? 'rose' : REQUEST_STATUS_TONE[req.status] ?? 'neutral'} dot className="capitalize">
                            {(isOverdue ? 'OVERDUE' : req.status).toLowerCase()}
                          </TonePill>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {scopedRequests.length === 0 && (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={5} className="whitespace-normal p-0">
                        <EmptyState
                          size="compact"
                          tone="ocean"
                          icon={FileText}
                          title="No data requests issued yet"
                          hint="Send founders a formal request for MIS, milestone evidence or documents, with a due date."
                          action={
                            <Button size="xs" variant="amber" onClick={() => setRequestModalOpen(true)}>
                              <Plus />
                              New Data Request
                            </Button>
                          }
                        />
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* New Request Modal */}
      {requestModalOpen && (
        <div className={modalStyles.overlay}>
          <div role="dialog" aria-modal="true" aria-labelledby="dr-title" className={cn(modalStyles.panel, 'max-w-md')}>
            <ModalHeader
              icon={FileText}
              tone="amber"
              title={<span id="dr-title">Create New Data Request</span>}
              subtitle="Request filings from a portfolio founder"
              onClose={() => setRequestModalOpen(false)}
            />

            <form onSubmit={handleCreateRequest} className="flex min-h-0 flex-1 flex-col">
              <div className={cn(modalStyles.body, 'space-y-4')}>
                <div>
                  <label htmlFor="dr-startup" className={modalStyles.label}>
                    Portfolio Startup
                  </label>
                  <select
                    id="dr-startup"
                    value={targetStartupId}
                    onChange={(e) => setTargetStartupId(e.target.value)}
                    className={modalStyles.field}
                  >
                    {accessibleStartups.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.sector})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="dr-request-title" className={modalStyles.label}>
                    Request Title
                  </label>
                  <input
                    id="dr-request-title"
                    value={reqTitle}
                    onChange={(e) => setReqTitle(e.target.value)}
                    placeholder="e.g. Q3 Utilization Certificate & Financial MIS"
                    className={modalStyles.field}
                  />
                </div>

                <div>
                  <label htmlFor="dr-type" className={modalStyles.label}>
                    Request Category
                  </label>
                  <select
                    id="dr-type"
                    value={reqType}
                    onChange={(e) => setReqType(e.target.value as RequestType)}
                    className={modalStyles.field}
                  >
                    <option value="MONTHLY_FINANCIALS">Monthly Financials & MIS</option>
                    <option value="MILESTONE_STATUS">Milestone Status & Evidence</option>
                    <option value="TRACTION">Traction & Growth KPIs</option>
                    <option value="CUSTOM">Custom Document / Utilization Certificate</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="dr-due" className={modalStyles.label}>
                    Due Date
                  </label>
                  <input
                    id="dr-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className={modalStyles.field}
                  />
                </div>
              </div>

              <div className={modalStyles.footer}>
                <Button type="button" variant="outline" onClick={() => setRequestModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="amber">
                  <Send />
                  Send Data Request
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
