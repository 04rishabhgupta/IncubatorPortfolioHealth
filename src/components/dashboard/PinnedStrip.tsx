'use client';

import Link from 'next/link';
import { Pin, X, Hourglass } from 'lucide-react';
import { useStore } from '@/store';
import { usePrefsStore, useUserPrefs } from '@/store/prefs';
import { scopeStartups } from '@/lib/rbac';
import { getLatestApprovedAssessment, getRunwayMonths } from '@/lib/derived';
import { BandPill, ToneAvatar } from '@/lib/tones';
import { cn } from '@/lib/utils';
import { modKeyLabel } from '@/components/layout/nav';

/**
 * The signed-in user's pinned startups as compact cards (avatar, name, health band, runway).
 * Renders nothing when nothing is pinned, except a one-time dismissible hint.
 */
export function PinnedStrip({ className }: { className?: string }) {
  const { currentUser, startups, metrics, assessments } = useStore();
  const prefs = useUserPrefs(currentUser?.id);
  const togglePin = usePrefsStore((s) => s.togglePin);
  const dismissPinHint = usePrefsStore((s) => s.dismissPinHint);
  if (!currentUser) return null;

  // Only startups this user can still see; stale pins (archived / reassigned) drop out quietly.
  const visible = new Map(scopeStartups(currentUser, startups).filter((s) => !s.archived).map((s) => [s.id, s]));
  const pinned = prefs.pinned.map((id) => visible.get(id)).filter((s): s is NonNullable<typeof s> => Boolean(s));

  if (pinned.length === 0) {
    if (prefs.pinHintDismissed) return null;
    return (
      <div className={cn('flex items-center gap-2.5 rounded-2xl border border-dashed border-ink-300 bg-surface/60 px-4 py-2.5 text-[13px] text-ink-500', className)}>
        <Pin className="h-4 w-4 shrink-0 text-[var(--tint-amber-fg)]" aria-hidden />
        <span className="flex-1">
          Pin startups from their page or press{' '}
          <kbd className="rounded border border-ink-200 bg-ink-25 px-1 font-sans text-[11px] font-semibold text-ink-600">{modKeyLabel()}</kbd>{' '}
          <kbd className="rounded border border-ink-200 bg-ink-25 px-1 font-sans text-[11px] font-semibold text-ink-600">K</kbd> to keep them here.
        </span>
        <button
          type="button"
          onClick={() => dismissPinHint(currentUser.id)}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink-400 transition-colors hover:bg-ink-50 hover:text-ink-900"
          aria-label="Dismiss pin hint"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <section aria-labelledby="pinned-heading" className={cn('space-y-2.5', className)}>
      <h2 id="pinned-heading" className="flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-400">
        <Pin className="h-3.5 w-3.5 text-[var(--tint-amber-fg)]" aria-hidden />
        Pinned
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {pinned.map((s) => {
          const band = getLatestApprovedAssessment(s.id, assessments)?.band;
          const runway = getRunwayMonths(s.id, metrics);
          const runwayKnown = runway < 99;
          return (
            <div
              key={s.id}
              className="group/pin relative flex items-center gap-3 rounded-2xl border border-ink-100 bg-surface p-3 pr-9 shadow-[0_1px_2px_rgb(16_24_40/0.04)] transition-[box-shadow,border-color] hover:border-ink-200 hover:shadow-[0_8px_20px_-12px_rgb(16_24_40/0.25)]"
            >
              <ToneAvatar name={s.name} square />
              <div className="min-w-0 flex-1">
                <Link
                  href={`/startups/${s.id}`}
                  className="block truncate text-sm font-semibold text-ink-900 after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-[#457B9D]"
                >
                  {s.name}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  {band ? <BandPill band={band} /> : <span className="text-xs text-ink-400">Not assessed</span>}
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 text-xs tabular-nums',
                      runwayKnown && runway < 3 ? 'font-semibold text-[var(--tint-rose-fg)]' : 'text-ink-500',
                    )}
                    title="Runway = cash balance ÷ monthly net burn, from the latest monthly metrics"
                  >
                    <Hourglass className="h-3 w-3" aria-hidden />
                    {runwayKnown ? `${runway.toFixed(1)} mo` : '—'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => togglePin(currentUser.id, s.id)}
                className="absolute right-2 top-2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full text-ink-400 opacity-0 transition-[opacity,background-color,color] hover:bg-ink-50 hover:text-ink-900 focus-visible:opacity-100 group-hover/pin:opacity-100"
                aria-label={`Unpin ${s.name}`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
