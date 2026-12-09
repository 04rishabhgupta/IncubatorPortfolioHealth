'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useStore } from '@/store';
import { scopeStartups } from '@/lib/rbac';
import { TODAY } from '@/lib/clock';
import { regulatory as seedRegulatory } from '@/data/seed/regulatory';
import { SECTOR_PROFILES } from '@/data/sectorProfiles';
import { regulationsForSector } from '@/lib/sectorIntel';
import { GrowthBadge, LiveDot, SECTOR_ICON, useSectorFeed } from '@/components/sectors/SectorUI';
import { SectorProfile } from '@/data/sectorProfiles';
import { timeAgo } from '@/lib/sectorFeed';
import { ArrowRight, Building2, Gavel, Search, TrendingUp } from 'lucide-react';

export default function SectorIntelligencePage() {
  const { currentUser, startups: allStartups, regulatoryItems } = useStore();
  const [query, setQuery] = useState('');

  const startups = useMemo(
    () => (currentUser ? scopeStartups(currentUser, allStartups).filter((s) => !s.archived) : []),
    [currentUser, allStartups]
  );
  const regs = regulatoryItems && regulatoryItems.length > 0 ? regulatoryItems : seedRegulatory;

  if (!currentUser) return null;

  const q = query.trim().toLowerCase();
  const profiles = SECTOR_PROFILES.filter(
    (p) => !q || p.label.toLowerCase().includes(q) || p.tagline.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      <header className="flex flex-col gap-4 border-b border-[var(--md-outline-variant)] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="heading-display text-zinc-950" style={{ fontSize: 'var(--type-display)' }}>
            Sector Intelligence
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-zinc-500 sm:text-sm">
            A master view of every sector we invest in: regulations, market size and health, competitor news and
            funding opportunities. Headlines refresh automatically.
          </p>
        </div>
        <label className="relative block w-full sm:w-72">
          <span className="sr-only">Search sectors</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sectors…"
            className="h-9 w-full rounded-lg border border-[var(--md-outline-variant)] bg-white pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          />
        </label>
      </header>

      {profiles.length === 0 ? (
        <p className="py-12 text-center text-sm text-zinc-500">No sectors match “{query}”.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Sectors">
          {profiles.map((p) => {
            const sectorStartups = startups.filter((s) => s.sector === p.sector);
            const { upcoming } = regulationsForSector(regs, p.sector, sectorStartups, TODAY);
            const high = upcoming.filter((r) => r.impact === 'High').length;
            return (
              <li key={p.sector}>
                <SectorTile
                  profile={p}
                  portfolioCount={sectorStartups.length}
                  upcomingCount={upcoming.length}
                  highCount={high}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function SectorTile({
  profile: p,
  portfolioCount,
  upcomingCount,
  highCount,
}: {
  profile: SectorProfile;
  portfolioCount: number;
  upcomingCount: number;
  highCount: number;
}) {
  const Icon = SECTOR_ICON[p.sector];
  const headline = p.market.india[0];
  const { items, loading } = useSectorFeed(p.sector, 'market');
  const latest = items[0];
  const accent = p.accent;
  const regBars = Math.min(Math.max(upcomingCount, 0), 6);

  return (
    <Link
      href={`/sectors/${p.sector}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-[28px] border border-md-outline-variant bg-md-surface-container-lowest transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1)] hover:-translate-y-1 hover:shadow-lg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-md-secondary motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      style={{ ['--accent' as string]: accent }}
      aria-label={`Open ${p.label} sector master view`}
    >
      {/* Tinted header band */}
      <div
        className="relative overflow-hidden px-5 pt-5 pb-5"
        style={{ background: `linear-gradient(135deg, ${accent}26 0%, ${accent}0d 55%, transparent 100%)` }}
      >
        <Icon
          className="pointer-events-none absolute -right-6 -top-6 h-36 w-36 opacity-[0.08] transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110"
          style={{ color: accent }}
          aria-hidden="true"
        />
        <div className="relative flex items-start justify-between gap-3">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-md"
            style={{ backgroundColor: accent }}
            aria-hidden="true"
          >
            <Icon className="h-6 w-6" />
          </span>
          <GrowthBadge signal={p.market.growthSignal} />
        </div>
        <h2 className="relative mt-4 font-heading text-xl font-semibold leading-7 text-md-on-surface">{p.label}</h2>
        <p className="relative mt-0.5 text-sm leading-5 text-md-on-surface-variant line-clamp-1">{p.tagline}</p>
      </div>

      {/* Hero metric */}
      <div className="px-5 pt-1">
        <p className="flex items-center gap-1.5 text-xs font-medium tracking-[0.042em] text-md-on-surface-variant">
          <TrendingUp className="h-3.5 w-3.5" style={{ color: accent }} aria-hidden="true" /> India market size
        </p>
        <div className="mt-1 flex items-baseline gap-2 min-w-0">
          <span className="font-heading text-[2.25rem] font-semibold leading-[2.75rem] tabular-nums text-md-on-surface">
            {headline ? headline.value : '—'}
          </span>
          {headline?.period && (
            <span className="truncate text-sm text-md-on-surface-variant">{headline.period}</span>
          )}
        </div>
      </div>

      {/* Supporting stats */}
      <dl className="mx-5 mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-md-surface-container-low px-3.5 py-3">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-md-on-surface-variant">
            <Gavel className="h-3.5 w-3.5" aria-hidden="true" /> Upcoming regs
          </dt>
          <dd className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-medium leading-8 tabular-nums text-md-on-surface">{upcomingCount}</span>
            <span className={`text-xs ${highCount ? 'font-medium text-md-error' : 'text-md-on-surface-variant'}`}>
              {highCount ? `${highCount} high impact` : 'none high'}
            </span>
          </dd>
          <dd className="mt-2 flex gap-1" aria-hidden="true">
            {regBars === 0 ? (
              <span className="h-1.5 flex-1 rounded-full bg-md-surface-container-highest" />
            ) : (
              Array.from({ length: regBars }).map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 flex-1 rounded-full ${i < highCount ? 'bg-md-error' : 'bg-amber-400'}`}
                />
              ))
            )}
          </dd>
        </div>
        <div className="rounded-2xl bg-md-surface-container-low px-3.5 py-3">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-md-on-surface-variant">
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" /> Your startups
          </dt>
          <dd className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-medium leading-8 tabular-nums text-md-on-surface">{portfolioCount}</span>
            <span className="text-xs text-md-on-surface-variant">in portfolio</span>
          </dd>
          <dd className="mt-2 flex items-center -space-x-1.5" aria-hidden="true">
            {portfolioCount === 0 ? (
              <span className="text-xs text-md-on-surface-variant">Scouting opportunity</span>
            ) : (
              Array.from({ length: Math.min(portfolioCount, 5) }).map((_, i) => (
                <span
                  key={i}
                  className="h-5 w-5 rounded-full border-2 border-md-surface-container-low"
                  style={{ backgroundColor: accent, opacity: 1 - i * 0.15 }}
                />
              ))
            )}
          </dd>
        </div>
      </dl>

      {/* News strip */}
      <div className="mx-3 mb-3 mt-4 flex flex-1 flex-col justify-between rounded-[20px] bg-md-surface-container p-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2 text-xs font-medium tracking-[0.042em] text-md-on-surface-variant">
            <LiveDot /> Latest headline
          </div>
          {loading && !latest ? (
            <div className="space-y-1.5" aria-label="Loading headline">
              <div className="h-3 w-full rounded-full bg-md-surface-container-highest motion-safe:animate-pulse" />
              <div className="h-3 w-3/5 rounded-full bg-md-surface-container-highest motion-safe:animate-pulse" />
            </div>
          ) : latest ? (
            <p className="line-clamp-2 text-sm leading-5 text-md-on-surface">{latest.title}</p>
          ) : (
            <p className="text-sm text-md-on-surface-variant">Open the sector to see live news.</p>
          )}
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-md-on-surface-variant">
          <span className="truncate">
            {latest ? `${latest.source}${latest.publishedAt ? ` · ${timeAgo(latest.publishedAt)}` : ''}` : ''}
          </span>
          <span
            className="flex shrink-0 items-center gap-1 font-medium transition-all duration-300 group-hover:gap-2"
            style={{ color: accent }}
          >
            Explore sector <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}
