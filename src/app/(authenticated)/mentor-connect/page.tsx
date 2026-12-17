'use client';

import { useState } from 'react';
import { useStore } from '@/store';
import { can, scopeStartups } from '@/lib/rbac';
import { cn } from '@/lib/utils';
import { TonePill, ToneAvatar, ToneIcon, chipClass, type Tone } from '@/lib/tones';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { PageHeader } from '@/components/ui/page-header';
import { MentorActivity } from '@/components/mentor/MentorActivity';
import { EmptyState } from '@/components/ui/empty-state';
import { ModalHeader, modalStyles } from '@/components/ui/modal-chrome';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import Link from 'next/link';
import { Mentor, MentorRequest, MentorMatch, MCExpertise, MCSector, MCStage } from '@/types';
import {
  Plus,
  CheckCircle2,
  ExternalLink,
  Users,
  UserCheck,
  UserPlus,
  Clock,
  Phone,
  Globe,
  Handshake,
  Inbox,
  MapPin,
  CalendarCheck,
} from 'lucide-react';
import { toast } from 'sonner';

/** Workflow status → tone. statusTone() would read MATCHED as "in progress"; here it is the happy outcome. */
const REQUEST_TONE: Record<MentorRequest['status'], Tone> = {
  PENDING: 'amber',
  MATCHED: 'emerald',
  DECLINED: 'rose',
};
const MATCH_TONE: Record<MentorMatch['status'], Tone> = {
  ACTIVE: 'emerald',
  CLOSED: 'neutral',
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

const pillTag = 'rounded-full bg-ink-50 px-2 py-0.5 text-[11px] font-medium text-ink-700';
const chipWell = 'flex flex-wrap gap-1.5 rounded-2xl border border-ink-100 bg-ink-25 p-2.5';

const ALL_EXPERTISE: MCExpertise[] = [
  'Fundraising',
  'Technology / Product',
  'Go-to-Market',
  'B2B Sales',
  'Regulatory & Compliance',
  'IP & Patents',
  'Marketing',
  'Product Strategy',
  'Strategic Partnerships',
  'Government Contracts',
  'Supply Chain',
  'Financial Modelling',
  'ESG & Impact',
  'Clinical Strategy',
  'Legal',
  'HR & Talent',
];

const ALL_SECTORS: MCSector[] = [
  'DeepTech',
  'AI/ML',
  'Healthcare',
  'AgriTech',
  'Cybersecurity',
  'Defence',
  'Sustainability',
  'Green Mobility',
  'Fintech',
  'EdTech',
  'Other',
];

const ALL_STAGES: MCStage[] = [
  'Ideation',
  'Pre-Seed',
  'Seed',
  'Series A',
  'Series B+',
];

const ALL_GEOGRAPHIES: { value: Mentor['geography']; label: string }[] = [
  { value: 'PAN_INDIA', label: 'Pan-India' },
  { value: 'DELHI_NCR', label: 'Delhi NCR' },
  { value: 'NORTH', label: 'North India' },
  { value: 'SOUTH', label: 'South India' },
  { value: 'WEST', label: 'West India' },
  { value: 'EAST', label: 'East India' },
  { value: 'INTERNATIONAL', label: 'International' },
];

export default function MentorConnectPage() {
  const {
    currentUser,
    startups,
    mentors,
    mentorMatches,
    mentorRequests,
    addMentor,
    addMentorRequest,
    updateMentorRequest,
    addMentorMatch,
    updateMentorMatch,
    users,
  } = useStore();

  const [activeTab, setActiveTab] = useState<'matches' | 'requests' | 'pool'>('matches');
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [respondingRequest, setRespondingRequest] = useState<MentorRequest | null>(null);
  const [sessionModalMatch, setSessionModalMatch] = useState<MentorMatch | null>(null);

  // New Request Form State
  const [selectedStartupId, setSelectedStartupId] = useState('');
  const [challenge, setChallenge] = useState('');
  const [selectedExpertise, setSelectedExpertise] = useState<MCExpertise[]>(['B2B Sales']);
  const [requestNote, setRequestNote] = useState('');

  // Propose/Respond Form State
  const [selectedMentorId, setSelectedMentorId] = useState('');
  const [responseNote, setResponseNote] = useState('');

  // Log Session Form State
  const [sessionTopic, setSessionTopic] = useState('');
  const [sessionNextStep, setSessionNextStep] = useState('');
  const [sessionRating, setSessionRating] = useState<1 | 2 | 3 | 4 | 5>(5);

  // Add Mentor Modal State
  const [addMentorModalOpen, setAddMentorModalOpen] = useState(false);
  const [isSubmittingMentor, setIsSubmittingMentor] = useState(false);
  const [mentorName, setMentorName] = useState('');
  const [mentorTitle, setMentorTitle] = useState('');
  const [mentorPhone, setMentorPhone] = useState('');
  const [mentorLinkedin, setMentorLinkedin] = useState('');
  const [mentorSectors, setMentorSectors] = useState<MCSector[]>(['DeepTech']);
  const [mentorExpertise, setMentorExpertise] = useState<MCExpertise[]>(['B2B Sales']);
  const [mentorStages, setMentorStages] = useState<MCStage[]>(['Seed']);
  const [mentorGeography, setMentorGeography] = useState<Mentor['geography']>('PAN_INDIA');
  const [mentorAvailability, setMentorAvailability] = useState<Mentor['availability']>('MEDIUM');
  const [mentorMaxActiveMatches, setMentorMaxActiveMatches] = useState<number>(3);
  const [mentorBio, setMentorBio] = useState('');

  if (!currentUser) return null;

  const canManageMentor = can(currentUser, 'manage_mentor');
  const accessibleStartups = scopeStartups(currentUser, startups);
  const startupIds = new Set(accessibleStartups.map((s) => s.id));

  const scopedMatches = mentorMatches.filter((m) => startupIds.has(m.startupId));
  const scopedRequests = mentorRequests.filter((r) => startupIds.has(r.startupId));

  const toggleMentorSector = (sec: MCSector) => {
    if (mentorSectors.includes(sec)) {
      if (mentorSectors.length > 1) {
        setMentorSectors(mentorSectors.filter((s) => s !== sec));
      }
    } else {
      setMentorSectors([...mentorSectors, sec]);
    }
  };

  const toggleMentorExpertise = (exp: MCExpertise) => {
    if (mentorExpertise.includes(exp)) {
      if (mentorExpertise.length > 1) {
        setMentorExpertise(mentorExpertise.filter((e) => e !== exp));
      }
    } else {
      setMentorExpertise([...mentorExpertise, exp]);
    }
  };

  const toggleMentorStage = (stg: MCStage) => {
    if (mentorStages.includes(stg)) {
      if (mentorStages.length > 1) {
        setMentorStages(mentorStages.filter((s) => s !== stg));
      }
    } else {
      setMentorStages([...mentorStages, stg]);
    }
  };

  const handleCreateMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mentorName.trim()) {
      toast.error('Please enter the mentor name');
      return;
    }
    if (!mentorTitle.trim()) {
      toast.error('Please enter the mentor professional title');
      return;
    }
    if (mentorExpertise.length === 0) {
      toast.error('Please select at least one area of expertise');
      return;
    }

    setIsSubmittingMentor(true);
    try {
      const newMentor: Mentor = {
        id: crypto.randomUUID(),
        name: mentorName.trim(),
        title: mentorTitle.trim(),
        phone: mentorPhone.trim() || undefined,
        linkedin: mentorLinkedin.trim() || undefined,
        sectors: mentorSectors.length > 0 ? mentorSectors : ['DeepTech'],
        expertise: mentorExpertise,
        stages: mentorStages.length > 0 ? mentorStages : ['Seed'],
        geography: mentorGeography,
        availability: mentorAvailability,
        maxActiveMatches: Number(mentorMaxActiveMatches) || 3,
        bio: mentorBio.trim() || `${mentorTitle.trim()} with deep domain expertise.`,
        active: true,
      };

      const res = await addMentor(newMentor);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success(`Mentor "${newMentor.name}" added to the network pool`);
        setAddMentorModalOpen(false);
        setMentorName('');
        setMentorTitle('');
        setMentorPhone('');
        setMentorLinkedin('');
        setMentorSectors(['DeepTech']);
        setMentorExpertise(['B2B Sales']);
        setMentorStages(['Seed']);
        setMentorGeography('PAN_INDIA');
        setMentorAvailability('MEDIUM');
        setMentorMaxActiveMatches(3);
        setMentorBio('');
      }
    } catch {
      toast.error('Failed to create mentor');
    } finally {
      setIsSubmittingMentor(false);
    }
  };

  // Handle New Mentor Request Submit
  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetStartupId = selectedStartupId || accessibleStartups[0]?.id;
    if (!targetStartupId) {
      toast.error('Please select a startup');
      return;
    }
    if (!challenge.trim()) {
      toast.error('Please specify the challenge');
      return;
    }

    const newReq: MentorRequest = {
      id: crypto.randomUUID(),
      startupId: targetStartupId,
      challenge: challenge.trim(),
      expertiseNeeded: selectedExpertise,
      raisedBy: 'STAFF',
      createdOn: new Date().toISOString().split('T')[0],
      status: 'PENDING',
      note: requestNote.trim() || undefined,
    };

    const res = await addMentorRequest(newReq);
    if (res?.error) {
      toast.error(res.error);
      return;
    }

    toast.success('Mentor request logged & notification dispatched to dashboard');
    setRequestModalOpen(false);
    setChallenge('');
    setRequestNote('');
    setActiveTab('requests');
  };

  // Handle Match Response Submit
  const handleConfirmMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!respondingRequest) return;
    const mentorIdToMatch = selectedMentorId || mentors[0]?.id;
    if (!mentorIdToMatch) {
      toast.error('Please select a mentor');
      return;
    }

    const newMatch: MentorMatch = {
      id: crypto.randomUUID(),
      requestId: respondingRequest.id,
      startupId: respondingRequest.startupId,
      mentorId: mentorIdToMatch,
      confirmedBy: currentUser.id,
      confirmedOn: new Date().toISOString().split('T')[0],
      status: 'ACTIVE',
      sessions: [
        {
          id: crypto.randomUUID(),
          date: new Date().toISOString().split('T')[0],
          topic: responseNote.trim() || 'Initial orientation and technical deep dive',
          nextStep: 'Action items agreed with founding team',
          rating: 5,
        },
      ],
    };

    // Update Request
    await updateMentorRequest({
      ...respondingRequest,
      status: 'MATCHED',
      mentorId: mentorIdToMatch,
      note: responseNote.trim() || respondingRequest.note,
    });

    const res = await addMentorMatch(newMatch);
    if (res?.error) {
      toast.error(res.error);
      return;
    }

    toast.success('Mentor match confirmed! Both portfolio head & portfolio manager notified.');
    setRespondingRequest(null);
    setResponseNote('');
    setActiveTab('matches');
  };

  // Handle Log Session
  const handleLogSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionModalMatch) return;

    const newSession = {
      id: crypto.randomUUID(),
      date: new Date().toISOString().split('T')[0],
      topic: sessionTopic.trim() || 'Strategic Review',
      nextStep: sessionNextStep.trim() || 'Follow up next week',
      rating: sessionRating,
    };

    const res = await updateMentorMatch({
      ...sessionModalMatch,
      sessions: [...sessionModalMatch.sessions, newSession],
    });

    if (res?.error) {
      toast.error(res.error);
      return;
    }

    toast.success('Mentoring session logged');
    setSessionModalMatch(null);
    setSessionTopic('');
    setSessionNextStep('');
  };

  const toggleExpertise = (exp: MCExpertise) => {
    if (selectedExpertise.includes(exp)) {
      if (selectedExpertise.length > 1) {
        setSelectedExpertise(selectedExpertise.filter((e) => e !== exp));
      }
    } else {
      setSelectedExpertise([...selectedExpertise, exp]);
    }
  };

  const activeEngagements = scopedMatches.filter((m) => m.status === 'ACTIVE').length;
  const pendingRequests = scopedRequests.filter((r) => r.status === 'PENDING').length;
  const totalSessions = scopedMatches.reduce((acc, cur) => acc + cur.sessions.length, 0);

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      <PageHeader
        eyebrow={
          <TonePill tone="violet" dot>
            2-Way Request &amp; Response
          </TonePill>
        }
        title="Mentor Connect"
        subtitle="Connect portfolio startups with elite industry mentors. Both Portfolio Heads and Portfolio Managers can raise requests and confirm matches."
        actions={
          <>
            {canManageMentor && (
              <Button variant="outline" onClick={() => setAddMentorModalOpen(true)}>
                <UserPlus />
                Add Mentor
              </Button>
            )}
            <Button variant="violet" onClick={() => setRequestModalOpen(true)}>
              <Plus />
              New Mentor Request
            </Button>
          </>
        }
      />

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          tone="violet"
          title="Active Matches"
          value={activeEngagements}
          icon={Users}
          trend="Live advisory tracks"
          trendTone="violet"
          subtitle="active engagements"
          emptyHint="No live mentorships yet"
          emptyAction={{ label: 'Raise a request', onClick: () => setRequestModalOpen(true) }}
        />
        <StatCard
          tone="ocean"
          title="Mentor Network"
          value={mentors.length}
          icon={UserCheck}
          trend="Vetted advisors"
          trendTone="ocean"
          subtitle="deeptech leaders"
          emptyHint="No mentors in the pool yet"
          emptyAction={canManageMentor ? { label: 'Add a mentor', onClick: () => setAddMentorModalOpen(true) } : undefined}
        />
        <StatCard
          tone="amber"
          title="Pending Requests"
          value={pendingRequests}
          icon={Clock}
          trend="Needs proposal"
          trendTone="amber"
          subtitle="awaiting match"
          emptyHint="No requests awaiting a match"
        />
        <StatCard
          tone="emerald"
          title="Sessions Logged"
          value={totalSessions}
          icon={CheckCircle2}
          trend="High engagement"
          trendTone="emerald"
          subtitle="completed interactions"
          emptyHint="No advisory sessions logged yet"
        />
      </div>

      {/* Portfolio Head only: the Mentor Connect activity feed for the startups they head (moved here from Portfolio) */}
      {currentUser.role === 'INVESTMENT_MANAGER' && <MentorActivity startups={accessibleStartups.filter((s) => !s.archived)} />}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'matches' | 'requests' | 'pool')} className="w-full">
        <TabsList>
          <TabsTrigger value="matches" className="group/tab">
            Active Matches <TabCount n={scopedMatches.length} />
          </TabsTrigger>
          <TabsTrigger value="requests" className="group/tab">
            Requests &amp; Responses <TabCount n={scopedRequests.length} />
          </TabsTrigger>
          <TabsTrigger value="pool" className="group/tab">
            Mentor Network <TabCount n={mentors.length} />
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: ACTIVE MATCHES */}
        <TabsContent value="matches" className="mt-4">
          <Card tone="violet">
            <CardHeader>
              <CardTitle>
                <Handshake />
                Active Mentoring Engagements
              </CardTitle>
              <CardAction className="hidden self-center sm:block">
                <TonePill tone="neutral" className="font-medium">
                  {scopedMatches.length} engagements across your portfolio
                </TonePill>
              </CardAction>
            </CardHeader>
            <CardContent className="px-3">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Startup</TableHead>
                    <TableHead>Matched Mentor</TableHead>
                    <TableHead>Confirmed By</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Sessions Logged</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scopedMatches.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={6} className="whitespace-normal p-0">
                        <EmptyState
                          size="compact"
                          tone="violet"
                          icon={Handshake}
                          title="No active mentor matches found"
                          hint="Propose a match from pending requests!"
                          action={
                            <Button size="xs" variant="outline" onClick={() => setActiveTab('requests')}>
                              Open requests
                            </Button>
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    scopedMatches.map((m) => {
                      const s = accessibleStartups.find((st) => st.id === m.startupId);
                      const mentor = mentors.find((mt) => mt.id === m.mentorId);
                      const conf = users.find((u) => u.id === m.confirmedBy);
                      return (
                        <TableRow key={m.id}>
                          <TableCell>{s ? <StartupLink id={s.id} name={s.name} /> : <span className="text-ink-400">-</span>}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <ToneAvatar name={mentor?.name || m.mentorId} size="sm" />
                              <div className="min-w-0 leading-tight">
                                <p className="font-medium text-ink-900">{mentor?.name || m.mentorId}</p>
                                {mentor?.title && <p className="mt-0.5 max-w-[260px] truncate text-xs text-ink-500">{mentor.title}</p>}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-[13px] text-ink-600">{conf?.label || 'Staff'}</TableCell>
                          <TableCell>
                            <TonePill tone={MATCH_TONE[m.status] ?? 'neutral'} dot className="capitalize">
                              {m.status.toLowerCase()}
                            </TonePill>
                          </TableCell>
                          <TableCell className="text-[13px] text-ink-500">
                            <span className="font-semibold tabular-nums text-ink-900">{m.sessions.length}</span> sessions
                          </TableCell>
                          <TableCell className="text-right">
                            <Button size="xs" variant="outline" onClick={() => setSessionModalMatch(m)}>
                              <CalendarCheck />
                              Log Session
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: REQUESTS & RESPONSES */}
        <TabsContent value="requests" className="mt-4">
          <Card tone="amber">
            <CardHeader>
              <CardTitle>
                <Inbox />
                Mentor Requests &amp; Incoming Responses
              </CardTitle>
              <CardAction className="hidden self-center sm:block">
                <TonePill tone={pendingRequests > 0 ? 'amber' : 'neutral'} dot={pendingRequests > 0} className="font-medium">
                  {scopedRequests.filter((r) => r.status === 'PENDING').length} awaiting match
                </TonePill>
              </CardAction>
            </CardHeader>
            <CardContent className="px-3">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Startup</TableHead>
                    <TableHead>Challenge / Area</TableHead>
                    <TableHead>Required Expertise</TableHead>
                    <TableHead>Logged Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scopedRequests.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={6} className="whitespace-normal p-0">
                        <EmptyState
                          size="compact"
                          tone="amber"
                          icon={Inbox}
                          title="No mentor requests currently open"
                          hint="Raise a request when a startup needs a mentor's domain expertise."
                          action={
                            <Button size="xs" variant="violet" onClick={() => setRequestModalOpen(true)}>
                              <Plus />
                              New Mentor Request
                            </Button>
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    scopedRequests.map((r) => {
                      const s = accessibleStartups.find((st) => st.id === r.startupId);
                      const matchedMentor = r.mentorId ? mentors.find((m) => m.id === r.mentorId) : undefined;
                      return (
                        <TableRow key={r.id}>
                          <TableCell>{s ? <StartupLink id={s.id} name={s.name} /> : <span className="text-ink-400">-</span>}</TableCell>
                          <TableCell className="min-w-[220px] max-w-xs whitespace-normal">
                            <p className="line-clamp-2 text-[13px] font-medium text-ink-900">{r.challenge}</p>
                            {r.note && <p className="mt-0.5 text-xs text-ink-500">{r.note}</p>}
                          </TableCell>
                          <TableCell className="whitespace-normal">
                            <div className="flex max-w-[260px] flex-wrap gap-1">
                              {r.expertiseNeeded.map((e) => (
                                <span key={e} className={pillTag}>
                                  {e}
                                </span>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="tabular-nums text-ink-600">{r.createdOn}</TableCell>
                          <TableCell>
                            <TonePill tone={REQUEST_TONE[r.status] ?? 'neutral'} dot className="capitalize">
                              {r.status.toLowerCase()}
                            </TonePill>
                            {matchedMentor && (
                              <span className="mt-1 block text-xs text-ink-500">Matched: {matchedMentor.name}</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {r.status === 'PENDING' ? (
                              <Button size="xs" variant="violet" onClick={() => setRespondingRequest(r)}>
                                Propose / Match
                              </Button>
                            ) : (
                              <span className="inline-flex items-center justify-end gap-1 text-xs font-semibold text-[var(--tint-emerald-fg)]">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Matched
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: MENTOR POOL */}
        <TabsContent value="pool" className="mt-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <ToneIcon tone="violet" icon={UserCheck} gradient />
              <div>
                <h2 className="font-heading text-[1.0625rem] font-semibold tracking-[-0.02em] text-ink-900">
                  Vetted Mentor Network ({mentors.length})
                </h2>
                <p className="text-[13px] text-ink-500">Domain experts, functional advisors, and institutional leaders</p>
              </div>
            </div>
            {canManageMentor && (
              <Button variant="outline" onClick={() => setAddMentorModalOpen(true)}>
                <UserPlus />
                Add Mentor
              </Button>
            )}
          </div>

          {mentors.length === 0 ? (
            <EmptyState
              framed
              tone="violet"
              icon={UserPlus}
              title="No mentors in network pool yet"
              hint="Portfolio Heads and Portfolio Managers can add mentors with their expertise, sectors, stage focus, and capacity to match with portfolio startups."
              action={
                canManageMentor && (
                  <Button variant="violet" onClick={() => setAddMentorModalOpen(true)}>
                    <UserPlus />
                    Add First Mentor
                  </Button>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {mentors.map((m) => {
                const activeCount = mentorMatches.filter(
                  (match) => match.mentorId === m.id && match.status === 'ACTIVE'
                ).length;
                const isFull = activeCount >= m.maxActiveMatches;
                const geography = ALL_GEOGRAPHIES.find((g) => g.value === m.geography)?.label ?? m.geography.replace('_', ' ');

                return (
                  <div
                    key={m.id}
                    className="relative flex flex-col overflow-hidden rounded-[var(--card-radius)] border border-[var(--card-border)] bg-surface p-5 shadow-[var(--shadow-card)] transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]"
                  >
                    <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-[image:var(--grad-violet)]" />
                    <div className="flex items-start gap-3">
                      <ToneAvatar name={m.name} size="lg" />
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-heading text-[15px] font-semibold tracking-[-0.01em] text-ink-900">{m.name}</h3>
                        <p className="mt-0.5 line-clamp-2 text-xs text-ink-500">{m.title}</p>
                      </div>
                      <TonePill tone={isFull ? 'rose' : 'emerald'} dot className="shrink-0 tabular-nums">
                        {activeCount} / {m.maxActiveMatches} Active
                      </TonePill>
                    </div>

                    {(m.phone || m.linkedin) && (
                      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
                        {m.phone && (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Phone className="h-3 w-3 text-ink-400" />
                            {m.phone}
                          </span>
                        )}
                        {m.linkedin && (
                          <a
                            href={m.linkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[var(--tint-ocean-fg)] hover:underline"
                          >
                            <Globe className="h-3 w-3" />
                            <span>LinkedIn</span>
                          </a>
                        )}
                      </div>
                    )}

                    {m.sectors && m.sectors.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {m.sectors.map((sec) => (
                          <TonePill key={sec} tone="ocean" className="px-2 text-[11px] font-medium">
                            {sec}
                          </TonePill>
                        ))}
                      </div>
                    )}

                    <div className="mt-2 flex flex-wrap gap-1">
                      {m.expertise.map((exp) => (
                        <span key={exp} className={pillTag}>
                          {exp}
                        </span>
                      ))}
                    </div>

                    <p className="mb-4 mt-3 line-clamp-3 text-xs leading-relaxed text-ink-600">{m.bio}</p>

                    <div className="mt-auto flex items-center justify-between gap-3 border-t border-ink-50 pt-3">
                      <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-ink-500">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                        <span className="truncate">{geography}</span>
                      </span>
                      <Button
                        size="xs"
                        variant="outline"
                        disabled={isFull}
                        onClick={() => {
                          setSelectedMentorId(m.id);
                          setRequestModalOpen(true);
                        }}
                      >
                        {isFull ? 'Capacity Full' : 'Request Match'}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* MODAL 1: CREATE NEW MENTOR REQUEST */}
      {requestModalOpen && (
        <div className={modalStyles.overlay}>
          <div role="dialog" aria-modal="true" aria-labelledby="mr-title" className={cn(modalStyles.panel, 'max-w-lg')}>
            <ModalHeader
              icon={Plus}
              tone="violet"
              title={<span id="mr-title">New Mentor Request</span>}
              subtitle="Raise a mentoring need for a portfolio startup"
              onClose={() => setRequestModalOpen(false)}
            />

            <form onSubmit={handleCreateRequest} className="flex min-h-0 flex-1 flex-col">
              <div className={cn(modalStyles.body, 'space-y-4')}>
                <div>
                  <label htmlFor="mr-startup" className={modalStyles.label}>
                    Target Startup
                  </label>
                  <select
                    id="mr-startup"
                    value={selectedStartupId}
                    onChange={(e) => setSelectedStartupId(e.target.value)}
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
                  <label htmlFor="mr-challenge" className={modalStyles.label}>
                    Challenge / Problem Statement
                  </label>
                  <textarea
                    id="mr-challenge"
                    value={challenge}
                    onChange={(e) => setChallenge(e.target.value)}
                    placeholder="e.g. Scaling B2B wool distribution channels or securing OEM clinical validation"
                    rows={3}
                    className={cn(modalStyles.textarea, 'resize-none')}
                    required
                  />
                </div>

                <div>
                  <p className={modalStyles.label}>Required Expertise Domains</p>
                  <div className={cn(chipWell, 'max-h-40 overflow-y-auto')}>
                    {ALL_EXPERTISE.map((exp) => {
                      const isSelected = selectedExpertise.includes(exp);
                      return (
                        <button
                          key={exp}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => toggleExpertise(exp)}
                          className={chipClass(isSelected)}
                        >
                          {exp}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="mr-note" className={modalStyles.label}>
                    Internal Portfolio Head / Manager Note
                  </label>
                  <input
                    id="mr-note"
                    value={requestNote}
                    onChange={(e) => setRequestNote(e.target.value)}
                    placeholder="e.g. Founder requested intro prior to next board meeting"
                    className={modalStyles.field}
                  />
                </div>
              </div>

              <div className={modalStyles.footer}>
                <Button type="button" variant="outline" onClick={() => setRequestModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="violet">
                  Submit Request &amp; Notify
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: RESPOND & MATCH MENTOR */}
      {respondingRequest && (
        <div className={modalStyles.overlay}>
          <div role="dialog" aria-modal="true" aria-labelledby="mm-title" className={cn(modalStyles.panel, 'max-w-lg')}>
            <ModalHeader
              icon={Handshake}
              tone="emerald"
              title={<span id="mm-title">Match Mentor to Request</span>}
              subtitle={accessibleStartups.find((s) => s.id === respondingRequest.startupId)?.name}
              onClose={() => setRespondingRequest(null)}
            />

            <form onSubmit={handleConfirmMatch} className="flex min-h-0 flex-1 flex-col">
              <div className={cn(modalStyles.body, 'space-y-4')}>
                <div className="rounded-2xl border border-ink-100 bg-ink-25 p-3.5 text-[13px] leading-relaxed text-ink-700">
                  <span className="mb-1 block text-xs font-semibold text-ink-900">Challenge Request:</span>
                  {respondingRequest.challenge}
                </div>

                <div>
                  <label htmlFor="mm-mentor" className={modalStyles.label}>
                    Select Mentor from Network
                  </label>
                  <select
                    id="mm-mentor"
                    value={selectedMentorId}
                    onChange={(e) => setSelectedMentorId(e.target.value)}
                    className={modalStyles.field}
                  >
                    {mentors.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} — {m.title} ({m.expertise.slice(0, 2).join(', ')})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="mm-note" className={modalStyles.label}>
                    Response / Match Note
                  </label>
                  <textarea
                    id="mm-note"
                    value={responseNote}
                    onChange={(e) => setResponseNote(e.target.value)}
                    placeholder="e.g. Aligned on 3 initial advisory sessions focused on B2B supply contracts"
                    rows={3}
                    className={cn(modalStyles.textarea, 'resize-none')}
                  />
                </div>
              </div>

              <div className={modalStyles.footer}>
                <Button type="button" variant="outline" onClick={() => setRespondingRequest(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="emerald">
                  Confirm Match &amp; Notify Both
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: LOG MENTORING SESSION */}
      {sessionModalMatch && (
        <div className={modalStyles.overlay}>
          <div role="dialog" aria-modal="true" aria-labelledby="ls-title" className={cn(modalStyles.panel, 'max-w-md')}>
            <ModalHeader
              icon={CalendarCheck}
              tone="ocean"
              title={<span id="ls-title">Log Advisory Session</span>}
              subtitle={mentors.find((mt) => mt.id === sessionModalMatch.mentorId)?.name}
              onClose={() => setSessionModalMatch(null)}
            />

            <form onSubmit={handleLogSession} className="flex min-h-0 flex-1 flex-col">
              <div className={cn(modalStyles.body, 'space-y-4')}>
                <div>
                  <label htmlFor="ls-topic" className={modalStyles.label}>
                    Session Discussion Topic
                  </label>
                  <input
                    id="ls-topic"
                    value={sessionTopic}
                    onChange={(e) => setSessionTopic(e.target.value)}
                    placeholder="e.g. Cap table structuring & investor syndicate review"
                    className={modalStyles.field}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="ls-next" className={modalStyles.label}>
                    Agreed Next Action
                  </label>
                  <input
                    id="ls-next"
                    value={sessionNextStep}
                    onChange={(e) => setSessionNextStep(e.target.value)}
                    placeholder="e.g. Founder to share updated financial model by Friday"
                    className={modalStyles.field}
                    required
                  />
                </div>

                <div>
                  <p className={modalStyles.label}>Session Rating (1 - 5)</p>
                  <div className="grid grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((val) => (
                      <button
                        key={val}
                        type="button"
                        aria-pressed={sessionRating === val}
                        onClick={() => setSessionRating(val as 1 | 2 | 3 | 4 | 5)}
                        className={cn(chipClass(sessionRating === val), 'h-10 justify-center px-0 font-semibold tabular-nums')}
                      >
                        {val} ★
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className={modalStyles.footer}>
                <Button type="button" variant="outline" onClick={() => setSessionModalMatch(null)}>
                  Cancel
                </Button>
                <Button type="submit">Save Session</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: ADD NEW MENTOR */}
      {addMentorModalOpen && (
        <div className={modalStyles.overlay}>
          <div role="dialog" aria-modal="true" aria-labelledby="am-title" className={cn(modalStyles.panel, 'max-w-2xl')}>
            <ModalHeader
              icon={UserPlus}
              tone="violet"
              title={<span id="am-title">Add Mentor</span>}
              subtitle="Register an industry mentor or advisor into the network pool"
              onClose={() => setAddMentorModalOpen(false)}
            />

            <form onSubmit={handleCreateMentor} className="flex min-h-0 flex-1 flex-col">
              <div className={cn(modalStyles.body, 'space-y-4')}>
                {/* Row 1: Name and Title */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="am-name" className={modalStyles.label}>
                      Full Name *
                    </label>
                    <input
                      id="am-name"
                      value={mentorName}
                      onChange={(e) => setMentorName(e.target.value)}
                      placeholder="e.g. Dr. Asha Rao"
                      className={modalStyles.field}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="am-title-input" className={modalStyles.label}>
                      Professional Title *
                    </label>
                    <input
                      id="am-title-input"
                      value={mentorTitle}
                      onChange={(e) => setMentorTitle(e.target.value)}
                      placeholder="e.g. Ex-Director, HealthTech Corp | Angel Investor"
                      className={modalStyles.field}
                      required
                    />
                  </div>
                </div>

                {/* Row 2: Phone and LinkedIn */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="am-phone" className={modalStyles.label}>
                      Phone Number (Optional)
                    </label>
                    <input
                      id="am-phone"
                      value={mentorPhone}
                      onChange={(e) => setMentorPhone(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className={modalStyles.field}
                    />
                  </div>
                  <div>
                    <label htmlFor="am-linkedin" className={modalStyles.label}>
                      LinkedIn Profile (Optional)
                    </label>
                    <input
                      id="am-linkedin"
                      value={mentorLinkedin}
                      onChange={(e) => setMentorLinkedin(e.target.value)}
                      placeholder="e.g. https://linkedin.com/in/asharao"
                      className={modalStyles.field}
                    />
                  </div>
                </div>

                {/* Row 3: Geography, Availability, Max Matches */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="am-geo" className={modalStyles.label}>
                      Geography
                    </label>
                    <select
                      id="am-geo"
                      value={mentorGeography}
                      onChange={(e) => setMentorGeography(e.target.value as Mentor['geography'])}
                      className={modalStyles.field}
                    >
                      {ALL_GEOGRAPHIES.map((g) => (
                        <option key={g.value} value={g.value}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="am-availability" className={modalStyles.label}>
                      Availability
                    </label>
                    <select
                      id="am-availability"
                      value={mentorAvailability}
                      onChange={(e) => setMentorAvailability(e.target.value as Mentor['availability'])}
                      className={modalStyles.field}
                    >
                      <option value="HIGH">High (2-4 hrs/wk)</option>
                      <option value="MEDIUM">Medium (1-2 hrs/wk)</option>
                      <option value="LOW">Low (Ad-hoc / On-demand)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="am-max" className={modalStyles.label}>
                      Max Active Matches
                    </label>
                    <input
                      id="am-max"
                      type="number"
                      min={1}
                      max={20}
                      value={mentorMaxActiveMatches}
                      onChange={(e) => setMentorMaxActiveMatches(Math.max(1, parseInt(e.target.value) || 1))}
                      className={modalStyles.field}
                      required
                    />
                  </div>
                </div>

                {/* Row 4: Areas of Expertise */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <span className="text-[13px] font-medium text-ink-700">
                      Areas of Expertise * ({mentorExpertise.length} selected)
                    </span>
                    <span className="text-[11px] text-ink-400">Click to select/deselect</span>
                  </div>
                  <div className={cn(chipWell, 'max-h-40 overflow-y-auto')}>
                    {ALL_EXPERTISE.map((exp) => {
                      const isSelected = mentorExpertise.includes(exp);
                      return (
                        <button
                          key={exp}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => toggleMentorExpertise(exp)}
                          className={chipClass(isSelected)}
                        >
                          {isSelected ? '✓ ' : '+ '}{exp}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 5: Sectors */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <span className="text-[13px] font-medium text-ink-700">
                      Target Industry Sectors ({mentorSectors.length} selected)
                    </span>
                    <span className="text-[11px] text-ink-400">Click to select/deselect</span>
                  </div>
                  <div className={chipWell}>
                    {ALL_SECTORS.map((sec) => {
                      const isSelected = mentorSectors.includes(sec);
                      return (
                        <button
                          key={sec}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => toggleMentorSector(sec)}
                          className={chipClass(isSelected)}
                        >
                          {isSelected ? '✓ ' : '+ '}{sec}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 6: Stage Focus */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <span className="text-[13px] font-medium text-ink-700">
                      Stage Focus ({mentorStages.length} selected)
                    </span>
                    <span className="text-[11px] text-ink-400">Click to select/deselect</span>
                  </div>
                  <div className={chipWell}>
                    {ALL_STAGES.map((stg) => {
                      const isSelected = mentorStages.includes(stg);
                      return (
                        <button
                          key={stg}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => toggleMentorStage(stg)}
                          className={chipClass(isSelected)}
                        >
                          {isSelected ? '✓ ' : '+ '}{stg}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 7: Bio */}
                <div>
                  <label htmlFor="am-bio" className={modalStyles.label}>
                    Background &amp; Biography
                  </label>
                  <textarea
                    id="am-bio"
                    value={mentorBio}
                    onChange={(e) => setMentorBio(e.target.value)}
                    placeholder="Summarize the mentor's past achievements, executive leadership background, domain expertise, and advisory experience..."
                    rows={3}
                    className={cn(modalStyles.textarea, 'resize-none')}
                  />
                </div>
              </div>

              {/* Footer */}
              <div className={modalStyles.footer}>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddMentorModalOpen(false)}
                  disabled={isSubmittingMentor}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="violet" disabled={isSubmittingMentor}>
                  {isSubmittingMentor ? (
                    'Adding Mentor...'
                  ) : (
                    <>
                      <UserPlus />
                      <span>Save &amp; Add Mentor</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
