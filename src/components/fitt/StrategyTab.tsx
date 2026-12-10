import { FittTracker } from '@/types';
import styles from './fitt.module.css';
import { band, cx } from './helpers';
import { AlertTriangle, Lightbulb, ShieldAlert, TrendingUp, Workflow } from 'lucide-react';
import { ToneIcon, TonePill } from '@/lib/tones';
import { SectionTitle } from './SectionTitle';

import { HorizontalBarChartComponent } from './charts';

export function StrategyTab({ tracker }: { tracker: FittTracker }) {
  const s = tracker.swot;
  return (
    <section className={styles.panel}>
      <div className={cx(styles.grid, styles.g2e)}>
        <div className={cx(styles.swot, styles.swotS)}>
          <b><ToneIcon tone="emerald" icon={TrendingUp} gradient size="sm" />Strengths</b>
          <ol>{s.strengths.map((t, i) => <li key={i}>{t}</li>)}</ol>
        </div>
        <div className={cx(styles.swot, styles.swotW)}>
          <b><ToneIcon tone="rose" icon={AlertTriangle} gradient size="sm" />Weaknesses</b>
          <ol>{s.weaknesses.map((t, i) => <li key={i}>{t}</li>)}</ol>
        </div>
        <div className={cx(styles.swot, styles.swotO)}>
          <b><ToneIcon tone="ocean" icon={Lightbulb} gradient size="sm" />Opportunities</b>
          <ol>{s.opportunities.map((t, i) => <li key={i}>{t}</li>)}</ol>
        </div>
        <div className={cx(styles.swot, styles.swotT)}>
          <b><ToneIcon tone="amber" icon={ShieldAlert} gradient size="sm" />Threats</b>
          <ol>{s.threats.map((t, i) => <li key={i}>{t}</li>)}</ol>
        </div>
      </div>

      <div className={styles.card}>
        <SectionTitle icon={Workflow} tone="amber" aside={<TonePill tone="neutral">6 Stages Diagnostic</TonePill>}>
          Value chain &middot; score 1-5 &middot; red outline = bottleneck
        </SectionTitle>
        <div className={styles.vc}>
          {tracker.valueChain.map((v, i) => (
            <div className={cx(styles.vcs, v.bottleneck && styles.vcsBn)} key={v.stage}>
              <div className={styles.note}>Stage {i + 1}</div>
              <div style={{ fontWeight: 500 }}>{v.stage}</div>
              <div className={styles.track}>
                <i className={band(v.score, v.max)} style={{ width: `${(v.score / v.max) * 100}%` }} />
              </div>
              {v.score}/{v.max}{v.bottleneck ? ' · bottleneck' : ''}
            </div>
          ))}
        </div>

        <div className="mt-5 border-t border-[#F0F2F5] pt-1">
          <p className={styles.lbl2}>Value chain performance breakdown</p>
          <HorizontalBarChartComponent
            data={tracker.valueChain.map((v, i) => ({
              label: `${i + 1}. ${v.stage}`,
              value: v.score,
              max: v.max,
              color: v.bottleneck ? 'var(--weak)' : (v.score >= 4 ? 'var(--strong)' : 'var(--moderate)'),
              badge: v.bottleneck ? 'Bottleneck' : undefined,
            }))}
            height={220}
          />
        </div>
      </div>
    </section>
  );
}
