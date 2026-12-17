'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/store';
import { Startup } from '@/types';
import { getMentorSummary, MentorEvent, MentorEventKind } from '@/lib/oversight';
import { cn, plural } from '@/lib/utils';
import { TonePill, ToneIcon, type Tone } from '@/lib/tones';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import {
  ChevronDown,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  MessageSquare,
  Filter,
} from 'lucide-react';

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

  // Mentor Connect already shows its own KPI tiles and empty states, so stay out of the way until there is activity.
  if (nothingYet) return null;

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
            subtitle="Requests raised, granted matches, sessions and closures across the startups you head."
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
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" aria-label="Mentor activity totals">
          <TonePill tone="amber" dot>{totals.pending} pending</TonePill>
          <TonePill tone="emerald" dot>{totals.granted} granted</TonePill>
          <TonePill tone="rose" dot>{totals.declined} declined</TonePill>
          <TonePill tone="violet" dot>{plural(totals.active, 'active mentorship')}</TonePill>
          <TonePill tone="ocean" dot>{plural(totals.sessions, 'session')} logged</TonePill>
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
