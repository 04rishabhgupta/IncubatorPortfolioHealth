import { FittTracker } from '@/types';
import styles from './fitt.module.css';
import { Bars } from './Bars';
import { cx } from './helpers';
import { BarChart3, ClipboardList, Radar, Target } from 'lucide-react';
import { TonePill } from '@/lib/tones';
import { SectionTitle } from './SectionTitle';
import { RadarChartComponent, FunnelChartComponent, HorizontalBarChartComponent } from './charts';

export function SixMonthReviewTab({ tracker }: { tracker: FittTracker }) {
  const review = tracker.sixMonthReviews[tracker.sixMonthReviews.length - 1];
  const porterTotal = review.porter.reduce((a, p) => a + p.score, 0);
  const porterMax = review.porter.reduce((a, p) => a + p.max, 0);
  const ms = review.marketSizing;

  return (
    <section className={styles.panel}>
      <div className={cx(styles.grid, styles.g2e)}>
        <div className={styles.card}>
          <SectionTitle icon={BarChart3} tone="ocean">Supporting scores (not weighted)</SectionTitle>
          <HorizontalBarChartComponent
            data={review.supporting.map(p => ({ label: p.label, value: p.score, max: p.max }))}
            height={240}
          />
        </div>
        <div className={styles.card}>
          <SectionTitle
            icon={Radar}
            tone="violet"
            aside={<TonePill tone="violet" className="tabular-nums">{porterTotal} / {porterMax} pts</TonePill>}
          >
            Porter&rsquo;s 5 forces
          </SectionTitle>
          <RadarChartComponent
            data={review.porter.map(p => ({
              dimension: p.label,
              score: p.score,
              fullMark: p.max,
            }))}
            height={260}
          />
        </div>
      </div>

      <div className={cx(styles.grid, styles.g2e)}>
        <div className={styles.card}>
          <SectionTitle icon={Target} tone="ocean">Market sizing (₹ Cr)</SectionTitle>
          <FunnelChartComponent
            stages={[
              { label: 'TAM', name: 'Total Addressable Market', value: ms.tamCr },
              { label: 'SAM', name: 'Serviceable Addressable Market', value: ms.samCr },
              { label: 'SOM', name: 'Serviceable Obtainable Market', value: ms.somCr },
            ]}
            cagr={ms.cagrPct}
            note={ms.note}
          />
        </div>
        <div className={styles.card}>
          <SectionTitle icon={ClipboardList} tone="violet">Section detail</SectionTitle>
          {review.sections.map((s, i) => (
            <details className={styles.details} key={s.label} open={i === 0}>
              <summary>{s.label} · {s.total} / {s.max}</summary>
              <Bars width={150} rows={s.params.map(p => ({ name: p.label, value: p.score, max: p.max }))} />
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
