'use client';

import Link from 'next/link';
import { useStore } from '@/store';
import { TODAY } from '@/lib/clock';
import { generateInsights } from '@/lib/insights';
import { regulatory as seedRegulatory } from '@/data/seed/regulatory';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { TONES, TonePill, ToneAvatar, ToneIcon, type AccentTone } from '@/lib/tones';
import { cn, plural } from '@/lib/utils';
import type { Startup } from '@/types';
import { Sparkles, ShieldAlert, Scale, Users } from 'lucide-react';

/** Portfolio > Insights: AI diagnostics, regulatory mandates and risk signals for the user's startups. */
export function PortfolioInsights({ startups }: { startups: Startup[] }) {
  const { metrics, assessments, mentorMatches, mentors, regulatoryItems } = useStore();
  const activeRegulatory = regulatoryItems && regulatoryItems.length > 0 ? regulatoryItems : seedRegulatory;
  const insights = generateInsights(startups, activeRegulatory, metrics, assessments, mentors, mentorMatches, TODAY);

  const insightStyle: Record<string, { tone: AccentTone; icon: typeof Users }> = {
    PORTFOLIO_RISK: { tone: 'rose', icon: ShieldAlert },
    REGULATORY: { tone: 'amber', icon: Scale },
    MENTOR_RECOMMENDATION: { tone: 'violet', icon: Users },
  };

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">

      <div className="space-y-5">
        <div className="flex flex-col gap-3 rounded-2xl border border-[var(--tint-violet-ring)] bg-[linear-gradient(135deg,var(--tint-violet-bg)_0%,var(--color-surface)_75%)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className={cn('flex items-center gap-3 text-[13px] leading-5', TONES.violet.text)}>
            <ToneIcon tone="violet" icon={Sparkles} gradient size="sm" />
            <span>
              <b className="font-semibold">AI Diagnostics & Regulatory Intelligence Feed:</b> Grounded in database-synced regulatory mandates and portfolio performance.
            </span>
          </div>
          <TonePill tone="emerald" dot className="self-start sm:self-auto">
            Database Feed Active
          </TonePill>
        </div>
        {insights.length === 0 && (
          <EmptyState
            framed
            icon={Sparkles}
            tone="violet"
            title="No signals right now"
            hint="Regulatory, risk and mentor diagnostics for your startups will appear here."
          />
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights.map((ins) => {
            const { tone, icon: Icon } = insightStyle[ins.category] ?? { tone: 'ocean' as AccentTone, icon: Sparkles };
            return (
              <Card key={ins.id} tone={tone} accent>
                <CardHeader className="gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <TonePill tone={tone} dot className="capitalize">
                      {ins.category.replace(/_/g, ' ').toLowerCase()}
                    </TonePill>
                    <span className="text-xs font-medium text-ink-500">
                      {plural(ins.startupsAffected.length, 'startup')} affected
                    </span>
                  </div>
                  <CardTitle className="text-[0.9375rem] leading-snug">
                    <Icon />
                    {ins.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-3">
                  <div className="rounded-xl bg-ink-25 px-3.5 py-3 text-[13px] leading-relaxed text-ink-600">
                    <b className="font-semibold text-ink-900">Why it matters:</b> {ins.whyItMatters}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ins.startupsAffected.map((s) => (
                      <Link
                        key={s.id}
                        href={`/startups/${s.id}`}
                        className="inline-flex h-7 items-center gap-1.5 rounded-full border border-ink-200 bg-surface pl-0.5 pr-2.5 text-xs font-medium text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-900"
                      >
                        <ToneAvatar name={s.name} size="xs" />
                        {s.name}
                      </Link>
                    ))}
                  </div>
                  <div className="mt-auto flex justify-end pt-1">
                    <Button variant="outline" size="sm">
                      {ins.suggestedAction.label}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
