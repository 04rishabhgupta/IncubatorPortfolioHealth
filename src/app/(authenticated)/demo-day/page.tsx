'use client';

import { useState } from 'react';
import { useStore } from '@/store';
import { can } from '@/lib/rbac';
import { cn } from '@/lib/utils';
import { TonePill, ToneAvatar, ToneIcon, chipClass, statusTone } from '@/lib/tones';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/ui/stat-card';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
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
import { PitchConnection, PitchConnectionStatus, InvestorType } from '@/types';
import {
  Presentation,
  Briefcase,
  Calendar,
  Send,
  Plus,
  Search,
  Filter,
  ExternalLink,
  Building2,
  TrendingUp,
  Star,
  MapPin,
  Mail,
  Phone,
  Globe,
  DollarSign,
  Users,
  ArrowRight,
  CornerDownRight,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { ConnectStartupModal } from '@/components/demoday/ConnectStartupModal';
import { AddInvestorModal } from '@/components/demoday/AddInvestorModal';
import { ScheduleDemoDayModal } from '@/components/demoday/ScheduleDemoDayModal';
import { UpdatePitchConnectionModal } from '@/components/demoday/UpdatePitchConnectionModal';
import { DemoDayEventDetails } from '@/components/demoday/DemoDayEventDetails';

const PITCH_STAGE_LABEL: Record<PitchConnectionStatus, string> = {
  COMMITTED: 'Committed & Closed',
  TERM_SHEET: 'Term Sheet Offered',
  DUE_DILIGENCE: 'Due Diligence',
  PITCHED: 'Pitched',
  PITCH_SCHEDULED: 'Pitch Scheduled',
  INTRODUCED: 'Introduced',
  PASSED: 'Passed',
};

/** Count bubble inside a tab trigger; flips to white-on-gradient when its tab is active. */
function TabCount({ n }: { n: number }) {
  return (
    <span className="min-w-5 rounded-full bg-[#F2F4F7] px-1.5 py-px text-center text-[11px] font-semibold tabular-nums text-[#475467] group-data-active/tab:bg-white/20 group-data-active/tab:text-white">
      {n}
    </span>
  );
}

/** Small uppercase-free label above a group of tags inside a card. */
function TagLabel({ children }: { children: React.ReactNode }) {
  return <span className="text-[11px] font-semibold text-[#667085]">{children}</span>;
}

const pillTag = 'rounded-full bg-[#F2F4F7] px-2 py-0.5 text-[11px] font-medium text-[#344054]';
const cardShell =
  'relative flex flex-col overflow-hidden rounded-[var(--card-radius)] border border-[var(--card-border)] bg-white p-5 shadow-[var(--shadow-card)] transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]';

export default function DemoDayPage() {
  const { currentUser, startups, investors, demoDays, pitchConnections, users } = useStore();
  const [detailsEventId, setDetailsEventId] = useState<string | null>(null);
  const detailsEvent = demoDays.find((d) => d.id === detailsEventId) ?? null;

  const [activeTab, setActiveTab] = useState<'pipeline' | 'events' | 'investors'>('pipeline');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  // Modal States
  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [preselectedStartupId, setPreselectedStartupId] = useState<string | undefined>(undefined);
  const [preselectedInvestorId, setPreselectedInvestorId] = useState<string | undefined>(undefined);
  const [preselectedDemoDayId, setPreselectedDemoDayId] = useState<string | undefined>(undefined);

  const [addInvestorModalOpen, setAddInvestorModalOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [selectedConnection, setSelectedConnection] = useState<PitchConnection | null>(null);

  if (!currentUser) return null;

  const canManage = can(currentUser, 'manage_investor');

  // Compute Stats
  const activePitches = pitchConnections.filter((p) => p.status !== 'PASSED').length;
  const inTermSheetOrCommitted = pitchConnections.filter(
    (p) => p.status === 'TERM_SHEET' || p.status === 'COMMITTED'
  ).length;
  const upcomingDemoDays = demoDays.filter((d) => d.status === 'UPCOMING' || d.status === 'LIVE').length;
  const totalInvestors = investors.length;

  // Filtered Connections
  const filteredConnections = pitchConnections.filter((conn) => {
    const startup = startups.find((s) => s.id === conn.startupId);
    const investor = investors.find((i) => i.id === conn.investorId);

    const matchesSearch =
      (startup?.name.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
      (investor?.firm.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
      (investor?.name.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
      (conn.notes.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);

    const matchesStatus = statusFilter === 'ALL' || conn.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Filtered Investors
  const filteredInvestors = investors.filter((inv) => {
    const matchesSearch =
      inv.firm.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.thesis.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.sectors.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesType = typeFilter === 'ALL' || inv.type === typeFilter;

    return matchesSearch && matchesType;
  });

  const getStatusBadge = (status: PitchConnectionStatus) => {
    const label = PITCH_STAGE_LABEL[status];
    if (!label) return <TonePill tone="neutral">{status}</TonePill>;
    if (status === 'COMMITTED') {
      // Closed deals get the solid treatment so they stand out from "Term Sheet Offered".
      return (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--tint-emerald-fg)] px-2.5 py-0.5 text-xs font-semibold text-white">
          <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden />
          {label}
        </span>
      );
    }
    return (
      <TonePill tone={statusTone(status)} dot>
        {label}
      </TonePill>
    );
  };

  const getInvestorTypeLabel = (type: InvestorType) => {
    switch (type) {
      case 'VC_FUND':
        return 'VC Fund';
      case 'ANGEL_NETWORK':
        return 'Angel Syndicate';
      case 'FAMILY_OFFICE':
        return 'Family Office';
      case 'CORPORATE_VC':
        return 'Corporate VC';
      case 'MICRO_VC':
        return 'Micro VC';
      default:
        return type;
    }
  };

  const openConnectForInvestor = (invId: string) => {
    setPreselectedInvestorId(invId);
    setPreselectedStartupId(undefined);
    setPreselectedDemoDayId(undefined);
    setConnectModalOpen(true);
  };

  const openConnectForEvent = (eventId: string) => {
    setPreselectedDemoDayId(eventId);
    setPreselectedInvestorId(undefined);
    setPreselectedStartupId(undefined);
    setConnectModalOpen(true);
  };

  // Same as the header CTA: a fresh connection with nothing preselected.
  const openConnectFresh = () => {
    setPreselectedStartupId(undefined);
    setPreselectedInvestorId(undefined);
    setPreselectedDemoDayId(undefined);
    setConnectModalOpen(true);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in-50 duration-200">
      <PageHeader
        title="Demo Day & Pitching"
        subtitle="Connect cohort startups with venture capital, angel syndicates and institutional funds. Track pitch pipelines, due diligence and scheduled demo days."
        actions={
          <>
            {canManage && (
              <>
                <Button variant="outline" onClick={() => setAddInvestorModalOpen(true)}>
                  <Plus />
                  Add Investor / VC
                </Button>
                <Button variant="outline" onClick={() => setScheduleModalOpen(true)}>
                  <Calendar />
                  Schedule Demo Day
                </Button>
              </>
            )}
            <Button variant="amber" onClick={openConnectFresh}>
              <Send />
              Connect Startup to VC
            </Button>
          </>
        }
      />

      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          tone="ocean"
          title="Active Pitch Tracks"
          value={activePitches}
          subtitle="Ventures actively pitching investors"
          icon={TrendingUp}
          emptyHint="No pitches in progress"
          emptyAction={{ label: 'Connect a startup', onClick: openConnectFresh }}
        />
        <StatCard
          tone="violet"
          title="Investor Directory"
          value={totalInvestors}
          subtitle="VC funds, syndicates & family offices"
          icon={Briefcase}
          emptyHint="Directory is empty"
          emptyAction={canManage ? { label: 'Add an investor', onClick: () => setAddInvestorModalOpen(true) } : undefined}
        />
        <StatCard
          tone="amber"
          title="Upcoming Demo Days"
          value={upcomingDemoDays}
          subtitle="Scheduled showcase events"
          icon={Calendar}
          emptyHint="Nothing scheduled"
          emptyAction={canManage ? { label: 'Schedule one', onClick: () => setScheduleModalOpen(true) } : undefined}
        />
        <StatCard
          tone="emerald"
          title="Term Sheet / Committed"
          value={inTermSheetOrCommitted}
          subtitle="Advanced funding conversions"
          icon={DollarSign}
          emptyHint="No commitments yet"
        />
      </div>

      {/* Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'pipeline' | 'events' | 'investors')} className="space-y-5">
        <div className="flex flex-col items-start justify-between gap-3 lg:flex-row lg:items-center">
          <TabsList>
            <TabsTrigger value="pipeline" className="group/tab">
              <TrendingUp />
              Pitch Pipeline &amp; Introductions
              {pitchConnections.length > 0 && <TabCount n={pitchConnections.length} />}
            </TabsTrigger>
            <TabsTrigger value="events" className="group/tab">
              <Presentation />
              Demo Day Events
              {demoDays.length > 0 && <TabCount n={demoDays.length} />}
            </TabsTrigger>
            <TabsTrigger value="investors" className="group/tab">
              <Briefcase />
              Investor &amp; VC Directory
              {investors.length > 0 && <TabCount n={investors.length} />}
            </TabsTrigger>
          </TabsList>

          {/* Quick Search Input */}
          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A2B3]" aria-hidden />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search startup, VC, or thesis..."
              aria-label="Search startup, VC, or thesis"
              className="pl-10"
            />
          </div>
        </div>

        {/* TAB 1: PITCH PIPELINE */}
        <TabsContent value="pipeline" className="space-y-4">
          {/* Status Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#667085]">
              <Filter className="h-3.5 w-3.5" aria-hidden /> Filter by Stage:
            </span>
            {[
              { id: 'ALL', label: 'All Connections' },
              { id: 'INTRODUCED', label: 'Introduced' },
              { id: 'PITCH_SCHEDULED', label: 'Pitch Scheduled' },
              { id: 'PITCHED', label: 'Pitched' },
              { id: 'DUE_DILIGENCE', label: 'Due Diligence' },
              { id: 'TERM_SHEET', label: 'Term Sheet' },
              { id: 'COMMITTED', label: 'Committed' },
              { id: 'PASSED', label: 'Passed' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={statusFilter === f.id}
                onClick={() => setStatusFilter(f.id)}
                className={chipClass(statusFilter === f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredConnections.length === 0 ? (
            <EmptyState
              framed
              tone="amber"
              icon={Presentation}
              title="No Pitch Connections Found"
              hint={
                searchQuery || statusFilter !== 'ALL'
                  ? 'No connections match the selected filters. Try clearing filters or search query.'
                  : 'Introduce cohort startups to angel networks and venture funds to build the institutional funding pipeline.'
              }
              action={
                <>
                  <Button
                    variant="amber"
                    onClick={() => {
                      setPreselectedStartupId(undefined);
                      setPreselectedInvestorId(undefined);
                      setConnectModalOpen(true);
                    }}
                  >
                    <Send />
                    Connect Startup to VC
                  </Button>
                  {investors.length === 0 && (
                    <Button variant="outline" onClick={() => setAddInvestorModalOpen(true)}>
                      <Plus />
                      Add First Investor
                    </Button>
                  )}
                </>
              }
            />
          ) : (
            <Card tone="amber">
              <CardHeader>
                <CardTitle>
                  <TrendingUp />
                  Pitch Pipeline &amp; Introductions
                </CardTitle>
                <CardDescription className="sm:pl-12">
                  Every startup-to-investor introduction and the stage it has reached.
                </CardDescription>
                <CardAction className="hidden self-center sm:block">
                  <TonePill tone="neutral" className="font-medium tabular-nums">
                    {filteredConnections.length} of {pitchConnections.length} connections
                  </TonePill>
                </CardAction>
              </CardHeader>
              <CardContent className="px-3">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Startup</TableHead>
                      <TableHead>Investor / Fund</TableHead>
                      <TableHead>Round &amp; Ask</TableHead>
                      <TableHead>Pipeline Status</TableHead>
                      <TableHead>Interest &amp; Rating</TableHead>
                      <TableHead>Next Step / Notes</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredConnections.map((conn) => {
                      const startup = startups.find((s) => s.id === conn.startupId);
                      const investor = investors.find((i) => i.id === conn.investorId);
                      const introducer = users.find((u) => u.id === conn.connectedBy);
                      const demoDay = demoDays.find((d) => d.id === conn.demoDayId);

                      return (
                        <TableRow key={conn.id}>
                          <TableCell className="min-w-[220px] whitespace-normal align-top">
                            <div className="flex items-start gap-3">
                              <ToneAvatar name={startup?.name || 'Unknown Startup'} size="sm" square />
                              <div className="min-w-0 space-y-0.5">
                                <Link
                                  href={`/startups/${conn.startupId}`}
                                  className="group/link flex items-center gap-1 font-medium text-[#101828] hover:text-[var(--tint-ocean-fg)] hover:underline"
                                >
                                  {startup?.name || 'Unknown Startup'}
                                  <ExternalLink className="h-3 w-3 text-[#98A2B3]" />
                                </Link>
                                <div className="flex items-center gap-1.5 text-xs text-[#667085]">
                                  <span>{startup?.sector.replace('_', ' ') || 'DeepTech'}</span>
                                  <span className="text-[#D0D5DD]">•</span>
                                  <span>{startup?.stage.replace('_', ' ') || 'Seed'}</span>
                                </div>
                                {demoDay && (
                                  <TonePill tone="amber" className="mt-1 gap-1 px-2 text-[11px] font-medium">
                                    <Calendar className="h-3 w-3" aria-hidden />
                                    {demoDay.title}
                                  </TonePill>
                                )}
                              </div>
                            </div>
                          </TableCell>

                          <TableCell className="align-top">
                            <div className="space-y-0.5">
                              <div className="font-medium text-[#101828]">{investor?.firm || 'Unknown Firm'}</div>
                              <div className="text-xs text-[#475467]">
                                {investor?.name} ({investor?.title || 'Partner'})
                              </div>
                              <div className="text-xs text-[#98A2B3]">
                                {investor ? getInvestorTypeLabel(investor.type) : 'VC'} • {investor?.ticketSize}
                              </div>
                            </div>
                          </TableCell>

                          <TableCell className="align-top">
                            <div className="space-y-0.5">
                              <div className="font-medium text-[#101828]">{conn.round}</div>
                              <div className="text-[13px] font-semibold tabular-nums text-[var(--tint-emerald-fg)]">{conn.askAmount}</div>
                            </div>
                          </TableCell>

                          <TableCell className="align-top">
                            <div className="space-y-1">
                              {getStatusBadge(conn.status)}
                              <div className="text-xs text-[#98A2B3]">Updated: {conn.updatedAt}</div>
                            </div>
                          </TableCell>

                          <TableCell className="align-top">
                            <div className="space-y-1">
                              {conn.rating ? (
                                <div className="flex items-center gap-0.5" aria-label={`${conn.rating} of 5`}>
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <Star
                                      key={s}
                                      className={cn(
                                        'h-3.5 w-3.5',
                                        s <= conn.rating! ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#E4E7EC]',
                                      )}
                                    />
                                  ))}
                                </div>
                              ) : (
                                <span className="text-xs italic text-[#98A2B3]">Pending pitch</span>
                              )}
                              <div className="text-xs text-[#667085]">By {introducer?.label || 'Incubator Staff'}</div>
                            </div>
                          </TableCell>

                          <TableCell className="min-w-[220px] max-w-xs whitespace-normal align-top">
                            <div className="space-y-1">
                              {conn.nextAction && (
                                <div className="flex items-start gap-1.5 text-[13px] font-medium text-[#101828]">
                                  <CornerDownRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--tint-ocean-fg)]" aria-hidden />
                                  <span>{conn.nextAction}</span>
                                </div>
                              )}
                              {conn.notes ? (
                                <p className="line-clamp-2 text-xs text-[#667085]">{conn.notes}</p>
                              ) : (
                                <span className="text-xs italic text-[#98A2B3]">No notes</span>
                              )}
                            </div>
                          </TableCell>

                          <TableCell className="text-right align-top">
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => {
                                setSelectedConnection(conn);
                                setUpdateModalOpen(true);
                              }}
                            >
                              Update Progress
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* TAB 2: DEMO DAY EVENTS */}
        <TabsContent value="events" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <ToneIcon tone="amber" icon={Presentation} gradient />
              <div>
                <h2 className="font-heading text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#101828]">
                  Scheduled Demo Day Showcases
                </h2>
                <p className="text-[13px] text-[#667085]">
                  Incubator-curated pitch days connecting startups with participating investors
                </p>
              </div>
            </div>
            {canManage && (
              <Button variant="outline" onClick={() => setScheduleModalOpen(true)}>
                <Plus />
                Schedule New Event
              </Button>
            )}
          </div>

          {demoDays.length === 0 ? (
            <EmptyState
              framed
              tone="amber"
              icon={Calendar}
              title="No Demo Days Scheduled"
              hint="Organize an annual or quarterly cohort showcase. Select participating ventures and invite investors from the directory."
              action={
                canManage && (
                  <Button variant="amber" onClick={() => setScheduleModalOpen(true)}>
                    <Calendar />
                    Schedule First Demo Day
                  </Button>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {demoDays.map((event) => {
                const participatingStartups = startups.filter((s) => event.startupIds.includes(s.id));
                const participatingInvestors = investors.filter((i) => event.investorIds.includes(i.id));
                const lineup = event.pitchLineup?.length ? event.pitchLineup : participatingStartups.map((s) => s.name);
                const investorCount = event.attendingInvestors ?? participatingInvestors.length;

                return (
                  <div
                    key={event.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setDetailsEventId(event.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setDetailsEventId(event.id);
                      }
                    }}
                    className={cn(
                      cardShell,
                      'cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-[rgb(69_123_157/0.18)]',
                    )}
                  >
                    <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-[image:var(--grad-amber)]" />
                    <div className="flex items-start justify-between gap-3">
                      <ToneAvatar name={event.title} tone="amber" size="lg" square />
                      <div className="flex min-w-0 flex-col items-end gap-1 text-right">
                        <TonePill tone={statusTone(event.status)} dot className="capitalize">
                          {event.status.toLowerCase()}
                        </TonePill>
                        <span className="max-w-full truncate text-[11px] text-[#98A2B3]">Cohort: {event.cohort}</span>
                      </div>
                    </div>

                    <h3 className="mt-3 font-heading text-base font-semibold leading-snug tracking-[-0.015em] text-[#101828]">
                      {event.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#667085]">{event.description}</p>

                    <div className="mt-4 space-y-2 border-t border-[#F0F2F5] pt-3 text-xs text-[#475467]">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--tint-amber-fg)]" aria-hidden />
                        <span className="font-semibold text-[#101828]">{event.date}</span>
                        {event.time && <span className="text-[#667085]">• {event.time}</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--tint-amber-fg)]" aria-hidden />
                        <span className="truncate">{event.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-[var(--tint-ocean-fg)]" aria-hidden />
                        <span>{lineup.length} Pitching Startups</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 shrink-0 text-[var(--tint-violet-fg)]" aria-hidden />
                        <span>{investorCount} Attending Investors</span>
                      </div>
                    </div>

                    {/* Startups Lineup Preview */}
                    {lineup.length > 0 && (
                      <div className="mt-3 space-y-1.5">
                        <TagLabel>Pitch Lineup:</TagLabel>
                        <div className="flex flex-wrap gap-1">
                          {lineup.slice(0, 4).map((name) => (
                            <span key={name} className={pillTag}>
                              {name}
                            </span>
                          ))}
                          {lineup.length > 4 && (
                            <span className="rounded-full border border-[#E4E7EC] bg-white px-2 py-0.5 text-[11px] font-medium text-[#667085]">
                              +{lineup.length - 4} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {event.agenda && event.agenda.length > 0 && (
                      <p className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--tint-ocean-fg)]">
                        View Day 1 &amp; Day 2 pitch details <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                      </p>
                    )}

                    <div className="mt-auto pt-4">
                      <div className="border-t border-[#F0F2F5] pt-3">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            openConnectForEvent(event.id);
                          }}
                          className="w-full"
                        >
                          <Send />
                          Introduce Pitch to Event
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* TAB 3: INVESTOR & VC DIRECTORY */}
        <TabsContent value="investors" className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            {/* Entity Type Filter */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#667085]">
                <Filter className="h-3.5 w-3.5" aria-hidden /> Entity Type:
              </span>
              {[
                { id: 'ALL', label: 'All' },
                { id: 'VC_FUND', label: 'VC Funds' },
                { id: 'ANGEL_NETWORK', label: 'Angel Networks' },
                { id: 'FAMILY_OFFICE', label: 'Family Offices' },
                { id: 'CORPORATE_VC', label: 'Corporate VC' },
                { id: 'MICRO_VC', label: 'Micro VCs' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={typeFilter === f.id}
                  onClick={() => setTypeFilter(f.id)}
                  className={chipClass(typeFilter === f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {canManage && (
              <Button variant="outline" onClick={() => setAddInvestorModalOpen(true)} className="shrink-0">
                <Plus />
                Add Investor / VC
              </Button>
            )}
          </div>

          {filteredInvestors.length === 0 ? (
            <EmptyState
              framed
              tone="violet"
              icon={Briefcase}
              title="No Investors Found"
              hint={
                searchQuery || typeFilter !== 'ALL'
                  ? 'No investors match your search criteria. Try clearing search filters.'
                  : 'Start building your investor directory by adding institutional venture capital funds, angel networks, and family offices.'
              }
              action={
                canManage && (
                  <Button variant="amber" onClick={() => setAddInvestorModalOpen(true)}>
                    <Plus />
                    Add First Investor
                  </Button>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredInvestors.map((inv) => (
                <div key={inv.id} className={cardShell}>
                  <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-[image:var(--grad-violet)]" />
                  <div className="flex items-start gap-3">
                    <ToneAvatar name={inv.firm} size="lg" square />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-heading text-[15px] font-semibold tracking-[-0.01em] text-[#101828]">{inv.firm}</h3>
                      <p className="mt-0.5 truncate text-xs text-[#475467]">
                        <span className="font-medium">{inv.name}</span>
                        <span className="text-[#98A2B3]"> • {inv.title}</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <TonePill tone="violet">{getInvestorTypeLabel(inv.type)}</TonePill>
                    <TonePill tone="emerald" className="tabular-nums">
                      {inv.ticketSize}
                    </TonePill>
                  </div>

                  <div className="mt-3 space-y-3 text-xs">
                    {/* Investment Thesis */}
                    {inv.thesis && (
                      <p className="line-clamp-2 rounded-xl border border-[#F0F2F5] bg-[#F9FAFB] p-2.5 italic leading-relaxed text-[#475467]">
                        &ldquo;{inv.thesis}&rdquo;
                      </p>
                    )}

                    {/* Sectors */}
                    <div className="space-y-1">
                      <TagLabel>Sectors:</TagLabel>
                      <div className="flex flex-wrap gap-1">
                        {inv.sectors.slice(0, 3).map((s) => (
                          <TonePill key={s} tone="ocean" className="px-2 text-[11px] font-medium">
                            {s}
                          </TonePill>
                        ))}
                        {inv.sectors.length > 3 && (
                          <span className="rounded-full border border-[#E4E7EC] bg-white px-2 py-0.5 text-[11px] font-medium text-[#667085]">
                            +{inv.sectors.length - 3}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Stages */}
                    <div className="space-y-1">
                      <TagLabel>Stages:</TagLabel>
                      <div className="flex flex-wrap gap-1">
                        {inv.stages.map((stg) => (
                          <span key={stg} className={pillTag}>
                            {stg}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Contacts */}
                    <div className="flex flex-wrap items-center gap-3 border-t border-[#F0F2F5] pt-3 text-xs text-[#667085]">
                      {inv.email && (
                        <a href={`mailto:${inv.email}`} className="flex items-center gap-1 hover:text-[var(--tint-ocean-fg)]">
                          <Mail className="h-3.5 w-3.5" /> Email
                        </a>
                      )}
                      {inv.phone && (
                        <a href={`tel:${inv.phone}`} className="flex items-center gap-1 hover:text-[var(--tint-ocean-fg)]">
                          <Phone className="h-3.5 w-3.5" /> Call
                        </a>
                      )}
                      {inv.website && (
                        <a href={inv.website} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-[var(--tint-ocean-fg)]">
                          <Globe className="h-3.5 w-3.5" /> Web
                        </a>
                      )}
                      {inv.linkedin && (
                        <a href={inv.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-[var(--tint-ocean-fg)]">
                          <ExternalLink className="h-3.5 w-3.5" /> LinkedIn
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="mt-auto pt-4">
                    <Button size="sm" variant="outline" onClick={() => openConnectForInvestor(inv.id)} className="w-full min-w-0">
                      <Send />
                      <span className="truncate">Pitch a Startup to {inv.firm}</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <ConnectStartupModal
        isOpen={connectModalOpen}
        onClose={() => setConnectModalOpen(false)}
        preselectedStartupId={preselectedStartupId}
        preselectedInvestorId={preselectedInvestorId}
        preselectedDemoDayId={preselectedDemoDayId}
      />

      <AddInvestorModal
        isOpen={addInvestorModalOpen}
        onClose={() => setAddInvestorModalOpen(false)}
      />

      <DemoDayEventDetails event={detailsEvent} onClose={() => setDetailsEventId(null)} />

      <ScheduleDemoDayModal
        isOpen={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
      />

      <UpdatePitchConnectionModal
        connection={selectedConnection}
        isOpen={updateModalOpen}
        onClose={() => {
          setUpdateModalOpen(false);
          setSelectedConnection(null);
        }}
      />
    </div>
  );
}
