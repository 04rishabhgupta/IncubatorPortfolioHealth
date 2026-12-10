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
import { ArrowRight, Search } from 'lucide-react';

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
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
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
          {profiles.map((p, idx) => {
            const sectorStartups = startups.filter((s) => s.sector === p.sector);
            const { upcoming } = regulationsForSector(regs, p.sector, sectorStartups, TODAY);
            const high = upcoming.filter((r) => r.impact === 'High').length;
            return (
              <li key={p.sector}>
                <SectorTile
                  profile={p}
                  accent={PALETTE_ACCENTS[idx % PALETTE_ACCENTS.length]}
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

/** Summer Ocean Breeze accents: navy, steel blue, deep powder blue. */
const PALETTE_ACCENTS = ['#1D3557', '#457B9D', '#3E8E91'];

function SectorTile({
  profile: p,
  accent,
  portfolioCount,
  upcomingCount,
  highCount,
}: {
  profile: SectorProfile;
  accent: string;
  portfolioCount: number;
  upcomingCount: number;
  highCount: number;
}) {
  const Icon = SECTOR_ICON[p.sector];
  const headline = p.market.india[0];
  const { items, loading } = useSectorFeed(p.sector, 'market');
  const latest = items[0];

  return (
    <Link
      href={`/sectors/${p.sector}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-[var(--card-radius)] border border-[var(--card-border)] bg-white transition-[box-shadow,border-color] duration-200 hover:border-[#D5DEE8] hover:shadow-[0_18px_40px_-20px_rgb(29_53_87/0.35)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-md-secondary"
      aria-label={`Open ${p.label} sector master view`}
    >
      {/* Tinted header (reference: Total Profit Overview) */}
      <div
        className="px-5 pb-4 pt-5"
        style={{
          background:
            'linear-gradient(125deg, color-mix(in oklab, #F1FAEE 95%, transparent) 0%, #FFFFFF 55%, color-mix(in oklab, #A8DADC 30%, transparent) 100%)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#E4E7EC] bg-white" style={{ color: accent }} aria-hidden="true">
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-heading text-[1.0625rem] font-semibold leading-snug tracking-[-0.02em] text-[#101828]">{p.label}</h2>
              <p className="truncate text-[0.8125rem] text-[#667085]">{p.tagline}</p>
            </div>
          </div>
          <GrowthBadge signal={p.market.growthSignal} />
        </div>

        <div className="mt-5 flex items-end gap-2">
          <span className="font-heading text-[2.25rem] font-semibold leading-none tracking-[-0.045em] text-[#101828] tabular-nums">
            {headline ? headline.value : '—'}
          </span>
          <span className="mb-1 truncate text-xs text-[#667085]">India market{headline?.period ? ` · ${headline.period}` : ''}</span>
        </div>
      </div>

      {/* Stat tiles (reference: Sales Number / Total Revenue) */}
      <div className="grid grid-cols-2 gap-3 px-5">
        <div className="rounded-2xl bg-[#F6F7F9] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="whitespace-nowrap text-xs text-[#667085]">Regulations</span>
            {highCount > 0 ? (
              <span className="whitespace-nowrap rounded-full bg-[#E63946] px-1.5 py-0.5 text-[10px] font-semibold text-white">{highCount} high</span>
            ) : (
              <span className="whitespace-nowrap rounded-full bg-[#98A2B3] px-1.5 py-0.5 text-[10px] font-semibold text-white">0 high</span>
            )}
          </div>
          <p className="mt-3 font-heading text-[1.625rem] font-semibold leading-none tracking-[-0.03em] text-[#101828]">{upcomingCount}</p>
        </div>
        <div className="rounded-2xl bg-[#F6F7F9] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="whitespace-nowrap text-xs text-[#667085]">Our startups</span>
            <span className={`whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-semibold text-white ${portfolioCount ? 'bg-[#3E8E91]' : 'bg-[#98A2B3]'}`}>
              {portfolioCount ? 'active' : 'scouting'}
            </span>
          </div>
          <p className="mt-3 font-heading text-[1.625rem] font-semibold leading-none tracking-[-0.03em] text-[#101828]">{portfolioCount}</p>
        </div>
      </div>

      {/* Headline row (reference: Top Market row) */}
      <div className="mt-auto px-5 pb-5 pt-4">
        <div className="flex items-center gap-3 rounded-2xl border border-[#E4E7EC] p-3 pl-4">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 whitespace-nowrap text-[11px] font-medium text-[#667085]">
              <LiveDot /> Latest headline
            </p>
            {loading && !latest ? (
              <div className="mt-2 h-3 w-4/5 rounded-full bg-[#EEF1F5] motion-safe:animate-pulse" aria-label="Loading headline" />
            ) : (
              <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-[#101828]">
                {latest ? latest.title : 'Open the sector to see live news.'}
              </p>
            )}
            {latest && (
              <p className="mt-1 truncate text-[11px] text-[#98A2B3]">
                {latest.source}
                {latest.publishedAt ? ` · ${timeAgo(latest.publishedAt)}` : ''}
              </p>
            )}
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1D3557] text-white transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true">
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}
