'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo } from 'react';
import { useStore } from '@/store';
import { scopeStartups } from '@/lib/rbac';
import { TODAY } from '@/lib/clock';
import { regulatory as seedRegulatory } from '@/data/seed/regulatory';
import { CROSS_SECTOR_FUNDING, FundingScheme, getSectorProfile, MarketFigure, researchLink } from '@/data/sectorProfiles';
import { fmtDate, regulationsForSector, ScoredRegulation } from '@/lib/sectorIntel';
import { getStartupHealth, getStartupRedFlags } from '@/lib/oversight';
import { ExtLink, GrowthBadge, ImpactBadge, LiveDot, LiveFeed, SECTOR_ICON, SECTOR_TONE } from '@/components/sectors/SectorUI';
import {
  ChartCard,
  CoverageByTopicChart,
  HeadlineVolumeChart,
  PortfolioHealthChart,
  RegulatoryCalendarChart,
} from '@/components/sectors/SectorCharts';
import { cn } from '@/lib/utils';
import { BandPill, TONES, TonePill, ToneAvatar, ToneIcon, chipClass, scoreTone, type Tone } from '@/lib/tones';
import { StatCard } from '@/components/ui/stat-card';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Compass,
  Gavel,
  Globe2,
  Landmark,
  LineChart,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';

const SECTIONS: { id: string; label: string; dot: string }[] = [
  { id: 'charts', label: 'At a glance', dot: 'bg-[#1D3557]' },
  { id: 'regulations', label: 'Regulations', dot: 'bg-[#F59E0B]' },
  { id: 'market', label: 'Market', dot: 'bg-[#10B981]' },
  { id: 'competitors', label: 'News & competitors', dot: 'bg-[#2563EB]' },
  { id: 'funding', label: 'Funding', dot: 'bg-[#8B5CF6]' },
  { id: 'portfolio', label: 'Our startups', dot: 'bg-[#10B981]' },
];

export default function SectorMasterView() {
  const params = useParams();
  const sectorParam = String(params.sector || '').toUpperCase();
  const profile = getSectorProfile(sectorParam);

  const {
    currentUser,
    startups: allStartups,
    regulatoryItems,
    metrics,
    assessments,
    milestones,
    dataRequests,
    submissions,
  } = useStore();

  const startups = useMemo(
    () =>
      currentUser && profile
        ? scopeStartups(currentUser, allStartups).filter((s) => !s.archived && s.sector === profile.sector)
        : [],
    [currentUser, allStartups, profile]
  );

  const regs = regulatoryItems && regulatoryItems.length > 0 ? regulatoryItems : seedRegulatory;
  const { latest, upcoming } = useMemo(
    () => (profile ? regulationsForSector(regs, profile.sector, startups, TODAY) : { latest: [], upcoming: [] }),
    [regs, profile, startups]
  );

  const portfolio = useMemo(() => {
    const ruleData = { metrics, assessments, milestones, dataRequests, submissions };
    return startups.map((s) => ({
      startup: s,
      health: getStartupHealth(s, assessments),
      flags: getStartupRedFlags(s, ruleData, TODAY).length,
    }));
  }, [startups, metrics, assessments, milestones, dataRequests, submissions]);

  if (!currentUser) return null;

  const healthChart = portfolio
    .filter((p) => p.health)
    .map((p) => ({ name: p.startup.name.replace(/ Private Limited$/i, ''), health: p.health!.total }))
    .sort((a, b) => a.health - b.health);

  if (!profile) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 rounded-[var(--card-radius)] border border-dashed border-[#D0D5DD] bg-white/70 px-6 py-12 text-center">
        <ToneIcon tone="neutral" icon={Compass} size="lg" />
        <h1 className="font-heading text-xl font-semibold tracking-[-0.02em] text-[#101828]">Sector not found</h1>
        <Link
          href="/sectors"
          className="inline-flex items-center gap-1.5 rounded text-sm font-semibold text-[var(--tint-ocean-fg)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint-ocean-ring)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to Sector Intelligence
        </Link>
      </div>
    );
  }

  const Icon = SECTOR_ICON[profile.sector];
  const sectorTone = SECTOR_TONE[profile.sector];
  const scored = portfolio.filter((p) => p.health);
  const avgHealth = scored.length ? Math.round(scored.reduce((n, p) => n + (p.health?.total || 0), 0) / scored.length) : null;
  const highUpcoming = upcoming.filter((r) => r.impact === 'High').length;

  const regTone = highUpcoming ? 'rose' : 'amber';

  return (
    <div className="space-y-7 animate-in fade-in-50 duration-200">
      {/* Header */}
      <header>
        <Link
          href="/sectors"
          className="mb-3 inline-flex items-center gap-1.5 rounded text-[13px] font-medium text-[#667085] transition-colors hover:text-[#101828] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint-ocean-ring)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All sectors
        </Link>
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <ToneIcon tone={sectorTone} icon={Icon} gradient size="lg" className="h-14 w-14 [&>svg]:h-7 [&>svg]:w-7" />
            <div className="min-w-0">
              <h1 className="font-heading text-[1.75rem] font-semibold leading-tight tracking-[-0.035em] text-[#101828] sm:text-[2rem]">
                {profile.label}
              </h1>
              <p className="mt-1 text-[14px] leading-relaxed text-[#667085]">{profile.tagline}</p>
            </div>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#E4E7EC] bg-white px-3 py-1.5 text-xs font-medium text-[#475467] shadow-[0_1px_2px_rgb(16_24_40/0.04)]">
            <LiveDot /> Live headlines refresh every 10 minutes
          </span>
        </div>
      </header>

      {/* Jump navigation */}
      <nav
        aria-label="Sections on this page"
        className="sticky top-16 z-30 -mx-1 flex gap-1.5 overflow-x-auto rounded-full border border-[#EEF0F3] bg-white/85 p-1.5 shadow-[0_8px_24px_-18px_rgb(16_24_40/0.3)] backdrop-blur-xl [scrollbar-width:none]"
      >
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className={cn(chipClass(false), 'shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint-ocean-ring)]')}
          >
            <span className={cn('h-1.5 w-1.5 rounded-full', s.dot)} aria-hidden="true" />
            {s.label}
          </a>
        ))}
      </nav>

      {/* Snapshot */}
      <section aria-label="Sector snapshot" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          tone="emerald"
          icon={TrendingUp}
          title="India market"
          value={profile.market.india[0]?.value || '—'}
          subtitle={profile.market.india[0] ? `${profile.market.india[0].period} · ${profile.market.india[0].source}` : undefined}
          emptyHint="Not tracked yet"
        />
        <StatCard
          tone="ocean"
          icon={Globe2}
          title="Global market"
          value={profile.market.global[0]?.value || '—'}
          subtitle={profile.market.global[0] ? `${profile.market.global[0].period} · ${profile.market.global[0].source}` : undefined}
          emptyHint="Not tracked yet"
        />
        <StatCard
          tone={regTone}
          icon={Gavel}
          title="Upcoming regulations"
          value={upcoming.length}
          trend={highUpcoming ? `${highUpcoming} high impact` : undefined}
          trendTone="rose"
          subtitle={highUpcoming ? undefined : 'No high-impact items'}
        />
        <StatCard
          tone="violet"
          icon={Building2}
          title="Our startups here"
          value={startups.length}
          subtitle={avgHealth !== null ? `Avg health ${avgHealth}/100` : 'No health scores yet'}
        />
      </section>

      {/* Charts */}
      <Section id="charts" icon={BarChart3} tone="neutral" title="At a glance" subtitle={`Live and tracked signals for ${profile.label}.`}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <HeadlineVolumeChart sector={profile.sector} />
          <CoverageByTopicChart sector={profile.sector} />
          <RegulatoryCalendarChart upcoming={upcoming} today={TODAY} />
          {healthChart.length >= 2 ? (
            <PortfolioHealthChart data={healthChart} />
          ) : (
            <ChartCard title="Health of our startups" icon={Activity} tone="emerald">
              <div className="flex h-48 items-center justify-center rounded-2xl border border-dashed border-[#E4E7EC] bg-[#FCFCFD]">
                {healthChart.length === 1 ? (
                  <EmptyState
                    size="compact"
                    icon={Activity}
                    tone={scoreTone(healthChart[0].health)}
                    title={`${healthChart[0].name} scores ${healthChart[0].health}/100.`}
                    hint="A comparison chart appears once two or more startups in this sector have scores."
                    className="py-4"
                  />
                ) : (
                  <EmptyState
                    size="compact"
                    icon={Activity}
                    tone="neutral"
                    title="No health scores for startups in this sector yet."
                    className="py-4"
                  />
                )}
              </div>
            </ChartCard>
          )}
        </div>
      </Section>

      {/* Regulations */}
      <Section id="regulations" icon={Gavel} tone={regTone} title="Regulations" subtitle="What is changing, when, and which of our startups it touches.">
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <RegList
            title="Upcoming regulations"
            icon={CalendarClock}
            tone="amber"
            items={upcoming}
            empty="No upcoming regulations tracked for this sector."
          />
          <RegList title="Latest in force" icon={CheckCircle2} tone="emerald" items={latest} empty="No recent regulations tracked." />
        </div>
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
          <Panel className="lg:col-span-1">
            <PanelTitle icon={Landmark} tone="amber">
              Key regulators
            </PanelTitle>
            <ul className="mt-4 space-y-3.5">
              {profile.regulators.map((r) => (
                <li key={r.name} className="text-xs">
                  <ExtLink href={r.url}>{r.name}</ExtLink>
                  <p className="mt-0.5 text-[#667085]">{r.role}</p>
                </li>
              ))}
            </ul>
          </Panel>
          <div className="lg:col-span-2">
            <LiveFeed
              sector={profile.sector}
              topic="regulation"
              tone={regTone}
              title="Live regulatory updates"
              description="Policy, rules and draft notifications in the news (last 30 days)."
            />
          </div>
        </div>
      </Section>

      {/* Market */}
      <Section id="market" icon={TrendingUp} tone="emerald" title="Market" subtitle="Size of the opportunity in India and globally, and how healthy the market is right now.">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <FigureCard title="India (TAM)" icon={LineChart} tone="emerald" figures={profile.market.india} research={researchLink(profile, 'India')} />
          <FigureCard title="Global (TAM)" icon={Globe2} tone="ocean" figures={profile.market.global} research={researchLink(profile, 'global')} />
        </div>
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
          <Panel>
            <div className="flex items-center justify-between gap-2">
              <PanelTitle icon={Activity} tone="emerald">
                Market health
              </PanelTitle>
              <GrowthBadge signal={profile.market.growthSignal} />
            </div>
            <div className="mt-4 rounded-2xl bg-[var(--tint-emerald-bg)] p-3.5 ring-1 ring-inset ring-[var(--tint-emerald-ring)]">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--tint-emerald-fg)]">
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" /> Tailwinds
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs text-[#344054]">
                {profile.market.drivers.map((d) => (
                  <li key={d} className="flex gap-2">
                    <span className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#10B981]" aria-hidden="true" />
                    {d}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-3 rounded-2xl bg-[var(--tint-rose-bg)] p-3.5 ring-1 ring-inset ring-[var(--tint-rose-ring)]">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--tint-rose-fg)]">
                <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" /> Headwinds
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs text-[#344054]">
                {profile.market.headwinds.map((d) => (
                  <li key={d} className="flex gap-2">
                    <span className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#F43F5E]" aria-hidden="true" />
                    {d}
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-3 text-[11px] text-[#98A2B3]">FITT analyst view · reviewed {profile.market.asOf}</p>
          </Panel>
          <div className="lg:col-span-2">
            <LiveFeed
              sector={profile.sector}
              topic="market"
              title="Live market news"
              description="Demand, deals and market moves in the sector (last 30 days)."
            />
          </div>
        </div>
      </Section>

      {/* Competitors */}
      <Section id="competitors" icon={Building2} tone="ocean" title="News & competitors" subtitle="What notable players in this space are doing.">
        <Panel>
          <PanelTitle icon={Building2} tone="ocean">
            Companies we track
          </PanelTitle>
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Tracked companies">
            {profile.competitors.map((c) => (
              <li key={c}>
                <span className="inline-flex items-center gap-2 rounded-full border border-[#E4E7EC] bg-white py-1 pl-1 pr-3 text-xs font-medium text-[#344054]">
                  <ToneAvatar name={c} size="xs" />
                  {c}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
        <LiveFeed
          sector={profile.sector}
          topic="competitors"
          title="Live competitor news"
          description="Launches, funding rounds and partnerships from the companies above (last 30 days)."
          limit={8}
        />
      </Section>

      {/* Funding */}
      <Section id="funding" icon={Wallet} tone="violet" title="Funding opportunities" subtitle="Government schemes to apply for, plus the latest funding calls and deals.">
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-1">
            <SchemeList title={`${profile.shortLabel} schemes`} icon={Wallet} schemes={profile.funding} />
            <SchemeList title="Open to all sectors" icon={Landmark} schemes={CROSS_SECTOR_FUNDING} />
          </div>
          <div className="lg:col-span-2">
            <LiveFeed
              sector={profile.sector}
              topic="funding"
              title="Live funding calls & deals"
              description="New grants, calls for proposals and funding rounds (last 30 days)."
              limit={8}
            />
          </div>
        </div>
      </Section>

      {/* Our startups */}
      <Section id="portfolio" icon={Building2} tone="emerald" title="Our startups in this sector" subtitle="Startups you can access in this sector, with their current health.">
        {portfolio.length === 0 ? (
          <EmptyState framed size="compact" icon={Building2} tone="neutral" title="None of your startups are in this sector yet." />
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {portfolio.map(({ startup, health, flags }) => {
              const hTone = TONES[health ? scoreTone(health.total) : 'neutral'];
              return (
                <li key={startup.id}>
                  <Link
                    href={`/startups/${startup.id}`}
                    className="group flex h-full flex-col rounded-[var(--card-radius)] border border-[var(--card-border)] bg-white p-5 shadow-[var(--shadow-card)] transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint-ocean-ring)]"
                  >
                    <div className="flex items-start gap-3">
                      <ToneAvatar name={startup.name} square />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-[#101828]">{startup.name}</div>
                        <div className="mt-0.5 line-clamp-1 text-xs text-[#667085]">{startup.oneLiner}</div>
                      </div>
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-[#98A2B3] transition-colors group-hover:text-[var(--tint-ocean-fg)]"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="mt-4 flex items-center gap-3">
                      <span className="whitespace-nowrap text-xs text-[#667085]">
                        Health <b className="font-semibold tabular-nums text-[#101828]">{health ? `${health.total}/100` : '—'}</b>
                      </span>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EEF1F5]">
                        {health && <span className={cn('block h-full rounded-full', hTone.solid)} style={{ width: `${health.total}%` }} />}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {health && <BandPill band={health.band} />}
                      <TonePill tone={flags ? 'rose' : 'emerald'}>
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        {flags} red flag{flags === 1 ? '' : 's'}
                      </TonePill>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </div>
  );
}

function Section({
  id,
  icon,
  tone,
  title,
  subtitle,
  children,
}: {
  id: string;
  icon: typeof Gavel;
  tone: Tone;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-32 space-y-4">
      <div className="flex items-center gap-3">
        <ToneIcon tone={tone} icon={icon} gradient />
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="font-heading text-[1.25rem] font-semibold leading-tight tracking-[-0.025em] text-[#101828]">
            {title}
          </h2>
          <p className="mt-0.5 text-[0.8125rem] text-[#667085]">{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

/** White card shell shared by the sector page's static panels. */
function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-[var(--card-radius)] border border-[var(--card-border)] bg-white p-5 shadow-[var(--shadow-card)]', className)}>
      {children}
    </div>
  );
}

function PanelTitle({ icon, tone, children, className }: { icon: typeof Gavel; tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <h3 className={cn('flex items-center gap-3 font-heading text-[0.9375rem] font-semibold tracking-[-0.015em] text-[#101828]', className)}>
      <ToneIcon tone={tone} icon={icon} size="sm" />
      {children}
    </h3>
  );
}

function RegList({
  title,
  icon,
  tone,
  items,
  empty,
}: {
  title: string;
  icon: typeof Gavel;
  tone: Tone;
  items: ScoredRegulation[];
  empty: string;
}) {
  return (
    <div className="overflow-hidden rounded-[var(--card-radius)] border border-[var(--card-border)] bg-white shadow-[var(--shadow-card)]">
      <div className="flex items-center gap-3 border-b border-[#F0F2F5] px-5 py-4">
        <PanelTitle icon={icon} tone={tone}>
          {title}
        </PanelTitle>
        <TonePill tone={items.length ? tone : 'neutral'} className="ml-auto tabular-nums">
          {items.length}
        </TonePill>
      </div>
      {items.length === 0 ? (
        <EmptyState size="compact" icon={icon} tone="neutral" title={empty} />
      ) : (
        <ul className="divide-y divide-[#F0F2F5]">
          {items.map((r) => (
            <li key={r.item.id} className="space-y-2 px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <ImpactBadge level={r.impact} />
                <span className="text-[11px] font-medium text-[#667085]">
                  {r.item.authority} · {r.item.status.charAt(0) + r.item.status.slice(1).toLowerCase()}
                </span>
              </div>
              <p className="text-[13px] font-semibold leading-snug text-[#101828]">{r.item.title}</p>
              <p className="text-xs leading-5 text-[#475467]">{r.item.summary}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#667085]">
                {r.keyDate && (
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="h-3 w-3" aria-hidden="true" />
                    {r.keyDate.label}: <b className="font-semibold text-[#344054]">{fmtDate(r.keyDate.date)}</b>
                  </span>
                )}
                <span>
                  Affects{' '}
                  <b className="font-semibold text-[#344054]">
                    {r.affected.length ? r.affected.map((s) => s.name).join(', ') : 'none of our startups'}
                  </b>
                </span>
              </div>
              {r.item.whatToCheck?.length > 0 && (
                <details className="group/check text-xs">
                  <summary className="w-fit cursor-pointer select-none rounded font-semibold text-[var(--tint-ocean-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint-ocean-ring)]">
                    What to check with founders
                  </summary>
                  <ul className="mt-2 space-y-1 rounded-xl bg-[var(--tint-ocean-bg)] p-3 text-[#344054] ring-1 ring-inset ring-[var(--tint-ocean-ring)]">
                    {r.item.whatToCheck.map((w) => (
                      <li key={w} className="flex gap-2">
                        <span className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" aria-hidden="true" />
                        {w}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FigureCard({
  title,
  icon,
  tone,
  figures,
  research,
}: {
  title: string;
  icon: typeof Gavel;
  tone: Tone;
  figures: MarketFigure[];
  research: string;
}) {
  return (
    <Panel>
      <PanelTitle icon={icon} tone={tone}>
        {title}
      </PanelTitle>
      {figures.length === 0 ? (
        <EmptyState
          size="compact"
          icon={icon}
          tone="neutral"
          title="Not tracked yet."
          hint="No verified figure has been added for this market."
          action={<ExtLink href={research} className="text-xs">Research latest reports</ExtLink>}
        />
      ) : (
        <ul className="mt-4 divide-y divide-[#F0F2F5]">
          {figures.map((f) => (
            <li key={f.label} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#344054]">{f.label}</div>
                <div className="mt-0.5 text-[11px] text-[#98A2B3]">
                  Source: <ExtLink href={f.url}>{f.source}</ExtLink>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className={cn('font-heading text-xl font-semibold tabular-nums tracking-[-0.03em]', TONES[tone].text)}>{f.value}</div>
                <div className="text-[11px] text-[#667085]">{f.period}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function SchemeList({ title, icon, schemes }: { title: string; icon: typeof Gavel; schemes: FundingScheme[] }) {
  return (
    <Panel>
      <PanelTitle icon={icon} tone="violet">
        {title}
      </PanelTitle>
      <ul className="mt-4 space-y-3">
        {schemes.map((s) => (
          <li key={s.name} className="rounded-2xl border border-[#EEF0F3] bg-[#FCFCFD] p-3.5 text-xs">
            <div className="font-semibold text-[#101828]">{s.name}</div>
            <div className="mt-0.5 text-[11px] text-[#667085]">{s.body}</div>
            <p className="mt-1.5 leading-5 text-[#475467]">{s.what}</p>
            <ExtLink href={s.url} className="mt-1.5 text-[11px]">
              Visit official site
            </ExtLink>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
