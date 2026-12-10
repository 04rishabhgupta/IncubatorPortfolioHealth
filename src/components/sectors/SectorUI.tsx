'use client';

import { useCallback, useEffect, useState } from 'react';
import { Sector } from '@/types';
import { DailyCount, FeedItem, FeedTopic, timeAgo } from '@/lib/sectorFeed';
import { ImpactLevel } from '@/lib/sectorIntel';
import { cn } from '@/lib/utils';
import { TONES, TonePill, ToneIcon, type AccentTone, type Tone } from '@/lib/tones';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Atom,
  Brain,
  Building2,
  Cpu,
  ExternalLink,
  Gavel,
  HeartPulse,
  Newspaper,
  Plane,
  RefreshCw,
  ShieldCheck,
  Sprout,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

export const SECTOR_ICON: Record<Sector, LucideIcon> = {
  MEDTECH: HeartPulse,
  AGRITECH: Sprout,
  AI_ML: Brain,
  CYBERSECURITY: ShieldCheck,
  UAV: Plane,
  SEMICONDUCTOR: Cpu,
  ADVANCED_MATERIALS: Atom,
};

/**
 * Each sector keeps one decorative tone everywhere (tile band, page icon). Never rose: rose means risk.
 * Ordered so neighbouring tiles differ in the 1, 2 and 3 column grids.
 */
export const SECTOR_TONE: Record<Sector, AccentTone> = {
  MEDTECH: 'ocean',
  AGRITECH: 'emerald',
  AI_ML: 'violet',
  CYBERSECURITY: 'amber',
  UAV: 'ocean',
  SEMICONDUCTOR: 'emerald',
  ADVANCED_MATERIALS: 'violet',
};

/** Impact level → tone: High rose, Medium amber, Low neutral, Opportunity emerald. */
export const IMPACT_TONE: Record<ImpactLevel, Tone> = {
  High: 'rose',
  Medium: 'amber',
  Low: 'neutral',
  Opportunity: 'emerald',
};

/** Impact is always conveyed with text, never colour alone. */
export function ImpactBadge({ level }: { level: ImpactLevel }) {
  return (
    <TonePill tone={IMPACT_TONE[level]} dot className="px-2 text-[11px]">
      {level === 'Opportunity' ? 'Opportunity' : `${level} impact`}
    </TonePill>
  );
}

const GROWTH_TONE: Record<'Strong' | 'Steady' | 'Cautious', AccentTone> = {
  Strong: 'emerald',
  Steady: 'ocean',
  Cautious: 'amber',
};

/** Market growth signal. `onGradient` renders a solid white pill for use on a gradient band. */
export function GrowthBadge({ signal, onGradient = false }: { signal: 'Strong' | 'Steady' | 'Cautious'; onGradient?: boolean }) {
  const t = TONES[GROWTH_TONE[signal]];
  return (
    <span
      className={cn(
        'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold',
        onGradient ? cn('bg-white shadow-[0_6px_16px_-8px_rgb(0_0_0/0.45)]', t.text) : cn(t.soft, t.ring),
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', t.solid)} aria-hidden="true" />
      {signal} growth
    </span>
  );
}

export function LiveDot({ className }: { className?: string }) {
  return (
    <span className={cn('relative inline-flex h-2 w-2', className)} aria-hidden="true">
      <span className="absolute inline-flex h-full w-full rounded-full bg-[#6EE7B7] opacity-90 motion-safe:animate-ping" />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
    </span>
  );
}

interface FeedState {
  items: FeedItem[];
  daily: DailyCount[];
  total: number;
  fetchedAt: string | null;
  webUrl: string | null;
  error: string | null;
  loading: boolean;
}

const POLL_MS = 10 * 60 * 1000;

/** Fetches a live feed and refreshes it every 10 minutes while the page is open. */
export function useSectorFeed(sector: Sector, topic: FeedTopic) {
  const [state, setState] = useState<FeedState>({ items: [], daily: [], total: 0, fetchedAt: null, webUrl: null, error: null, loading: true });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    try {
      const res = await fetch(`/api/sector-intel?sector=${sector}&topic=${topic}`, { cache: 'no-store' });
      const json = await res.json();
      setState({
        items: json.items || [],
        daily: json.daily || [],
        total: json.total || 0,
        fetchedAt: json.fetchedAt || new Date().toISOString(),
        webUrl: json.webUrl || null,
        error: json.error || (res.ok ? null : 'Live feed unavailable'),
        loading: false,
      });
    } catch {
      setState((s) => ({ ...s, loading: false, error: 'Live feed unavailable' }));
    }
  }, [sector, topic]);

  useEffect(() => {
    load();
    const id = setInterval(load, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  return { ...state, reload: load };
}

/** Default tone and icon per feed topic, matching the sector page section headings. */
const FEED_STYLE: Record<FeedTopic, { tone: AccentTone; icon: LucideIcon }> = {
  regulation: { tone: 'amber', icon: Gavel },
  market: { tone: 'emerald', icon: TrendingUp },
  competitors: { tone: 'ocean', icon: Building2 },
  funding: { tone: 'violet', icon: Wallet },
};

// Literal class strings so Tailwind can see them.
const FEED_ACCENT: Record<AccentTone, { edge: string; hover: string; ring: string }> = {
  ocean: { edge: 'bg-[image:var(--grad-ocean)]', hover: 'group-hover:text-[var(--tint-ocean-fg)]', ring: 'focus-visible:ring-[var(--tint-ocean-ring)]' },
  emerald: { edge: 'bg-[image:var(--grad-emerald)]', hover: 'group-hover:text-[var(--tint-emerald-fg)]', ring: 'focus-visible:ring-[var(--tint-emerald-ring)]' },
  violet: { edge: 'bg-[image:var(--grad-violet)]', hover: 'group-hover:text-[var(--tint-violet-fg)]', ring: 'focus-visible:ring-[var(--tint-violet-ring)]' },
  amber: { edge: 'bg-[image:var(--grad-amber)]', hover: 'group-hover:text-[var(--tint-amber-fg)]', ring: 'focus-visible:ring-[var(--tint-amber-ring)]' },
  rose: { edge: 'bg-[image:var(--grad-rose)]', hover: 'group-hover:text-[var(--tint-rose-fg)]', ring: 'focus-visible:ring-[var(--tint-rose-ring)]' },
};

export function LiveFeed({
  sector,
  topic,
  title,
  description,
  limit = 6,
  tone,
}: {
  sector: Sector;
  topic: FeedTopic;
  title: string;
  description?: string;
  limit?: number;
  /** Accent tone. Defaults to the topic's tone (regulation amber, market emerald, competitors ocean, funding violet). */
  tone?: AccentTone;
}) {
  const { items, fetchedAt, webUrl, error, loading, reload } = useSectorFeed(sector, topic);
  const headingId = `feed-${topic}`;
  const style = FEED_STYLE[topic];
  const accentTone = tone ?? style.tone;
  const accent = FEED_ACCENT[accentTone];

  return (
    <section
      aria-labelledby={headingId}
      className="relative overflow-hidden rounded-[var(--card-radius)] border border-[var(--card-border)] bg-white shadow-[var(--shadow-card)]"
    >
      <span aria-hidden="true" className={cn('absolute inset-x-0 top-0 h-[3px]', accent.edge)} />
      <div className="flex items-start justify-between gap-3 border-b border-[#F0F2F5] px-5 pb-4 pt-5">
        <div className="flex min-w-0 items-start gap-3">
          <ToneIcon tone={accentTone} icon={style.icon} size="sm" />
          <div className="min-w-0">
            <h3 id={headingId} className="flex items-center gap-2 font-heading text-[0.9375rem] font-semibold tracking-[-0.015em] text-[#101828]">
              {title} <LiveDot />
            </h3>
            {description && <p className="mt-0.5 text-[0.8125rem] leading-5 text-[#667085]">{description}</p>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {fetchedAt && !loading && (
            <span className="hidden text-xs text-[#98A2B3] sm:inline">Updated {timeAgo(fetchedAt)}</span>
          )}
          <button
            type="button"
            onClick={reload}
            disabled={loading}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E4E7EC] bg-white text-[#475467] transition-colors hover:border-[#D0D5DD] hover:bg-[#F9FAFB] hover:text-[#101828] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint-ocean-ring)] disabled:opacity-50"
            aria-label={`Refresh ${title}`}
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'motion-safe:animate-spin')} />
          </button>
        </div>
      </div>

      <div aria-live="polite" aria-busy={loading}>
        {loading && items.length === 0 ? (
          <ul className="divide-y divide-[#F0F2F5]" aria-label="Loading headlines">
            {Array.from({ length: 3 }).map((_, i) => (
              <li key={i} className="space-y-2 px-5 py-3.5">
                <div className="h-3 w-4/5 rounded-full bg-[#EEF1F5] motion-safe:animate-pulse" />
                <div className="h-2.5 w-1/3 rounded-full bg-[#EEF1F5] motion-safe:animate-pulse" />
              </li>
            ))}
          </ul>
        ) : items.length === 0 ? (
          <EmptyState
            size="compact"
            icon={Newspaper}
            tone={error ? 'amber' : 'neutral'}
            title={error ? 'Live headlines could not be loaded right now.' : 'No headlines in the last 30 days.'}
            action={
              webUrl ? (
                <a
                  href={webUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded text-xs font-semibold text-[var(--tint-ocean-fg)] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint-ocean-ring)]"
                >
                  Search Google News <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              ) : undefined
            }
          />
        ) : (
          <ul className="divide-y divide-[#F0F2F5]">
            {items.slice(0, limit).map((it) => (
              <li key={it.link}>
                <a
                  href={it.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    'group flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-[#F9FAFB] focus-visible:bg-[#F9FAFB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset',
                    accent.ring,
                  )}
                >
                  <span className={cn('mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full', TONES[accentTone].solid)} aria-hidden="true" />
                  <span className="min-w-0">
                    <span className={cn('block text-[13px] font-medium leading-snug text-[#101828] transition-colors', accent.hover)}>
                      {it.title}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </span>
                    <span className="mt-1 block text-xs text-[#98A2B3]">
                      {it.source}
                      {it.publishedAt && ` · ${timeAgo(it.publishedAt)}`}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      {webUrl && items.length > 0 && (
        <div className="border-t border-[#F0F2F5] bg-[#FCFCFD] px-5 py-2.5 text-right">
          <a
            href={webUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded text-xs font-semibold text-[var(--tint-ocean-fg)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint-ocean-ring)]"
          >
            View all on Google News <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      )}
    </section>
  );
}

export function ExtLink({ href, children, className = '' }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-flex items-center gap-1 rounded font-semibold text-[var(--tint-ocean-fg)] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint-ocean-ring)]',
        className,
      )}
    >
      {children}
      <ExternalLink className="h-3 w-3" aria-hidden="true" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
