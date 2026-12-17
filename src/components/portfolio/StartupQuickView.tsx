'use client';

import Link from 'next/link';
import { AlertTriangle, CalendarClock, Download, ExternalLink, FileText, Flag, Milestone, Pencil, Pin, PinOff, Send, Users } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { RunwayBadge } from '@/components/ui/runway-badge';
import { ToneAvatar, TonePill, TONES } from '@/lib/tones';
import { cn, formatINR, plural } from '@/lib/utils';
import { prettyEnum, type PortfolioItem } from '@/lib/portfolioRows';
import { TrendCell } from '@/app/(authenticated)/portfolio/columns';
import { HealthInline, InvestibilityInline, Owners } from './PortfolioBits';
import type { StartupActions } from './RowActionsMenu';

function Section({ icon: Icon, title, children }: { icon: typeof Flag; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2.5">
      <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-ink-500">
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {title}
      </h3>
      {children}
    </section>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-ink-100 bg-ink-25 px-3 py-2.5">
      <div className="text-[11px] font-medium text-ink-500">{label}</div>
      <div className="mt-1 text-sm">{children}</div>
    </div>
  );
}

const SOURCE_TONE: Record<string, 'violet' | 'rose' | 'amber' | 'ocean'> = {
  'AI Analysis': 'violet',
  'FITT Check-in': 'rose',
  'Needs Attention': 'amber',
  'Portfolio Rule': 'ocean',
};

/** Slide-over summary of one startup, so the directory can be triaged without leaving the page. */
export function StartupQuickView({
  item,
  open,
  onOpenChange,
  actions,
}: {
  item: PortfolioItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actions: StartupActions;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 overflow-hidden bg-surface p-0 sm:max-w-[460px]">
        {item && <QuickViewBody item={item} actions={actions} />}
      </SheetContent>
    </Sheet>
  );
}

function QuickViewBody({ item, actions }: { item: PortfolioItem; actions: StartupActions }) {
  const s = item.startup;
  const pinned = actions.isPinned(s.id);
  const flags = [...item.flags].sort((a, b) => Number(b.critical) - Number(a.critical));

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-ink-100 px-6 pb-5 pt-6 pr-14">
        <div className="flex items-start gap-3">
          <ToneAvatar name={s.name} square className="h-12 w-12 text-sm" />
          <div className="min-w-0">
            <SheetTitle className="text-ink-900">{s.name}</SheetTitle>
            <SheetDescription className="mt-0.5 line-clamp-2 text-ink-500">{s.oneLiner}</SheetDescription>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <TonePill tone="neutral">{prettyEnum(s.sector)}</TonePill>
              <TonePill tone="neutral">{prettyEnum(s.stage)}</TonePill>
              <TonePill tone="ocean">TRL {s.trl}</TonePill>
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link href={`/startups/${s.id}`}>
            <Button size="sm" className="gap-1.5">
              Open full page <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </Button>
          </Link>
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => actions.onTogglePin(s)} aria-pressed={pinned}>
            {pinned ? <PinOff className="h-3.5 w-3.5" aria-hidden /> : <Pin className="h-3.5 w-3.5" aria-hidden />}
            {pinned ? 'Unpin' : 'Pin'}
          </Button>
        </div>
      </header>

      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
        <Section icon={FileText} title="Key numbers">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Health">
              <HealthInline health={item.health} />
            </Stat>
            <Stat label="Investibility">
              <InvestibilityInline inv={item.investibility} />
            </Stat>
            <Stat label="Runway">
              <RunwayBadge info={item.runway} />
            </Stat>
            <Stat label="Cash on hand">
              <span className="font-semibold tabular-nums text-ink-900">{item.runway.reason === 'no-data' ? '—' : formatINR(item.cash)}</span>
            </Stat>
            <Stat label="Net burn / month">
              <span className="font-semibold tabular-nums text-ink-900">{item.burn ? formatINR(item.burn) : '—'}</span>
            </Stat>
            <Stat label="Revenue / month">
              {item.revenue > 0 ? (
                <span className={cn('font-semibold tabular-nums', TONES.emerald.text)}>{formatINR(item.revenue)}</span>
              ) : (
                <span className="text-ink-500">Pre-revenue</span>
              )}
            </Stat>
          </div>
          <div className="rounded-xl border border-ink-100 px-3 py-2.5">
            <div className="mb-1.5 text-[11px] font-medium text-ink-500">Last 6 months</div>
            <TrendCell startupId={s.id} />
          </div>
        </Section>

        <Section icon={Flag} title={`Red flags (${flags.length})`}>
          {flags.length === 0 ? (
            <p className="text-sm text-ink-500">No red flags.</p>
          ) : (
            <ul className="space-y-2">
              {flags.map((f, idx) => (
                <li key={idx} className={cn('rounded-xl border px-3 py-2.5', f.critical ? 'border-[var(--tint-rose-ring)] bg-[var(--tint-rose-bg)]' : 'border-ink-100 bg-ink-25')}>
                  <div className="flex items-start gap-2">
                    <AlertTriangle className={cn('mt-0.5 h-3.5 w-3.5 shrink-0', f.critical ? 'text-[var(--tint-rose-fg)]' : 'text-[var(--tint-amber-fg)]')} aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium leading-snug text-ink-900">{f.text}</p>
                      {f.evidence && <p className="mt-1 text-xs leading-snug text-ink-500">{f.evidence}</p>}
                      <div className="mt-1.5 flex items-center gap-1.5">
                        {f.critical && (
                          <TonePill tone="rose" dot>
                            Critical
                          </TonePill>
                        )}
                        <TonePill tone={SOURCE_TONE[f.source] ?? 'neutral'}>{f.source}</TonePill>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section icon={Milestone} title="Milestones">
          <p className="text-sm text-ink-700">
            {item.milestones.total ? (
              <>
                <b className="font-semibold tabular-nums text-ink-900">
                  {item.milestones.done}/{item.milestones.total}
                </b>{' '}
                done
                {item.milestones.overdue > 0 && <span className={cn('ml-2 font-semibold', TONES.rose.text)}>{item.milestones.overdue} overdue</span>}
              </>
            ) : (
              <span className="text-ink-500">No milestones recorded.</span>
            )}
          </p>
        </Section>

        <Section icon={CalendarClock} title="Activity">
          <ul className="space-y-1.5 text-sm text-ink-700">
            <li>
              Last founder update:{' '}
              <b className="font-semibold text-ink-900">
                {item.lastUpdateDays === null ? 'none accepted yet' : item.lastUpdateDays === 0 ? 'today' : `${plural(item.lastUpdateDays, 'day')} ago`}
              </b>
            </li>
            <li>
              Open data requests: <b className="font-semibold tabular-nums text-ink-900">{item.openRequests}</b>
            </li>
            <li>
              Active mentors: <b className="font-semibold tabular-nums text-ink-900">{item.activeMentors}</b>
            </li>
          </ul>
        </Section>

        <Section icon={Users} title="Team">
          <Owners headId={s.managerId} managerId={s.associateId} showHead />
        </Section>
      </div>

      <footer className="flex items-center gap-2 border-t border-ink-100 px-6 py-4">
        {actions.onEdit && actions.canEdit(s) && (
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => actions.onEdit?.(s)}>
            <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
          </Button>
        )}
        <Button size="sm" variant="outline" className="gap-1.5" onClick={() => actions.onExport(s)}>
          <Download className="h-3.5 w-3.5" aria-hidden /> Export
        </Button>
        {actions.onPitch && actions.canPitch(s) && (
          <Button size="sm" variant="amber" className="ml-auto gap-1.5" onClick={() => actions.onPitch?.(s)}>
            <Send className="h-3.5 w-3.5" aria-hidden /> Pitch to VC
          </Button>
        )}
      </footer>
    </div>
  );
}
