'use client';

import { useStore } from '@/store';
import { can, scopeStartups } from '@/lib/rbac';
import { useParams, useRouter } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatINR } from '@/lib/utils';
import { getLatestApprovedAssessment, getRunwayMonths, getNeedsAttentionRules } from '@/lib/derived';
import { TODAY } from '@/lib/clock';
import {
  ArrowLeft,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
  Upload,
  Download,
  RefreshCw,
  Target,
  TrendingUp,
  Activity,
  IndianRupee,
  Presentation,
  Send,
  Flag,
  Inbox,
  HeartPulse,
  Users,
  UsersRound,
  Scale,
  Settings2,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { BandPill, TonePill, ToneAvatar, ToneIcon, bandTone, statusTone } from '@/lib/tones';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line, Legend } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { useState, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { FittStartupPage } from '@/components/fitt/FittStartupPage';
import { AIDiagnosticsTab } from '@/components/fitt/AIDiagnosticsTab';
import { parseStartupExcel, generateStartupExcel } from '@/lib/excelService';
import { computeInvestibilityScore, generateAIAnalysis } from '@/lib/aiAnalysis';
import { ConnectStartupModal } from '@/components/demoday/ConnectStartupModal';
import { Startup } from '@/types';

export default function StartupPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { isHydrated, currentUser, startups, updateStartup, metrics, assessments, milestones, dataRequests, submissions, mentorMatches, teams, users, pitchConnections, investors } = useStore();
  
  const user = currentUser || users[0];
  const accessibleStartups = user ? scopeStartups(user, startups) : startups;
  const startup =
    accessibleStartups.find(s => s.id === id || (id === 's31' && s.name.toLowerCase().includes('indigotex'))) ||
    startups.find(s => s.id === id || (id === 's31' && s.name.toLowerCase().includes('indigotex')));

  const [formData, setFormData] = useState({
    name: startup?.name || '',
    oneLiner: startup?.oneLiner || '',
    website: startup?.website || '',
    city: startup?.city || ''
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [syncing, setSyncing] = useState(false);
  const [connectModalOpen, setConnectModalOpen] = useState(false);

  if (!startup) {
    if (!isHydrated) {
      return (
        <div className="p-8 flex flex-col items-center justify-center min-h-[50vh] gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#2563EB] border-t-transparent" />
          <p className="text-sm font-medium text-[#667085]">Loading startup...</p>
        </div>
      );
    }
    return (
      <div className="p-8 flex flex-col items-center justify-center min-h-[50vh]">
        <h1 className="mb-2 font-heading text-4xl font-semibold tracking-[-0.04em] text-[#101828]">404</h1>
        <p className="text-lg text-[#667085]">Startup not found.</p>
        <Button className="mt-4" onClick={() => router.push('/portfolio')}>Return to Portfolio</Button>
      </div>
    );
  }

  if (startup.fittTracker) {
    return <FittStartupPage startup={startup} currentUser={user} />;
  }

  const canEdit = can(user, 'edit_startup', startup);

  const sMetrics = metrics.filter(m => m.startupId === id).sort((a, b) => a.month.localeCompare(b.month));
  const latestMetrics = sMetrics[sMetrics.length - 1];
  const runway = getRunwayMonths(id, metrics);
  
  const sAssessments = assessments.filter(a => a.startupId === id).sort((a, b) => b.month.localeCompare(a.month));
  const latestAss = getLatestApprovedAssessment(id, assessments);
  
  const sMilestones = milestones.filter(m => m.startupId === id);
  const sDataRequests = dataRequests.filter(d => d.startupId === id);
  const sSubmissions = submissions.filter(s => s.startupId === id);
  const sMatches = mentorMatches.filter(m => m.startupId === id);
  const sTeam = teams.filter(t => t.startupId === id);

  const attentionRules = getNeedsAttentionRules(id, { metrics, assessments, milestones, dataRequests, submissions }, TODAY);

  // Dimension chart data
  const dimensionData = latestAss ? Object.entries(latestAss.dimensions).map(([key, val]) => ({
    name: key,
    score: val.finalScore,
  })) : [];

  // Metrics history data for chart
  const metricsHistoryData = sMetrics.map(m => ({
    month: m.month,
    cash: m.cashBalance / 100000,
    burn: m.monthlyBurn / 100000,
    rev: m.monthlyRevenue / 100000
  }));

  const dimensionChartConfig = {
    score: {
      label: 'Score',
      color: 'var(--chart-2)',
    },
  } satisfies ChartConfig;

  const trendsChartConfig = {
    cash: {
      label: 'Cash Balance',
      color: 'var(--chart-1)',
    },
    burn: {
      label: 'Net Burn',
      color: 'var(--chart-negative)',
    },
    rev: {
      label: 'Revenue',
      color: 'var(--chart-3)',
    },
  } satisfies ChartConfig;

  const manager = users.find(u => u.id === startup.managerId);
  const associate = users.find(u => u.id === startup.associateId);

  // Edit settings form


  // Excel Upload Handler for real-time parameter & AI recalculation
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSyncing(true);
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const buffer = evt.target?.result as ArrayBuffer;
        const parsed = parseStartupExcel(buffer, startup);
        const updated: Startup = {
          ...startup,
          ...parsed,
          fittTracker: parsed.fittTracker || startup.fittTracker,
        };
        updated.investibility = computeInvestibilityScore(updated, metrics);
        updated.aiAnalysis = generateAIAnalysis(updated, metrics);
        const res = await updateStartup(updated);
        if (res?.error) {
          toast.error(`Failed to update startup: ${res.error}`);
          return;
        }
        toast.success(`Excel synced for ${startup.name}! Data and AI Diagnostics updated.`);
      } catch (err) {
        console.error('Failed to parse Excel:', err);
        toast.error('Failed to parse Excel file');
      } finally {
        setSyncing(false);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleExportExcel = () => {
    try {
      const buffer = generateStartupExcel(startup);
      const blob = new Blob([buffer as Uint8Array<ArrayBuffer>], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${startup.name.replace(/\s+/g, '_')}_Tracker.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Downloaded latest Excel data sheet');
    } catch (err) {
      console.error(err);
      toast.error('Failed to export Excel');
    }
  };

  const handleSaveSettings = async () => {
    const res = await updateStartup({ ...startup, ...formData });
    if (res?.error) {
      toast.error(`Failed to update startup: ${res.error}`);
      return;
    }
    toast.success('Startup details updated');
  };

  const healthTone = latestAss ? bandTone(latestAss.band) : 'neutral';

  return (
    <div className="space-y-6">
      <div>
        <button
          type="button"
          onClick={() => router.back()}
          className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#667085] transition-colors hover:text-[#101828]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Back
        </button>
        <PageHeader
          className="mb-0"
          eyebrow={
            <>
              <TonePill tone="ocean">{startup.sector}</TonePill>
              <TonePill tone="neutral">{startup.stage.replace('_', ' ')}</TonePill>
              <TonePill tone="violet">TRL {startup.trl}</TonePill>
              {startup.website && (
                <a
                  href={startup.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--tint-ocean-fg)] hover:underline"
                >
                  <ExternalLink className="h-3 w-3" aria-hidden /> Website
                </a>
              )}
            </>
          }
          title={
            <span className="flex flex-wrap items-center gap-3">
              <ToneAvatar name={startup.name} square size="lg" className="shadow-[var(--shadow-tone)]" />
              {startup.name}
              {startup.archived && <TonePill tone="neutral">Archived</TonePill>}
            </span>
          }
          subtitle={startup.oneLiner}
          actions={
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                className="hidden"
              />
              <Button size="sm" onClick={() => fileInputRef.current?.click()} disabled={syncing}>
                {syncing ? <RefreshCw className="animate-spin" /> : <Upload />}
                {syncing ? 'Syncing...' : 'Update via Excel (.xlsx)'}
              </Button>
              <Button size="sm" variant="outline" onClick={handleExportExcel}>
                <Download /> Export Excel
              </Button>
            </>
          }
        />
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[#667085]">
          <span>Manager: <span className="font-semibold text-[#101828]">{manager?.label}</span></span>
          <span>Associate: <span className="font-semibold text-[#101828]">{associate?.label || 'Unassigned'}</span></span>
          <span>Cohort: <span className="font-semibold text-[#101828]">{startup.cohort}</span></span>
        </div>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="w-full justify-start overflow-x-auto flex-nowrap">
          <TabsTrigger value="overview" className="">Overview</TabsTrigger>
          <TabsTrigger value="ai" className="">AI Diagnostics & Investibility</TabsTrigger>
          <TabsTrigger value="metrics" className="">Metrics</TabsTrigger>
          <TabsTrigger value="founder-updates" className="">Founder Updates</TabsTrigger>
          <TabsTrigger value="assessments" className="">Assessments</TabsTrigger>
          <TabsTrigger value="mentors" className="">Mentors</TabsTrigger>
          <TabsTrigger value="regulatory" className="">Regulatory</TabsTrigger>
          <TabsTrigger value="team" className="">Team</TabsTrigger>
          <TabsTrigger value="pitches" className="">Demo Day & Pitches</TabsTrigger>
          {canEdit && <TabsTrigger value="settings" className="">Settings</TabsTrigger>}
        </TabsList>

        <div className="mt-6">
          <TabsContent value="overview" className="space-y-6">
            {attentionRules.length > 0 && (
              <div className="rounded-[var(--card-radius)] border border-[#FBD0D6] bg-[linear-gradient(120deg,#FFF5F6_0%,#FFF8EE_100%)] p-5 shadow-[0_12px_28px_-22px_rgb(225_29_72/0.45)]">
                <h3 className="mb-3 flex items-center gap-3 font-heading text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#101828]">
                  <ToneIcon tone="rose" icon={AlertCircle} gradient size="sm" /> Needs Attention
                </h3>
                <ul className="list-disc space-y-1 pl-[3.25rem] text-sm text-[var(--tint-rose-fg)] marker:text-[#FB7185]">
                  {attentionRules.map((r, i) => <li key={i}>{r.text}</li>)}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                title="Operational Runway"
                value={`${runway.toFixed(1)}m`}
                icon={Clock}
                tone={runway < 3 ? 'rose' : 'amber'}
                trend="~ Monthly cash burn"
                subtitle="available"
              />
              <StatCard
                title="Health Band"
                value={latestAss ? latestAss.band : '-'}
                icon={Activity}
                tone={healthTone === 'neutral' ? undefined : healthTone}
                trend="~ Latest evaluation"
                subtitle="approved"
                emptyHint="No approved assessment yet"
              />
              <StatCard
                title="Monthly Net Burn"
                value={latestMetrics ? formatINR(latestMetrics.monthlyBurn) : '-'}
                icon={IndianRupee}
                tone="ocean"
                trend="~ Last recorded cycle"
                subtitle="burn"
                emptyHint="No metrics recorded yet"
              />
              <StatCard
                title="Milestones Completed"
                value={`${sMilestones.filter((m) => m.status === 'COMPLETED').length} / ${sMilestones.length}`}
                icon={CheckCircle2}
                tone={sMilestones.length > 0 ? 'emerald' : undefined}
                trend="~ Targets completed"
                subtitle="on track"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card tone="violet">
                <CardHeader className="pb-2">
                  <CardTitle>
                    <Target />
                    Health Dimensions (Latest)
                  </CardTitle>
                  <CardDescription>
                    Score breakdown across core operational dimensions.
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-64 pt-2">
                  {dimensionData.length > 0 ? (
                    <ChartContainer config={dimensionChartConfig} className="h-64 w-full">
                      <BarChart data={dimensionData} layout="vertical" margin={{ left: 30, right: 10, top: 0, bottom: 0 }}>
                        <XAxis type="number" domain={[0, 100]} hide />
                        <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Bar dataKey="score" fill="var(--color-score)" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ChartContainer>
                  ) : <EmptyState size="compact" icon={Target} tone="violet" title="No approved assessments yet." />}
                </CardContent>
              </Card>

              <Card tone="emerald">
                <CardHeader className="pb-2">
                  <CardTitle>
                    <Flag />
                    Milestones
                  </CardTitle>
                  <CardDescription>
                    Active deliverables and completion status.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-2">
                  <div className="space-y-4">
                    {sMilestones.map(m => (
                      <div key={m.id} className="flex items-start gap-3">
                        {m.status === 'COMPLETED' ? <CheckCircle2 className="mt-0.5 h-5 w-5 text-[#10B981]" /> : m.status === 'DELAYED' ? <XCircle className="mt-0.5 h-5 w-5 text-[#E11D48]" /> : <Clock className="mt-0.5 h-5 w-5 text-[#F59E0B]" />}
                        <div>
                          <div className="text-sm font-semibold text-[#101828]">{m.title}</div>
                          <div className="text-xs tabular-nums text-[#667085]">Target: {m.targetDate} {m.revisedDate && `(Revised: ${m.revisedDate})`}</div>
                        </div>
                      </div>
                    ))}
                    {sMilestones.length === 0 && <EmptyState size="compact" icon={Flag} tone="emerald" title="No milestones recorded." />}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="ai" className="space-y-6">
            <AIDiagnosticsTab startup={startup} metrics={sMetrics} />
          </TabsContent>

          <TabsContent value="metrics">
            <Card tone="ocean">
              <CardHeader className="pb-2">
                <CardTitle>
                  <TrendingUp />
                  Cash & Burn Trends
                </CardTitle>
                <CardDescription>
                  Monthly cash reserves, net burn rate, and revenue (₹ Lakhs).
                </CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ChartContainer config={trendsChartConfig} className="h-72 w-full">
                  <LineChart data={metricsHistoryData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <ChartTooltip content={<ChartTooltipContent formatter={(value) => `${formatINR(Number(value) * 100000)}`} />} />
                    <Legend />
                    <Line type="monotone" dataKey="cash" name="Cash Balance (₹L)" stroke="var(--color-cash)" strokeWidth={2.25} dot={false} />
                    <Line type="monotone" dataKey="burn" name="Net Burn (₹L)" stroke="var(--color-burn)" strokeWidth={2.25} dot={false} />
                    <Line type="monotone" dataKey="rev" name="Revenue (₹L)" stroke="var(--color-rev)" strokeWidth={2.25} dot={false} />
                  </LineChart>
                </ChartContainer>
              </CardContent>
            </Card>
            
            <Card tone="ocean" className="mt-6">
              <CardHeader>
                <CardTitle>
                  <Activity />
                  Metrics History
                </CardTitle>
                <CardDescription>Historical financial and customer metrics logged across cycles.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="h-9 px-4 text-xs font-semibold text-muted-foreground">Month</TableHead>
                      <TableHead className="h-9 px-4 text-xs font-semibold text-muted-foreground">Cash</TableHead>
                      <TableHead className="h-9 px-4 text-xs font-semibold text-muted-foreground">Burn</TableHead>
                      <TableHead className="h-9 px-4 text-xs font-semibold text-muted-foreground">Revenue</TableHead>
                      <TableHead className="h-9 px-4 text-xs font-semibold text-muted-foreground">Cust Convs</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...sMetrics].reverse().map(m => (
                      <TableRow key={m.id} className="hover:bg-muted/50">
                        <TableCell className="px-4 py-3 tabular-nums text-xs font-medium text-foreground">{m.month}</TableCell>
                        <TableCell className="px-4 py-3 tabular-nums text-xs">{formatINR(m.cashBalance)}</TableCell>
                        <TableCell className="px-4 py-3 tabular-nums text-xs text-[var(--tint-rose-fg)]">{formatINR(m.monthlyBurn)}</TableCell>
                        <TableCell className="px-4 py-3 tabular-nums text-xs text-[var(--tint-emerald-fg)]">{formatINR(m.monthlyRevenue)}</TableCell>
                        <TableCell className="px-4 py-3 tabular-nums text-xs">{m.customerConversations}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="founder-updates">
            <Card tone="ocean">
              <CardHeader><CardTitle><Inbox />Founder Updates</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {sDataRequests.length === 0 && <EmptyState size="compact" icon={Inbox} title="No requests found." />}
                  {sDataRequests.map(req => {
                    const sub = sSubmissions.find(s => s.requestId === req.id);
                    return (
                      <div key={req.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#EAECF0] bg-white p-4 shadow-[0_1px_2px_rgb(16_24_40/0.04)]">
                        <div>
                          <div className="font-medium text-[#101828]">{req.title} <Badge className="ml-2" variant="outline">{req.type}</Badge></div>
                          <div className="text-sm text-[#667085]">Due: {req.dueDate} • Status: {req.status}</div>
                        </div>
                        <div>
                          {sub && <TonePill tone={sub.status === 'ACCEPTED' ? 'emerald' : 'amber'} dot>{sub.status}</TonePill>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="assessments">
             <Card tone="violet">
              <CardHeader><CardTitle><HeartPulse />Health Assessments</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {sAssessments.length === 0 && <EmptyState size="compact" icon={HeartPulse} tone="violet" title="No assessments found." />}
                  {sAssessments.map(a => (
                    <div key={a.id} className="border border-[var(--card-border)] rounded-[var(--card-radius)] p-4 bg-white shadow-[var(--shadow-card)]">
                      <div className="flex justify-between items-center mb-2">
                        <div className="font-heading text-base font-semibold text-[#101828]">{a.month} <TonePill tone={statusTone(a.status)} className="ml-2">{a.status}</TonePill></div>
                        <div className="flex items-center gap-2">
                          <span className="font-heading text-xl font-semibold tabular-nums tracking-[-0.03em] text-[#101828]">{a.total}</span>
                          <BandPill band={a.band}>{a.band}</BandPill>
                        </div>
                      </div>
                      <div className="space-y-1 text-sm text-[#475467]">
                        <div><span className="font-semibold text-[var(--tint-emerald-fg)]">Strengths:</span> {a.strengths}</div>
                        <div><span className="font-semibold text-[var(--tint-rose-fg)]">Concerns:</span> {a.concerns}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="mentors">
             <Card tone="violet">
              <CardHeader><CardTitle><Users />Mentor Connections</CardTitle></CardHeader>
              <CardContent>
                {sMatches.length === 0 ? <EmptyState size="compact" icon={Users} tone="violet" title="No active mentor matches." /> : (
                  <div className="space-y-4">
                    {sMatches.map(m => (
                      <div key={m.id} className="border border-[var(--card-border)] rounded-[var(--card-radius)] p-4 bg-white shadow-[var(--shadow-card)]">
                        <div className="text-sm font-semibold text-[#101828]">Mentor ID: {m.mentorId} <TonePill tone={statusTone(m.status)} className="ml-2">{m.status}</TonePill></div>
                        <div className="mt-1 text-sm tabular-nums text-[#667085]">Confirmed: {m.confirmedOn}</div>
                        <div className="mt-3 text-sm">
                          <div className="font-semibold text-[#101828]">Sessions ({m.sessions.length})</div>
                          {m.sessions.map(sess => (
                            <div key={sess.id} className="mt-1.5 border-l-2 border-[var(--tint-violet-ring)] pl-3">
                              <div className="text-[#101828]">{sess.date} - {sess.topic}</div>
                              <div className="text-xs text-[#667085]">Next step: {sess.nextStep}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="regulatory">
             <Card tone="amber">
              <CardHeader><CardTitle><Scale />Regulatory Feed (Linked)</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm text-[#667085]">Regulatory items associated with {startup.sector} and specific tags will appear here.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {startup.regTags?.map(t => <TonePill key={t} tone="amber">{t}</TonePill>)}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="team">
             <Card tone="ocean">
              <CardHeader><CardTitle><UsersRound />Team</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {sTeam.map(t => (
                    <div key={t.id} className="border border-[var(--card-border)] rounded-[var(--card-radius)] p-4 bg-white shadow-[var(--shadow-card)]">
                      <div className="flex items-start gap-3">
                        <ToneAvatar name={t.name} size="md" />
                        <div className="min-w-0">
                          <div className="font-heading text-base font-semibold text-[#101828]">{t.name}</div>
                          <div className="text-sm font-semibold text-[var(--tint-ocean-fg)]">{t.role} {t.isFounder && '(Founder)'}</div>
                          <div className="mt-1 text-sm text-[#667085]">{t.email} • {t.fullTime ? 'Full-time' : 'Part-time'}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {sTeam.length === 0 && <EmptyState size="compact" icon={UsersRound} className="md:col-span-2" title="No team members listed." />}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pitches">
            <Card tone="emerald">
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
                <div>
                  <CardTitle><Send />Investor & VC Introductions</CardTitle>
                  <CardDescription className="mt-0.5">
                    Active syndicate pitch tracks, due diligence progress, and demo day invitations
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => router.push('/demo-day')}
                  >
                    <Presentation />
                    Demo Day Platform
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setConnectModalOpen(true)}
                  >
                    <Send />
                    Pitch to Investor
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {pitchConnections.filter((p) => p.startupId === startup.id).length === 0 ? (
                  <EmptyState
                    framed
                    size="compact"
                    icon={Send}
                    tone="emerald"
                    title={`No pitch connections recorded for ${startup.name} yet.`}
                    action={
                      <Button size="sm" onClick={() => setConnectModalOpen(true)}>
                        <Send />
                        Introduce to an Investor or VC
                      </Button>
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {pitchConnections
                      .filter((p) => p.startupId === startup.id)
                      .map((p) => {
                        const inv = investors.find((i) => i.id === p.investorId);
                        return (
                          <div
                            key={p.id}
                            className="p-4 rounded-[var(--card-radius)] border border-[var(--card-border)] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[var(--shadow-card)]"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-[#101828]">{inv?.firm || 'Investor Firm'}</span>
                                <span className="text-xs text-[#667085]">({inv?.name || 'Partner'} • {p.round})</span>
                                <TonePill tone={statusTone(p.status)}>{p.status}</TonePill>
                              </div>
                              <div className="mt-1 text-xs text-[#475467]">
                                Target Ask: <b className="font-semibold text-[var(--tint-emerald-fg)]">{p.askAmount}</b>
                                {p.nextAction && <span> • Next: {p.nextAction}</span>}
                              </div>
                              {p.notes && <p className="mt-1 text-xs text-[#667085]">{p.notes}</p>}
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => router.push('/demo-day')}
                              className="shrink-0 text-[var(--tint-ocean-fg)]"
                            >
                              Manage Track →
                            </Button>
                          </div>
                        );
                      })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {canEdit && (
            <TabsContent value="settings">
              <Card>
                <CardHeader><CardTitle><Settings2 />Edit Details</CardTitle></CardHeader>
                <CardContent className="space-y-4 max-w-lg">
                  <div className="space-y-2">
                    <Label className="text-[13px] font-medium text-[#344054]">Startup Name</Label>
                    <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[13px] font-medium text-[#344054]">One-Liner</Label>
                    <Input value={formData.oneLiner} onChange={e => setFormData({...formData, oneLiner: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[13px] font-medium text-[#344054]">Website</Label>
                    <Input value={formData.website} onChange={e => setFormData({...formData, website: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[13px] font-medium text-[#344054]">City</Label>
                    <Input value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} />
                  </div>
                  <Button onClick={handleSaveSettings}>Save Changes</Button>
                </CardContent>
              </Card>
            </TabsContent>
          )}

        </div>
      </Tabs>

      {/* Connect to VC Modal */}
      <ConnectStartupModal
        isOpen={connectModalOpen}
        onClose={() => setConnectModalOpen(false)}
        preselectedStartupId={startup.id}
      />
    </div>
  );
}
