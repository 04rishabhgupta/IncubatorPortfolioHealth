'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/store';
import { TODAY } from '@/lib/clock';
import { Startup, Band } from '@/types';
import {
  getStartupHealth,
  getStartupRedFlags,
  getMentorSummary,
  getRecentActivity,
  StartupHealth,
  StartupRedFlag,
  MentorEvent,
  MentorEventKind,
} from '@/lib/oversight';
import { cn, plural } from '@/lib/utils';
import { BandPill, TONES, TonePill, ToneAvatar, ToneIcon, chipClass, type Tone } from '@/lib/tones';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/ui/stat-card';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Activity,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  HeartPulse,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  MessageSquare,
  ExternalLink,
  ShieldCheck,
  Filter,
} from 'lucide-react';

const BAND_RANK: Record<Band, number> = { CRITICAL: 0, AT_RISK: 1, WATCH: 2, HEALTHY: 3 };

const EVENT_STYLE: Record<MentorEventKind, { icon: typeof Clock; tone: Tone; label: string }> = {
  REQUESTED: { icon: Clock, tone: 'amber', label: 'Requested' },
  GRANTED: { icon: CheckCircle2, tone: 'emerald', label: 'Granted' },
  DECLINED: { icon: XCircle, tone: 'rose', label: 'Declined' },
  SESSION: { icon: MessageSquare, tone: 'ocean', label: 'Session' },
  CLOSED: { icon: CheckCircle2, tone: 'neutral', label: 'Closed' },
};

const selectClass =
  'h-8 rounded-full border border-ink-200 bg-surface pl-3 pr-8 text-[13px] font-medium text-ink-600 outline-none transition-[border-color,box-shadow] hover:border-ink-300 focus:border-[#457B9D] focus:shadow-[0_0_0_4px_rgb(69_123_157/0.14)]';

function fmtDate(d?: string) {
  if (!d) return '';
  const date = new Date(d);
  if (isNaN(date.getTime())) return d;
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Card title with a gradient icon chip (via Card tone) and the subtitle aligned beside it. */
function SectionTitle({ icon: Icon, title, subtitle }: { icon: typeof Clock; title: string; subtitle: string }) {
  return (
    <CardTitle>
      <Icon />
      <span className="min-w-0">
        <span className="block">{title}</span>
        <span className="mt-0.5 block font-sans text-[0.8125rem] font-normal leading-5 tracking-normal text-ink-500">{subtitle}</span>
      </span>
    </CardTitle>
  );
}

function HealthBadge({ health }: { health: StartupHealth | null }) {
  if (!health) return <span className="text-xs text-ink-400">No score</span>;
  return (
    <div className="flex items-center gap-2 whitespace-nowrap">
      <span className="text-sm font-semibold tabular-nums text-ink-900">{health.total}</span>
      <BandPill band={health.band} />
      {health.delta !== null && health.delta !== 0 && (
        <span className={cn('text-[11px] font-semibold tabular-nums', health.delta > 0 ? TONES.emerald.text : TONES.rose.text)}>
          {health.delta > 0 ? '▲' : '▼'} {Math.abs(health.delta)}
        </span>
      )}
    </div>
  );
}

// ===========================================================================
// 1. Admin Oversight — health & red flags per startup
// ===========================================================================

interface OversightRow {
  startup: Startup;
  health: StartupHealth | null;
  flags: StartupRedFlag[];
}

export function AdminOversight({ startups }: { startups: Startup[] }) {
  const { metrics, assessments, milestones, dataRequests, submissions, activityLogs } = useStore();

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [filter, setFilter] = useState<'ALL' | 'FLAGGED'>('ALL');

  const rows: OversightRow[] = useMemo(() => {
    const ruleData = { metrics, assessments, milestones, dataRequests, submissions };
    return startups
      .map((s) => ({
        startup: s,
        health: getStartupHealth(s, assessments),
        flags: getStartupRedFlags(s, ruleData, TODAY),
      }))
      .sort((a, b) => {
        // Worst health first, then most red flags
        const ra = a.health ? BAND_RANK[a.health.band] : 4;
        const rb = b.health ? BAND_RANK[b.health.band] : 4;
        if (ra !== rb) return ra - rb;
        return b.flags.length - a.flags.length;
      });
  }, [startups, metrics, assessments, milestones, dataRequests, submissions]);

  const totals = useMemo(
    () => ({
      healthy: rows.filter((r) => r.health?.band === 'HEALTHY').length,
      atRisk: rows.filter((r) => r.health && (r.health.band === 'AT_RISK' || r.health.band === 'CRITICAL')).length,
      flags: rows.reduce((n, r) => n + r.flags.length, 0),
      critical: rows.reduce((n, r) => n + r.flags.filter((f) => f.critical).length, 0),
      flaggedStartups: rows.filter((r) => r.flags.length > 0).length,
    }),
    [rows]
  );

  const visible = rows.filter((r) => (filter === 'FLAGGED' ? r.flags.length > 0 : true));
  const allOpen = visible.length > 0 && visible.every((r) => expanded[r.startup.id]);

  return (
    <Card tone="rose" className="gap-0 pb-0">
      <CardHeader className="gap-5 pb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SectionTitle icon={Activity} title="Portfolio Oversight" subtitle="Health and red flags for every startup you head." />
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'FLAGGED'] as const).map((f) => (
              <button key={f} type="button" className={chipClass(filter === f)} onClick={() => setFilter(f)}>
                {f === 'ALL' ? 'All' : 'With red flags'}
              </button>
            ))}
            <Button
              size="xs"
              variant="ghost"
              className="h-8 text-[13px] text-ink-600 hover:text-ink-900"
              onClick={() => setExpanded(allOpen ? {} : Object.fromEntries(visible.map((r) => [r.startup.id, true])))}
            >
              {allOpen ? 'Collapse all' : 'Expand all'}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            className="shadow-none"
            icon={ShieldCheck}
            title="Healthy"
            value={totals.healthy}
            valueClassName={totals.healthy ? TONES.emerald.text : undefined}
            subtitle={`of ${plural(rows.length, 'startup')}`}
          />
          <StatCard
            className="shadow-none"
            icon={HeartPulse}
            title="At risk / critical"
            value={totals.atRisk}
            valueClassName={totals.atRisk ? TONES.rose.text : undefined}
            emptyHint="No startup at risk"
          />
          <StatCard
            className="shadow-none"
            icon={AlertTriangle}
            title="Red flags"
            value={totals.flags}
            valueClassName={totals.flags ? TONES.rose.text : undefined}
            subtitle={plural(totals.flaggedStartups, 'startup')}
            emptyHint="No active red flags"
          />
          <StatCard
            className="shadow-none"
            icon={AlertTriangle}
            title="Critical flags"
            value={totals.critical}
            valueClassName={totals.critical ? TONES.rose.text : undefined}
            emptyHint="Nothing critical"
          />
        </div>
      </CardHeader>

      <CardContent className="divide-y divide-ink-50 border-t border-ink-50 p-0">
        {visible.length === 0 && (
          <EmptyState
            size="compact"
            icon={Filter}
            tone="rose"
            title="No startups match this filter"
            hint={filter === 'FLAGGED' ? 'None of your startups has an active red flag.' : undefined}
          />
        )}
        {visible.map((r) => {
          const open = !!expanded[r.startup.id];
          const activity = open ? getRecentActivity(r.startup.id, activityLogs) : [];
          return (
            <div key={r.startup.id}>
              <button
                type="button"
                onClick={() => setExpanded((e) => ({ ...e, [r.startup.id]: !open }))}
                aria-expanded={open}
                className={cn(
                  'flex w-full flex-col gap-2 px-5 py-3.5 text-left transition-colors hover:bg-[#F5F8FF] md:flex-row md:items-center md:gap-4',
                  open && 'bg-ink-25'
                )}
              >
                <div className="flex min-w-0 items-center gap-3 md:w-80">
                  <ChevronRight
                    className={cn('h-4 w-4 shrink-0 text-ink-400 transition-transform duration-200', open && 'rotate-90 text-ink-600')}
                  />
                  <ToneAvatar name={r.startup.name} square size="sm" />
                  <span className="truncate text-sm font-semibold text-ink-900">{r.startup.name}</span>
                </div>
                <div className="md:w-56">
                  <HealthBadge health={r.health} />
                </div>
                <div>
                  {r.flags.length ? (
                    <TonePill tone="rose">
                      <AlertTriangle className="h-3 w-3" aria-hidden />
                      {plural(r.flags.length, 'flag')}
                    </TonePill>
                  ) : (
                    <span className={cn('inline-flex items-center gap-1 text-xs font-semibold', TONES.emerald.text)}>
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                      No flags
                    </span>
                  )}
                </div>
              </button>

              {open && (
                <div className="grid grid-cols-1 gap-4 bg-ink-25 px-5 pb-5 pt-1 lg:grid-cols-3">
                  {/* Health */}
                  <section className="space-y-2.5 rounded-2xl border border-[var(--card-border)] bg-surface p-4">
                    <h4 className="flex items-center gap-2 text-xs font-semibold text-ink-600">
                      <span className={cn('flex h-6 w-6 items-center justify-center rounded-lg', TONES.emerald.soft)}>
                        <HeartPulse className="h-3.5 w-3.5" aria-hidden />
                      </span>
                      Startup health
                    </h4>
                    <HealthBadge health={r.health} />
                    {r.health ? (
                      <p className="text-[11px] text-ink-500">
                        Source: {r.health.source}
                        {r.health.asOf ? ` · ${r.health.asOf}` : ''}
                      </p>
                    ) : (
                      <p className="text-[11px] text-ink-500">No approved assessment or FITT 6-month review yet.</p>
                    )}
                    {r.health?.concerns && (
                      <p className={cn('rounded-xl p-2.5 text-xs leading-relaxed', TONES.amber.soft)}>
                        <b className="font-semibold">Concerns:</b> {r.health.concerns}
                      </p>
                    )}
                    {activity.length > 0 && (
                      <div className="space-y-1.5 border-t border-ink-50 pt-2.5">
                        <div className="text-[11px] font-semibold text-ink-600">Recent activity</div>
                        {activity.map((a) => (
                          <div key={a.id} className="text-[11px] leading-relaxed text-ink-700">
                            <span className="text-ink-400">{fmtDate(a.at)}</span> · {a.text}
                          </div>
                        ))}
                      </div>
                    )}
                    <Link
                      href={`/startups/${r.startup.id}`}
                      className={cn('inline-flex items-center gap-1 pt-1 text-xs font-semibold hover:underline', TONES.ocean.text)}
                    >
                      Open startup <ExternalLink className="h-3 w-3" />
                    </Link>
                  </section>

                  {/* Red flags */}
                  <section className="space-y-3 rounded-2xl border border-[var(--card-border)] bg-surface p-4 lg:col-span-2">
                    <h4 className="flex items-center gap-2 text-xs font-semibold text-ink-600">
                      <span className={cn('flex h-6 w-6 items-center justify-center rounded-lg', TONES.rose.soft)}>
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                      </span>
                      Red flags ({r.flags.length})
                    </h4>
                    {r.flags.length === 0 && (
                      <p className={cn('flex items-center gap-1.5 text-xs font-medium', TONES.emerald.text)}>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                        No active red flags.
                      </p>
                    )}
                    <ul className="grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-2">
                      {r.flags.map((f, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs">
                          <span className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', f.critical ? TONES.rose.solid : TONES.amber.solid)} />
                          <div className="min-w-0">
                            <span className="font-medium text-ink-900">{f.text}</span>
                            <span className="ml-1.5 text-[10px] font-medium text-ink-400">{f.source}</span>
                            {f.evidence && <p className="mt-0.5 line-clamp-3 text-[11px] leading-relaxed text-ink-500">{f.evidence}</p>}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

// ===========================================================================
// 2. Mentor Activity — everything that has happened in Mentor Connect
// ===========================================================================

interface FeedEvent extends MentorEvent {
  startup: Startup;
}

export function MentorActivity({ startups }: { startups: Startup[] }) {
  const { mentorRequests, mentorMatches, mentors, users } = useStore();
  const [kind, setKind] = useState<'ALL' | MentorEventKind>('ALL');
  const [startupId, setStartupId] = useState<string>('ALL');

  const { feed, totals } = useMemo(() => {
    const feed: FeedEvent[] = [];
    const totals = { pending: 0, granted: 0, declined: 0, active: 0, sessions: 0 };
    for (const s of startups) {
      const m = getMentorSummary(s.id, mentorRequests, mentorMatches, mentors, users);
      totals.pending += m.pending;
      totals.granted += m.granted;
      totals.declined += m.declined;
      totals.active += m.activeMatches;
      totals.sessions += m.sessions;
      for (const e of m.events) feed.push({ ...e, startup: s });
    }
    feed.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return { feed, totals };
  }, [startups, mentorRequests, mentorMatches, mentors, users]);

  const nothingYet = feed.length === 0 && Object.values(totals).every((n) => n === 0);

  if (nothingYet) {
    return (
      <Card tone="violet" className="gap-0">
        <CardHeader className="pb-2">
          <SectionTitle
            icon={Users}
            title="Mentor Activity"
            subtitle="Requests raised, granted matches, sessions and closures from Mentor Connect."
          />
        </CardHeader>
        <CardContent className="pb-2">
          <EmptyState
            icon={Users}
            tone="violet"
            title="No mentor activity yet"
            hint={
              startups.length === 0
                ? 'Mentor requests, matches and sessions will show up here once you have startups.'
                : `${
                    startups.length === 1
                      ? 'Your startup has no mentor requests, matches or sessions yet.'
                      : `None of your ${plural(startups.length, 'startup')} has a mentor request, match or session yet.`
                  } Requests raised in Mentor Connect will show up here.`
            }
            action={
              <Link href="/mentor-connect">
                <Button size="sm" variant="violet" className="gap-1.5">
                  Open Mentor Connect <ExternalLink className="h-3.5 w-3.5" />
                </Button>
              </Link>
            }
          />
        </CardContent>
      </Card>
    );
  }

  const visible = feed.filter(
    (e) => (kind === 'ALL' || e.kind === kind) && (startupId === 'ALL' || e.startup.id === startupId)
  );

  return (
    <Card tone="violet" className="gap-0 pb-0">
      <CardHeader className="gap-5 pb-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SectionTitle
            icon={Users}
            title="Mentor Activity"
            subtitle="Everything that has happened in Mentor Connect: requests raised, granted matches, sessions and closures."
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative">
              <select
                value={startupId}
                onChange={(e) => setStartupId(e.target.value)}
                className={cn(selectClass, 'max-w-[14rem] appearance-none truncate')}
                aria-label="Filter by startup"
              >
                <option value="ALL">All startups</option>
                {startups.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" aria-hidden />
            </div>
            <div className="relative">
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as 'ALL' | MentorEventKind)}
                className={cn(selectClass, 'appearance-none')}
                aria-label="Filter by event type"
              >
                <option value="ALL">All events</option>
                {(Object.keys(EVENT_STYLE) as MentorEventKind[]).map((k) => (
                  <option key={k} value={k}>
                    {EVENT_STYLE[k].label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" aria-hidden />
            </div>
            <Link href="/mentor-connect">
              <Button size="xs" variant="outline" className="h-8 gap-1.5 px-3 text-[13px]">
                Mentor Connect <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          <StatCard
            className="p-4 shadow-none"
            icon={Clock}
            title="Pending requests"
            value={totals.pending}
            valueClassName={totals.pending ? TONES.amber.text : undefined}
            emptyHint="Nothing waiting"
          />
          <StatCard
            className="p-4 shadow-none"
            icon={CheckCircle2}
            title="Granted"
            value={totals.granted}
            valueClassName={totals.granted ? TONES.emerald.text : undefined}
            emptyHint="None granted yet"
          />
          <StatCard
            className="p-4 shadow-none"
            icon={XCircle}
            title="Declined"
            value={totals.declined}
            valueClassName={totals.declined ? TONES.rose.text : undefined}
            emptyHint="None declined"
          />
          <StatCard
            className="p-4 shadow-none"
            icon={Users}
            title="Active mentorships"
            value={totals.active}
            valueClassName={totals.active ? TONES.violet.text : undefined}
            emptyHint="No live matches"
          />
          <StatCard
            className="p-4 shadow-none"
            icon={MessageSquare}
            title="Sessions logged"
            value={totals.sessions}
            valueClassName={totals.sessions ? TONES.violet.text : undefined}
            emptyHint="No sessions yet"
          />
        </div>
      </CardHeader>

      <CardContent className="border-t border-ink-50 p-0">
        {visible.length === 0 ? (
          feed.length === 0 ? (
            <EmptyState
              size="compact"
              icon={Users}
              tone="violet"
              title="No mentor requests or matches yet"
              hint="Activity from Mentor Connect will appear here."
            />
          ) : (
            <EmptyState size="compact" icon={Filter} tone="violet" title="No activity matches these filters" />
          )
        ) : (
          <ol className="divide-y divide-ink-50">
            {visible.map((e) => {
              const { icon: Icon, tone, label } = EVENT_STYLE[e.kind];
              return (
                <li key={`${e.startup.id}-${e.id}`} className="flex gap-3 px-5 py-3.5 transition-colors hover:bg-ink-25">
                  <ToneIcon tone={tone} icon={Icon} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <Link
                        href={`/startups/${e.startup.id}`}
                        className="text-[13px] font-semibold text-ink-900 hover:text-[var(--tint-ocean-fg)] hover:underline"
                      >
                        {e.startup.name}
                      </Link>
                      <TonePill tone={tone} className="px-2 text-[11px]">
                        {label}
                      </TonePill>
                    </div>
                    <div className="mt-0.5 text-[13px] text-ink-700">{e.title}</div>
                    {e.detail && <p className="line-clamp-2 text-xs text-ink-500">{e.detail}</p>}
                  </div>
                  <div className="whitespace-nowrap text-xs text-ink-400">{fmtDate(e.date)}</div>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
