'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useStore } from '@/store';
import { scopeStartups } from '@/lib/rbac';
import { TODAY } from '@/lib/clock';
import { regulatory as seedRegulatory } from '@/data/seed/regulatory';
import { SECTOR_PROFILES } from '@/data/sectorProfiles';
import { regulationsForSector } from '@/lib/sectorIntel';
import { GrowthBadge, LiveDot, SECTOR_ICON, SECTOR_TONE, useSectorFeed } from '@/components/sectors/SectorUI';
import { SectorProfile } from '@/data/sectorProfiles';
import { timeAgo } from '@/lib/sectorFeed';
import { cn } from '@/lib/utils';
import { TONES } from '@/lib/tones';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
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
    <div className="animate-in fade-in-50 duration-200">
      <PageHeader
        title="Sector Intelligence"
        subtitle="A master view of every sector we invest in: regulations, market size and health, competitor news and funding opportunities. Headlines refresh automatically."
        actions={
          <label className="relative block w-full sm:w-72">
            <span className="sr-only">Search sectors</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A2B3]" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sectors…"
              className="h-10 w-full rounded-full border border-[#E4E7EC] bg-white pl-10 pr-4 text-sm text-[#101828] shadow-[0_1px_2px_rgb(16_24_40/0.04)] outline-none transition-[border-color,box-shadow] placeholder:text-[#98A2B3] hover:border-[#D0D5DD] focus-visible:border-[#457B9D] focus-visible:shadow-[0_0_0_4px_rgb(69_123_157/0.14)]"
            />
          </label>
        }
      />

      {profiles.length === 0 ? (
        <EmptyState framed icon={Search} tone="neutral" title={`No sectors match “${query}”.`} />
      ) : (
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" aria-label="Sectors">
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
  const t = TONES[SECTOR_TONE[p.sector]];
  const headline = p.market.india[0];
  const { items, loading } = useSectorFeed(p.sector, 'market');
  const latest = items[0];
  const regTone = TONES[highCount > 0 ? 'rose' : 'neutral'];
  const portfolioTone = TONES[portfolioCount ? 'emerald' : 'neutral'];

  return (
    <Link
      href={`/sectors/${p.sector}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-[var(--card-radius)] border border-[var(--card-border)] bg-white shadow-[var(--shadow-card)] transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_22px_44px_-24px_rgb(16_24_40/0.4)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-md-secondary"
      aria-label={`Open ${p.label} sector master view`}
    >
      {/* Gradient header band: white text sits on the dark stop (top-left) plus a soft scrim */}
      <div className={cn('relative isolate overflow-hidden px-5 pb-5 pt-5 text-white', t.grad)}>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{ background: 'linear-gradient(105deg, rgb(0 0 0 / 0.24) 0%, rgb(0 0 0 / 0.1) 55%, transparent 85%)' }}
        />
        <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 -z-10 h-44 w-44 rounded-full bg-white/15 blur-2xl" />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 opacity-[0.16]"
          style={{
            backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.6) 1px, transparent 1px)',
            backgroundSize: '14px 14px',
            maskImage: 'linear-gradient(225deg, black, transparent 55%)',
            WebkitMaskImage: 'linear-gradient(225deg, black, transparent 55%)',
          }}
        />
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 backdrop-blur-sm" aria-hidden="true">
            <Icon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-heading text-[1.0625rem] font-semibold leading-snug tracking-[-0.02em] text-white">{p.label}</h2>
            <p className="truncate text-[0.8125rem] text-white/90">{p.tagline}</p>
          </div>
        </div>

        <div className="mt-5 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-white/90">India market{headline?.period ? ` · ${headline.period}` : ''}</p>
            <p className="mt-1.5 flex h-9 items-end font-heading text-[2.25rem] font-semibold leading-none tracking-[-0.045em] text-white tabular-nums">
              {headline ? headline.value : <span className="pb-0.5 text-lg font-medium tracking-[-0.01em] text-white/90">Not tracked yet</span>}
            </p>
          </div>
          <GrowthBadge signal={p.market.growthSignal} onGradient />
        </div>
      </div>

      {/* Tinted stat tiles */}
      <div className="grid grid-cols-2 gap-3 px-5 pt-4">
        <div className={cn('rounded-2xl p-3.5', regTone.soft, regTone.ring)}>
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="whitespace-nowrap text-xs font-medium">Regulations</span>
            {highCount > 0 ? (
              <span className="whitespace-nowrap rounded-full bg-[#E11D48] px-1.5 py-0.5 text-[10px] font-semibold text-white">{highCount} high</span>
            ) : (
              <span className="whitespace-nowrap rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ring-[#E4E7EC]">0 high</span>
            )}
          </div>
          <p className="mt-3 font-heading text-[1.625rem] font-semibold leading-none tracking-[-0.03em] tabular-nums">{upcomingCount}</p>
        </div>
        <div className={cn('rounded-2xl p-3.5', portfolioTone.soft, portfolioTone.ring)}>
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="whitespace-nowrap text-xs font-medium">Our startups</span>
            {portfolioCount ? (
              <span className="whitespace-nowrap rounded-full bg-[#047857] px-1.5 py-0.5 text-[10px] font-semibold text-white">active</span>
            ) : (
              <span className="whitespace-nowrap rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ring-[#E4E7EC]">scouting</span>
            )}
          </div>
          <p className="mt-3 font-heading text-[1.625rem] font-semibold leading-none tracking-[-0.03em] tabular-nums">{portfolioCount}</p>
        </div>
      </div>

      {/* Latest headline */}
      <div className="mt-auto px-5 pb-5 pt-4">
        <div className="flex items-center gap-3 rounded-2xl border border-[#EEF0F3] bg-[#FCFCFD] p-3 pl-4 transition-colors group-hover:border-[#E4E7EC] group-hover:bg-white">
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
          <span
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white shadow-[var(--shadow-tone)] transition-transform duration-200 group-hover:translate-x-0.5',
              t.grad,
            )}
            aria-hidden="true"
          >
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}
