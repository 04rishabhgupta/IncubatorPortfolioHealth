'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/store';
import { Startup } from '@/types';
import { getLatestApprovedAssessment, getRunwayInfo, getLatestMetrics } from '@/lib/derived';
import { SEVERITY_META, summarizeRedFlags } from '@/lib/redFlags';
import { RunwayBadge } from '@/components/ui/runway-badge';
import { cn, formatINR } from '@/lib/utils';
import { BandPill, TONES, TonePill, ToneAvatar, chipClass, type Tone } from '@/lib/tones';
import {
  Sparkles,
  ShieldAlert,
  Award,
  ExternalLink,
  Check,
  GitCompareArrows,
  HeartPulse,
  BarChart3,
  Hourglass,
  Wallet,
  Layers,
  FlaskConical,
  Handshake,
  CheckCircle2,
  Quote,
  ChevronDown,
} from 'lucide-react';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

interface StartupComparisonProps {
  availableStartups: Startup[];
  initialSelectedIds?: string[];
}

/** Left-hand label of a comparison row, with a small tinted icon. */
function RowLabel({ icon: Icon, tone, children, className }: { icon: typeof Sparkles; tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5 pr-2 text-xs font-semibold text-ink-700', className)}>
      <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', TONES[tone].soft)}>
        <Icon className="h-3.5 w-3.5" aria-hidden />
      </span>
      {children}
    </div>
  );
}

function LeaderTag({ children }: { children: React.ReactNode }) {
  return (
    <TonePill tone="emerald" className="mt-1.5 px-2 text-[10px]">
      <Award className="h-3 w-3" aria-hidden />
      {children}
    </TonePill>
  );
}

function ScoreBar({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <div>
      <div className="flex justify-between tabular-nums text-ink-500">
        <span>{label}</span>
        <b className="font-semibold text-ink-900">
          {value}/{max}
        </b>
      </div>
      <div className="mt-1 h-1 overflow-hidden rounded-full bg-ink-50">
        <div className={cn('h-full rounded-full', TONES.violet.solid)} style={{ width: `${Math.max(0, Math.min(100, (value / max) * 100))}%` }} />
      </div>
    </div>
  );
}

export function StartupComparison({ availableStartups, initialSelectedIds }: StartupComparisonProps) {
  const { metrics, assessments } = useStore();

  // Pick default initial startups (e.g. s31 Indigotex + first 1-2 others)
  const defaultSelection =
    initialSelectedIds && initialSelectedIds.length >= 2
      ? initialSelectedIds.slice(0, 4)
      : availableStartups.slice(0, Math.min(3, availableStartups.length)).map((s) => s.id);

  const [pickedIds, setSelectedIds] = useState<string[]>(defaultSelection);

  // The startup list can arrive after first render (store hydration swaps seed data for
  // live rows), which would leave the initial picks pointing at nothing. Keep only picks
  // that still exist, and fall back to the default selection when none do.
  const availableIds = new Set(availableStartups.map((s) => s.id));
  const stillValid = pickedIds.filter((id) => availableIds.has(id));
  const selectedIds = stillValid.length > 0 ? stillValid : defaultSelection.filter((id) => availableIds.has(id));

  const toggleStartup = (id: string) => {
    if (selectedIds.includes(id)) {
      if (selectedIds.length > 2) {
        setSelectedIds(selectedIds.filter((item) => item !== id));
      }
    } else {
      if (selectedIds.length < 4) {
        setSelectedIds([...selectedIds, id]);
      }
    }
  };

  const selectedStartups = availableStartups.filter((s) => selectedIds.includes(s.id));

  // Determine leaders for highlights
  const healthScores = selectedStartups.map((s) => {
    const ass = getLatestApprovedAssessment(s.id, assessments);
    return { id: s.id, score: ass?.total || 0 };
  });
  const maxHealthId = healthScores.reduce((max, cur) => (cur.score > max.score ? cur : max), healthScores[0])?.id;

  const investScores = selectedStartups.map((s) => ({
    id: s.id,
    score: s.investibility?.total || 0,
  }));
  const maxInvestId = investScores.reduce((max, cur) => (cur.score > max.score ? cur : max), investScores[0])?.id;

  // Only startups with a calculable runway can lead (no metrics / no burn used to read as 99 months).
  const runways = selectedStartups
    .map((s) => ({ id: s.id, info: getRunwayInfo(s.id, metrics) }))
    .filter((r) => r.info.months !== null);
  const maxRunwayId =
    runways.length > 1 ? runways.reduce((max, cur) => (cur.info.months! > max.info.months! ? cur : max), runways[0]).id : undefined;
  const [flagsOpen, setFlagsOpen] = useState(false);

  const row = 'grid grid-cols-5 px-5 py-4 transition-colors';

  return (
    <div className="space-y-6">
      {/* Startup selector bar */}
      <Card tone="ocean">
        <CardContent className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <CardTitle>
            <GitCompareArrows />
            <span className="min-w-0">
              <span className="block">Select Startups to Compare (2 - 4 Ventures)</span>
              <span className="mt-0.5 block font-sans text-[0.8125rem] font-normal leading-5 tracking-normal text-ink-500">
                Side-by-side benchmark of Health, Investibility Grade, TRL, Runway, and AI Red Flags.
              </span>
            </span>
          </CardTitle>

          <div className="flex flex-wrap gap-1.5">
            {availableStartups.map((s) => {
              const isSelected = selectedIds.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleStartup(s.id)}
                  aria-pressed={isSelected}
                  className={cn(chipClass(isSelected), 'pl-1')}
                >
                  <ToneAvatar name={s.name} size="xs" className={cn(isSelected && 'ring-2 ring-white/40')} />
                  <span>{s.name}</span>
                  {isSelected && <Check className="h-3.5 w-3.5" aria-hidden />}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {selectedStartups.length === 0 && (
        <EmptyState
          framed
          icon={GitCompareArrows}
          title={availableStartups.length === 0 ? 'No startups to compare yet' : 'No startups selected'}
          hint={
            availableStartups.length === 0
              ? 'Startups in your portfolio will appear here for benchmarking.'
              : 'Pick two to four startups above to see them side by side.'
          }
        />
      )}

      {/* Comparison Grid */}
      {selectedStartups.length > 0 && (
        <div className="overflow-x-auto rounded-[var(--card-radius)] border border-[var(--card-border)] bg-surface shadow-[var(--shadow-card)]">
          <div className="min-w-[760px] divide-y divide-ink-50">
            {/* Header Row: Company Names & Action Links */}
            <div className={cn(row, 'items-center bg-ink-25')}>
              <div className="text-xs font-semibold text-ink-600">Metrics & Dimensions</div>
              {selectedStartups.map((s) => (
                <div key={s.id} className="flex min-w-0 items-center gap-2.5 px-3">
                  <ToneAvatar name={s.name} square size="sm" />
                  <div className="min-w-0">
                    <Link
                      href={`/startups/${s.id}`}
                      className="flex items-center gap-1 text-sm font-semibold text-ink-900 transition-colors hover:text-[var(--tint-ocean-fg)]"
                    >
                      <span className="truncate">{s.name}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 text-ink-400" />
                    </Link>
                    <div className="truncate text-[11px] text-ink-500">{s.oneLiner}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Section: Overall Investibility & Health */}
            <div className={cn(row, 'items-center hover:bg-ink-25')}>
              <RowLabel icon={Sparkles} tone="violet">
                Investibility Rating
              </RowLabel>
              {selectedStartups.map((s) => {
                const inv = s.investibility;
                const isBest = s.id === maxInvestId;
                const gradeGood = inv?.grade === 'A+' || inv?.grade === 'A';
                return (
                  <div key={s.id} className="px-3">
                    <div className="flex items-center gap-2">
                      <span className="font-heading text-2xl font-semibold tabular-nums tracking-[-0.03em] text-ink-900">
                        {inv?.total ?? 75}
                        <span className="text-sm font-medium text-ink-400">/100</span>
                      </span>
                      {gradeGood ? (
                        <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold text-white shadow-[0_4px_10px_-6px_rgb(124_58_237/0.8)]', TONES.violet.grad)}>
                          Grade {inv?.grade ?? 'A'}
                        </span>
                      ) : (
                        <TonePill tone="violet">Grade {inv?.grade ?? 'A'}</TonePill>
                      )}
                    </div>
                    {isBest && <LeaderTag>Best Investibility</LeaderTag>}
                  </div>
                );
              })}
            </div>

            <div className={cn(row, 'items-center hover:bg-ink-25')}>
              <RowLabel icon={HeartPulse} tone="emerald">
                Health Assessment
              </RowLabel>
              {selectedStartups.map((s) => {
                const ass = getLatestApprovedAssessment(s.id, assessments);
                const isBest = s.id === maxHealthId;
                return (
                  <div key={s.id} className="px-3">
                    <div className="flex items-center gap-2">
                      <span className="font-heading text-xl font-semibold tabular-nums tracking-[-0.02em] text-ink-900">{ass?.total ?? '-'}</span>
                      {ass && <BandPill band={ass.band} />}
                    </div>
                    {isBest && <LeaderTag>Top Health Score</LeaderTag>}
                  </div>
                );
              })}
            </div>

            {/* Section: Investibility Breakdown */}
            <div className={cn(row, 'items-center bg-ink-25')}>
              <RowLabel icon={BarChart3} tone="violet">
                Investibility Breakdown
              </RowLabel>
              {selectedStartups.map((s) => {
                const b = s.investibility?.breakdown;
                return (
                  <div key={s.id} className="space-y-2 px-3 text-xs">
                    <ScoreBar label="Team:" value={b?.teamScore ?? 16} max={20} />
                    <ScoreBar label="Market:" value={b?.marketScore ?? 18} max={25} />
                    <ScoreBar label="Tech / IP:" value={b?.technologyScore ?? 17} max={20} />
                    <ScoreBar label="Financial:" value={b?.financialScore ?? 14} max={20} />
                    <ScoreBar label="Traction:" value={b?.tractionScore ?? 10} max={15} />
                  </div>
                );
              })}
            </div>

            {/* Section: Financials & Runway */}
            <div className={cn(row, 'items-center hover:bg-ink-25')}>
              <RowLabel icon={Hourglass} tone="amber">
                Cash Runway
              </RowLabel>
              {selectedStartups.map((s) => {
                const isBest = s.id === maxRunwayId;
                return (
                  <div key={s.id} className="px-3">
                    <RunwayBadge info={getRunwayInfo(s.id, metrics)} size="lg" />
                    {isBest && (
                      <div>
                        <LeaderTag>Longest Runway</LeaderTag>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className={cn(row, 'items-center hover:bg-ink-25')}>
              <RowLabel icon={Wallet} tone="emerald">
                Cash & Net Burn
              </RowLabel>
              {selectedStartups.map((s) => {
                const m = getLatestMetrics(s.id, metrics);
                return (
                  <div key={s.id} className="space-y-1 px-3 text-xs">
                    <div className="text-ink-500">
                      Cash: <b className={cn('font-semibold tabular-nums', TONES.emerald.text)}>{formatINR(m?.cashBalance || 0)}</b>
                    </div>
                    <div className="text-ink-500">
                      Burn: <b className="font-semibold tabular-nums text-ink-900">{formatINR(m?.monthlyBurn || 0)}/mo</b>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Section: Stage, Sector & TRL */}
            <div className={cn(row, 'items-center hover:bg-ink-25')}>
              <RowLabel icon={Layers} tone="ocean">
                Sector & Stage
              </RowLabel>
              {selectedStartups.map((s) => (
                <div key={s.id} className="space-y-1.5 px-3 text-xs">
                  <TonePill tone="neutral" className="px-2 text-[10px]">
                    {s.sector}
                  </TonePill>
                  <div className="capitalize text-ink-600">{s.stage.replace(/_/g, ' ').toLowerCase()}</div>
                </div>
              ))}
            </div>

            <div className={cn(row, 'items-center hover:bg-ink-25')}>
              <RowLabel icon={FlaskConical} tone="ocean">
                TRL & IP Status
              </RowLabel>
              {selectedStartups.map((s) => (
                <div key={s.id} className="space-y-1.5 px-3 text-xs">
                  <div className="font-semibold text-ink-900">TRL Level {s.trl}</div>
                  <div className="flex items-center gap-1.5">
                    <TonePill tone="neutral" className="px-2 text-[10px]">
                      {s.ipStatus}
                    </TonePill>
                    {s.ipOwnershipClear ? (
                      <span className={cn('text-[10px] font-semibold', TONES.emerald.text)}>Title Clear</span>
                    ) : (
                      <span className={cn('text-[10px] font-semibold', TONES.amber.text)}>Lic. Pending</span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className={cn(row, 'items-center hover:bg-ink-25')}>
              <RowLabel icon={Handshake} tone="emerald">
                Commercial Signal
              </RowLabel>
              {selectedStartups.map((s) => (
                <div key={s.id} className="px-3">
                  <TonePill
                    tone={s.commercialSignal === 'PAYING' ? 'emerald' : s.commercialSignal === 'PILOT_LOI' ? 'ocean' : 'neutral'}
                    dot
                    className="text-[10px]"
                  >
                    {s.commercialSignal}
                  </TonePill>
                </div>
              ))}
            </div>

            {/* Section: Red Flags: severity summary, full list on demand (one toggle keeps columns aligned) */}
            <div className={cn(row, 'items-start bg-[color-mix(in_oklab,var(--tint-rose-bg)_55%,transparent)]')}>
              <div className="space-y-2 pr-2">
                <RowLabel icon={ShieldAlert} tone="rose" className={cn('pt-0.5', TONES.rose.text)}>
                  Active AI Red Flags
                </RowLabel>
                {selectedStartups.some((s) => (s.aiAnalysis?.redFlags || []).length > 0) && (
                  <button
                    type="button"
                    onClick={() => setFlagsOpen((o) => !o)}
                    aria-expanded={flagsOpen}
                    className="ml-[38px] inline-flex items-center gap-1 rounded-md text-[11px] font-semibold text-[var(--tint-rose-fg)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint-rose-ring)]"
                  >
                    {flagsOpen ? 'Hide details' : 'Show details'}
                    <ChevronDown className={cn('h-3 w-3 transition-transform', flagsOpen && 'rotate-180')} aria-hidden />
                  </button>
                )}
              </div>
              {selectedStartups.map((s) => {
                const flags = s.aiAnalysis?.redFlags || [];
                const { parsed, counts } = summarizeRedFlags(flags);
                return (
                  <div key={s.id} className="space-y-2 px-3">
                    {flags.length === 0 ? (
                      <span className={cn('inline-flex items-center gap-1 pt-1.5 text-xs font-medium', TONES.emerald.text)}>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                        None detected
                      </span>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {counts.map((c) => (
                            <TonePill key={c.severity} tone={SEVERITY_META[c.severity].tone} dot className="px-2 text-[10px]">
                              {c.count} {SEVERITY_META[c.severity].label.toLowerCase()}
                            </TonePill>
                          ))}
                        </div>
                        {!flagsOpen ? (
                          <button
                            type="button"
                            onClick={() => setFlagsOpen(true)}
                            aria-expanded={false}
                            className="block text-left text-[11px] leading-snug text-ink-600 hover:text-ink-900"
                          >
                            {parsed
                              .slice(0, 2)
                              .map((f) => f.kind)
                              .join(' · ')}
                            {parsed.length > 2 ? ` · +${parsed.length - 2} more` : ''}
                            <span className="mt-1 block font-semibold text-[var(--tint-rose-fg)]">Show all {parsed.length}</span>
                          </button>
                        ) : (
                          <ul className="space-y-1.5">
                            {parsed.map((f, i) => (
                              <li key={i} className="rounded-lg bg-surface px-2 py-1.5 text-[11px] leading-snug ring-1 ring-inset ring-ink-100">
                                <span className="flex items-center gap-1.5 font-semibold text-ink-900">
                                  <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', TONES[SEVERITY_META[f.severity].tone].solid)} aria-hidden />
                                  {f.kind}
                                  <span className="sr-only">({SEVERITY_META[f.severity].label} severity)</span>
                                </span>
                                {f.detail && <span className="mt-0.5 block text-ink-600">{f.detail}</span>}
                              </li>
                            ))}
                          </ul>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Section: AI Thesis & Recommendation */}
            <div className={cn(row, 'items-start bg-ink-25')}>
              <RowLabel icon={Quote} tone="violet" className="pt-0.5">
                AI Thesis / Summary
              </RowLabel>
              {selectedStartups.map((s) => (
                <div key={s.id} className="px-3">
                  <p className="border-l-2 border-[var(--tint-violet-ring)] pl-3 text-xs italic leading-relaxed text-ink-600">
                    &ldquo;{s.aiAnalysis?.thesis || `${s.name} demonstrates solid technical traction.`}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
