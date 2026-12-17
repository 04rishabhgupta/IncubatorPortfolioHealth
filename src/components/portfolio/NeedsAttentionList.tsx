'use client';

import { useState } from 'react';
import { ChevronRight, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { runwayText } from '@/components/ui/runway-badge';
import { ToneAvatar, TonePill } from '@/lib/tones';
import { plural } from '@/lib/utils';
import { attentionOrder, type PortfolioItem } from '@/lib/portfolioRows';
import type { Startup } from '@/types';
import { HealthInline } from './PortfolioBits';

const VISIBLE = 5;

/** Worst-first triage list of startups that need a look; opens the quick view on click. */
export function NeedsAttentionList({ items, onOpen }: { items: PortfolioItem[]; onOpen: (s: Startup) => void }) {
  const [showAll, setShowAll] = useState(false);
  const flagged = items.filter((i) => i.attention.needed).sort(attentionOrder);

  if (!items.length) return null;

  if (!flagged.length) {
    return (
      <div className="flex items-center gap-3 rounded-[var(--card-radius)] border border-[var(--tint-emerald-ring)] bg-[var(--tint-emerald-bg)] px-5 py-3.5 text-sm text-[var(--tint-emerald-fg)]">
        <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden />
        <span>
          <b className="font-semibold">All clear.</b> No startup has critical flags, weak health or under 3 months of runway.
        </span>
      </div>
    );
  }

  const shown = showAll ? flagged : flagged.slice(0, VISIBLE);

  return (
    <Card tone="rose" className="gap-0 pb-0">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle>
          <ShieldAlert />
          Needs attention
          <TonePill tone="rose" className="tabular-nums">
            {flagged.length}
          </TonePill>
        </CardTitle>
        <span className="hidden text-xs text-ink-500 sm:block">Worst first · click a startup for a quick view</span>
      </CardHeader>
      <CardContent className="p-0">
        <ul className="divide-y divide-ink-50 border-t border-ink-50">
          {shown.map((i) => (
            <li key={i.startup.id}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => onOpen(i.startup)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpen(i.startup);
                  }
                }}
                aria-label={`Quick view ${i.startup.name}: ${i.attention.reason ?? ''}`}
                className="grid cursor-pointer grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)_auto] items-center gap-4 px-5 py-3 outline-none transition-colors hover:bg-ink-25 focus-visible:bg-ink-25 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--tint-ocean-ring)] lg:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)_150px_130px_110px_20px]"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <ToneAvatar name={i.startup.name} size="sm" />
                  <span className="truncate font-semibold text-ink-900">{i.startup.name.replace(/ Private Limited$/, '')}</span>
                </span>
                <span className="min-w-0 truncate text-sm text-ink-600" title={i.attention.reason ?? undefined}>
                  {i.attention.reason}
                </span>
                <span className="hidden lg:block">
                  <HealthInline health={i.health} compact />
                </span>
                <span className="hidden text-sm lg:block">
                  {i.runway.months === null ? (
                    <span className="text-ink-400">Runway n/a</span>
                  ) : (
                    <span
                      className={
                        i.runway.months < 3 ? 'font-semibold text-[var(--tint-rose-fg)]' : i.runway.months < 6 ? 'font-semibold text-[var(--tint-amber-fg)]' : 'text-ink-700'
                      }
                    >
                      {runwayText(i.runway.months)} mo runway
                    </span>
                  )}
                </span>
                <span className="hidden lg:block">
                  {i.criticalFlags > 0 ? (
                    <TonePill tone="rose" dot>
                      {i.criticalFlags} critical
                    </TonePill>
                  ) : (
                    <span className="text-xs text-ink-400">{plural(i.flags.length, 'flag')}</span>
                  )}
                </span>
                <ChevronRight className="h-4 w-4 text-ink-400" aria-hidden />
              </div>
            </li>
          ))}
        </ul>
        {flagged.length > VISIBLE && (
          <div className="border-t border-ink-50 px-5 py-2.5">
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="rounded text-sm font-semibold text-[var(--tint-rose-fg)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint-rose-ring)]"
            >
              {showAll ? 'Show fewer' : `Show all ${flagged.length}`}
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
