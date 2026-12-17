'use client';

import { AlertTriangle } from 'lucide-react';
import { RunwayBadge } from '@/components/ui/runway-badge';
import { BandPill } from '@/lib/tones';
import { cn } from '@/lib/utils';
import type { PortfolioItem } from '@/lib/portfolioRows';
import { TrendCell } from '@/app/(authenticated)/portfolio/columns';
import { FlagCounts, HealthRing, Owners, StartupIdentity } from './PortfolioBits';
import { RowActionsMenu, type StartupActions } from './RowActionsMenu';

/**
 * Card view of one startup. The card itself opens the quick view (mouse); keyboard users get the
 * same via the name link (full page) and the "⋯" menu (Quick view), so nothing is mouse-only.
 */
export function StartupCard({ item, actions, showHead, showOwners }: { item: PortfolioItem; actions: StartupActions; showHead: boolean; showOwners: boolean }) {
  const s = item.startup;
  const topFlag = item.flags.find((f) => f.critical) ?? item.flags[0];
  return (
    <article
      onClick={() => actions.onQuickView(s)}
      className={cn(
        'group/sc flex cursor-pointer flex-col gap-4 rounded-[var(--card-radius)] border border-[var(--card-border)] bg-surface p-5 shadow-[var(--shadow-card)] transition-[box-shadow,transform] hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]',
        item.attention.needed && 'border-t-[3px] border-t-[var(--tint-rose-fg)]',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <StartupIdentity item={item} pinned={actions.isPinned(s.id)} size="lg" />
        <span onClick={(e) => e.stopPropagation()}>
          <RowActionsMenu startup={s} actions={actions} />
        </span>
      </div>

      <div className="flex items-center gap-4">
        <HealthRing health={item.health} />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center gap-2">{item.health ? <BandPill band={item.health.band} /> : <span className="text-xs text-ink-400">Not assessed yet</span>}</div>
          <span onClick={(e) => e.stopPropagation()} className="block">
            <RunwayBadge info={item.runway} />
          </span>
        </div>
        <TrendCell startupId={s.id} />
      </div>

      <div className="min-h-[2.5rem] rounded-xl bg-ink-25 px-3 py-2 text-[13px] leading-snug">
        {topFlag ? (
          <span className="flex items-start gap-2 text-ink-700">
            <AlertTriangle className={cn('mt-0.5 h-3.5 w-3.5 shrink-0', topFlag.critical ? 'text-[var(--tint-rose-fg)]' : 'text-[var(--tint-amber-fg)]')} aria-hidden />
            <span className="line-clamp-2">{topFlag.text}</span>
          </span>
        ) : (
          <span className="text-ink-500">No red flags</span>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-ink-50 pt-3">
        <FlagCounts item={item} />
        {showOwners && <Owners headId={s.managerId} managerId={s.associateId} showHead={showHead} />}
      </div>
    </article>
  );
}
