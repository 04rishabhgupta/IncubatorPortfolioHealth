import { FittTracker, MonthlyMetrics, Startup } from '@/types';
import { BarChart3, Flag, Flame, Gauge, Hourglass, Landmark, ListChecks, Sparkles, TrendingUp, Wallet, Workflow } from 'lucide-react';
import { ToneIcon, TonePill } from '@/lib/tones';
import styles from './fitt.module.css';
import { NeedsAttention } from './NeedsAttention';
import { Kpi } from './Kpi';
import { SectionTitle } from './SectionTitle';
import { cx, fmtLakh, fmtLakhVal, fmtCr, overallBandLabel, monthLabel } from './helpers';

import { HorizontalBarChartComponent } from './charts';

export function OverviewTab({ startupId, tracker, latestMetrics, runway, founderName, actor, investibility }: {
  startupId: string;
  tracker: FittTracker;
  latestMetrics?: MonthlyMetrics;
  runway: number;
  founderName: string;
  actor: string;
  investibility?: Startup['investibility'];
}) {
  const lastReview = tracker.sixMonthReviews[tracker.sixMonthReviews.length - 1];
  const lastCheckin = tracker.monthlyCheckins[tracker.monthlyCheckins.length - 1];
  const overallPct = Math.round(lastReview.overallPct);

  const bottlenecks = tracker.valueChain
    .filter(s => s.bottleneck)
    .sort((a, b) => (a.score / a.max) - (b.score / b.max))
    .slice(0, 3)
    .map((s, i) => ({ ...s, ordinal: i + 1 }));

  const scoreTone = overallPct >= 75 ? 'emerald' : overallPct >= 60 ? 'amber' : 'rose';
  const runwayTone = runway < 3 ? 'rose' : runway < 6 ? 'amber' : 'emerald';
  const activeRedFlags = tracker.redFlags.filter((f) => f.value).length;

  return (
    <section className={styles.panel}>
      <div className={cx(styles.grid, styles.kpis3)}>
        <Kpi
          tone={scoreTone}
          icon={Gauge}
          label="Overall score"
          value={`${overallPct}%`}
          note={<span className={styles.kpiPill}>{overallBandLabel(overallPct)}</span>}
        />
        <Kpi
          tone="ocean"
          icon={Wallet}
          label="Cash in bank"
          value={latestMetrics ? fmtLakh(latestMetrics.cashBalance) : '-'}
          note={lastCheckin?.cashNote}
        />
        <Kpi
          tone="amber"
          icon={Flame}
          label="Monthly burn"
          value={latestMetrics ? fmtLakh(latestMetrics.monthlyBurn) : '-'}
          note={lastCheckin && monthLabel(lastCheckin.month)}
        />
        <Kpi tone={runwayTone} icon={Hourglass} label="Runway" value={`${runway.toFixed(2)} m`} note={lastCheckin?.runwayPmViewNote} />
        <Kpi
          tone="emerald"
          icon={TrendingUp}
          label="Revenue Q1 FY27"
          value={lastCheckin ? fmtLakhVal(lastCheckin.q1RevenueLakh) : '-'}
          note={lastCheckin && `target ${fmtLakhVal(lastCheckin.q1RevenueTargetLakh)}`}
        />
        <Kpi
          tone="violet"
          icon={Landmark}
          label="Pre-money"
          value={fmtCr(tracker.baseline.currentPreMoneyCr)}
          note={`down from ${fmtCr(tracker.baseline.previousPreMoneyCr)}`}
        />
      </div>

      {/* AI Investibility & Red Flag Summary Bar */}
      <div className={cx(styles.card, 'flex flex-wrap items-center justify-between gap-3 !border-[var(--tint-violet-ring)] !bg-[linear-gradient(100deg,var(--tint-violet-bg),var(--color-surface)_62%)]')}>
        <div className="flex min-w-0 flex-[1_1_420px] flex-wrap items-center gap-3">
          <ToneIcon tone="violet" icon={Sparkles} gradient size="sm" />
          <span className="inline-flex items-center rounded-full bg-[image:var(--grad-violet)] px-3 py-1 text-[13px] font-semibold text-white shadow-[0_8px_18px_-10px_rgb(124_58_237/0.8)]">
            {investibility ? `AI Investibility: ${investibility.total}/100 (Grade ${investibility.grade})` : 'AI Investibility: Pending Analysis'}
          </span>
          <span className="min-w-0 flex-[1_1_260px] text-[12.5px] leading-relaxed text-ink-600">
            Institutional syndicate readiness evaluated across Team, Market TAM, Patent IP, and Capital Efficiency.
          </span>
        </div>
        <TonePill tone="rose" dot>
          {activeRedFlags} Active Red Flags
        </TonePill>
      </div>

      <NeedsAttention startupId={startupId} tracker={tracker} founderName={founderName} actor={actor} />

      <div className={cx(styles.grid, styles.g2)}>
        <div className={styles.card}>
          <SectionTitle icon={BarChart3} tone="ocean">Section scores (weighted) · bands at 45 / 60 / 75%</SectionTitle>
          <HorizontalBarChartComponent
            data={lastReview.sections.map(s => ({
              label: `${s.label} (${s.weightPct}%)`,
              value: s.total,
              max: s.max,
            }))}
            showTicks
          />
        </div>
        <div className={styles.card}>
          <SectionTitle icon={Flag} tone="rose">Red flags this month</SectionTitle>
          <div className={styles.flags}>
            {tracker.redFlags.map((f, i) => (
              <div className={cx(styles.flag, f.value ? styles.flagYes : styles.flagNo)} key={i}>{f.text}</div>
            ))}
          </div>
        </div>
      </div>

      <div className={cx(styles.grid, styles.g2e)}>
        <div className={styles.card}>
          <SectionTitle icon={Workflow} tone="amber">Top bottlenecks (value chain)</SectionTitle>
          <HorizontalBarChartComponent
            data={bottlenecks.map(b => ({
              label: `${b.ordinal}. ${b.stage}`,
              value: b.score,
              max: b.max,
              color: 'var(--weak)',
              badge: 'Bottleneck',
            }))}
            height={150}
          />
        </div>
        <div className={styles.card}>
          <SectionTitle icon={ListChecks} tone="ocean">Next PM actions</SectionTitle>
          <table className={styles.table}>
            <tbody>
              {tracker.nextPmActions.map((a, i) => (
                <tr key={i}><td className="font-medium !text-ink-900">{a.label}</td><td className={cx(styles.note, 'whitespace-nowrap text-right')}>{a.note}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
