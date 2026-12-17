'use client';

import Link from 'next/link';
import { Pin } from 'lucide-react';
import { useStore } from '@/store';
import { cn } from '@/lib/utils';
import { BandPill, TONES, TonePill, ToneAvatar, scoreTone } from '@/lib/tones';
import type { StartupHealth } from '@/lib/oversight';
import { prettyEnum, roleInitials, type PortfolioItem } from '@/lib/portfolioRows';

/** Score, band pill and change since the previous assessment; "No score" when unassessed. */
export function HealthInline({ health, compact = false }: { health: StartupHealth | null; compact?: boolean }) {
  if (!health) return <span className="text-sm text-ink-400">No score</span>;
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <span className="w-6 font-semibold tabular-nums text-ink-900">{health.total}</span>
      <BandPill band={health.band} />
      {!compact && health.delta !== null && health.delta !== 0 && (
        <span className={cn('text-xs font-semibold tabular-nums', health.delta > 0 ? TONES.emerald.text : TONES.rose.text)}>
          {health.delta > 0 ? '+' : '−'}
          {Math.abs(health.delta)}
        </span>
      )}
    </span>
  );
}

/** Critical / other red-flag counts from the page's single flag source. */
export function FlagCounts({ item }: { item: PortfolioItem }) {
  const total = item.flags.length;
  if (!total) return <span className="text-sm text-ink-400">None</span>;
  const other = total - item.criticalFlags;
  return (
    <span className="flex flex-wrap items-center gap-1" title={item.flags.map((f) => `${f.critical ? '[critical] ' : ''}${f.text}`).join('\n')}>
      {item.criticalFlags > 0 && (
        <TonePill tone="rose" dot>
          {item.criticalFlags} critical
        </TonePill>
      )}
      {other > 0 && <TonePill tone="amber">{other} other</TonePill>}
    </span>
  );
}

export function InvestibilityInline({ inv }: { inv: PortfolioItem['investibility'] }) {
  if (!inv) return <span className="text-sm text-ink-400">—</span>;
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <span className="font-semibold tabular-nums text-ink-900">{inv.total}</span>
      <TonePill tone="violet">Grade {inv.grade}</TonePill>
    </span>
  );
}

/** Stacked avatars for the portfolio head and manager, with names in the tooltip. */
export function Owners({ headId, managerId, showHead, compact = false }: { headId?: string; managerId?: string | null; showHead: boolean; compact?: boolean }) {
  const users = useStore((s) => s.users);
  const head = showHead ? users.find((u) => u.id === headId) : undefined;
  const manager = managerId ? users.find((u) => u.id === managerId) : undefined;
  const people = [head && { u: head, role: 'Portfolio head' }, manager && { u: manager, role: 'Portfolio manager' }].filter(Boolean) as {
    u: { id: string; label: string };
    role: string;
  }[];
  if (!people.length) return <span className="text-sm text-ink-400">Unassigned</span>;
  return (
    <span className="flex min-w-0 items-center gap-2" aria-label={people.map((p) => `${p.role}: ${p.u.label}`).join(', ')}>
      <span className="flex shrink-0 -space-x-1.5">
        {people.map((p) => (
          <span key={p.u.id} title={`${p.role}: ${p.u.label}`} className="rounded-full ring-2 ring-[var(--color-surface)]">
            <ToneAvatar name={p.u.label} initials={roleInitials(p.u.label)} size="sm" />
          </span>
        ))}
      </span>
      {compact && !manager && (
        <span
          title="No portfolio manager assigned yet"
          className="-ml-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-dashed border-ink-300 bg-surface text-[10px] font-semibold text-ink-400 ring-2 ring-[var(--color-surface)]"
        >
          PM
        </span>
      )}
      {!compact && people.length === 1 && (
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-sm text-ink-700">{people[0].u.label}</span>
          {!manager && showHead && <span className="block truncate text-xs text-ink-400">No manager yet</span>}
        </span>
      )}
    </span>
  );
}

/** Avatar + name (links to the full page) + sector · stage · TRL. */
export function StartupIdentity({ item, pinned, size = 'md' }: { item: PortfolioItem; pinned?: boolean; size?: 'md' | 'lg' }) {
  const s = item.startup;
  return (
    <span className="flex min-w-0 items-center gap-3">
      <ToneAvatar name={s.name} square className={cn(size === 'lg' ? 'h-11 w-11 text-sm' : 'h-10 w-10 text-[13px]', 'shadow-[0_6px_14px_-8px_rgb(16_24_40/0.45)]')} />
      <span className="min-w-0 leading-tight">
        <span className="flex items-center gap-1.5">
          <Link
            href={`/startups/${s.id}`}
            onClick={(e) => e.stopPropagation()}
            className="truncate font-semibold text-ink-900 underline-offset-2 transition-colors hover:text-[var(--tint-ocean-fg)] hover:underline focus-visible:underline focus-visible:outline-none"
          >
            {s.name.replace(/ Private Limited$/, '')}
          </Link>
          {pinned && <Pin className="h-3.5 w-3.5 shrink-0 fill-current text-[var(--tint-amber-fg)]" aria-label="Pinned" />}
        </span>
        <span className="mt-1 block truncate text-xs text-ink-500">
          {prettyEnum(s.sector)} · {prettyEnum(s.stage)} · TRL {s.trl}
        </span>
      </span>
    </span>
  );
}

/** Small health ring used on startup cards. */
export function HealthRing({ health }: { health: StartupHealth | null }) {
  const v = health ? Math.max(0, Math.min(100, health.total)) : 0;
  const r = 20;
  const c = 2 * Math.PI * r;
  const tone = scoreTone(health?.total);
  return (
    <span className="relative inline-flex h-14 w-14 shrink-0 items-center justify-center" aria-label={health ? `Health ${health.total} out of 100` : 'No health score'}>
      <svg viewBox="0 0 48 48" className="absolute inset-0 h-14 w-14 -rotate-90" aria-hidden="true">
        <circle cx="24" cy="24" r={r} fill="none" stroke="var(--color-ink-100)" strokeWidth="5" />
        {health && (
          <circle cx="24" cy="24" r={r} fill="none" stroke={TONES[tone].hex} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} />
        )}
      </svg>
      <span className={cn('text-sm font-bold tabular-nums', health ? 'text-ink-900' : 'text-ink-400')}>{health ? health.total : '—'}</span>
    </span>
  );
}
