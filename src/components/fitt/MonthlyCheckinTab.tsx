import { FittTracker } from '@/types';
import { Boxes, Flame, PackageCheck, PieChart, Percent, TrendingUp, Users } from 'lucide-react';
import { Kpi } from './Kpi';
import { SectionTitle } from './SectionTitle';
import styles from './fitt.module.css';
import { cx, fmtLakh, monthLabel } from './helpers';

import { HorizontalBarChartComponent, GaugeChartComponent } from './charts';

export function MonthlyCheckinTab({ tracker }: { tracker: FittTracker }) {
  const checkin = tracker.monthlyCheckins[tracker.monthlyCheckins.length - 1];
  const stages: Array<'Deck' | 'Pitching' | 'Term sheet' | 'Closed'> = ['Deck', 'Pitching', 'Term sheet', 'Closed'];

  return (
    <section className={styles.panel}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <span className={styles.note}>Month</span>
        <select className={styles.monthSelect} defaultValue={checkin.month}>
          <option value={checkin.month}>{monthLabel(checkin.month)}</option>
        </select>
        <span className={styles.note}>Future months are appended here; charts become trends.</span>
      </div>

      <div className={cx(styles.grid, styles.kpis)}>
        <Kpi tone="emerald" icon={TrendingUp} label="Monthly revenue" value={fmtLakh(checkin.monthlyRevenue)} note={checkin.monthlyRevenueNote} />
        <Kpi tone="amber" icon={Flame} label="Monthly burn" value={fmtLakh(checkin.monthlyBurn)} />
        <Kpi tone="ocean" icon={Users} label="Paying customers" value={checkin.payingCustomers} note={checkin.payingCustomersNote} />
        <Kpi tone="violet" icon={Percent} label="Gross margin" value={`${checkin.grossMarginPct}%`} note={checkin.grossMarginNote} />
        <Kpi tone="brand" icon={Boxes} label="Product stage" value={checkin.productStage} note={checkin.productStageNote} />
      </div>

      <div className={cx(styles.grid, styles.g2)}>
        <div className={styles.card}>
          <SectionTitle icon={PackageCheck} tone="emerald">Order pipeline (₹ lakh)</SectionTitle>
          <HorizontalBarChartComponent
            data={checkin.orderPipeline.map(o => ({
              label: o.name,
              value: o.amountLakh,
              max: o.capLakh,
              color: o.tone === 'strong' ? 'var(--chart-3)' : o.tone === 'moderate' ? 'var(--chart-1)' : 'var(--chart-4)',
              unit: ' L',
              badge: o.tone === 'strong' ? 'Executed' : o.tone === 'moderate' ? 'In Progress' : 'PO Awaited',
            }))}
            valuePrefix="₹"
            valueSuffix="L"
            height={200}
          />
        </div>
        <div className={styles.card}>
          <SectionTitle icon={PieChart} tone="amber">Customer concentration</SectionTitle>
          <GaugeChartComponent
            value={checkin.customerConcentrationPct}
            title="Single Buyer Risk"
            subtitle={checkin.customerConcentrationNote}
            threshold={50}
            dangerAbove
          />
          <p className={styles.lbl2}>Fundraising status</p>
          <div className={styles.chips}>
            {stages.map((s, i) => (
              <span
                key={s}
                className={cx(
                  styles.chip,
                  s === checkin.fundraisingStage
                    ? styles.chipInfo
                    : i < stages.indexOf(checkin.fundraisingStage) && styles.chipDone,
                )}
              >
                {s}
              </span>
            ))}
          </div>
          <div style={{ fontSize: 13, marginTop: 10, color: 'var(--color-ink-700)' }}>{checkin.fundraisingNote}</div>
        </div>
      </div>

      <div className={styles.card}>
        <details className={styles.details} open>
          <summary>Technology</summary>
          <p className={styles.note}>{checkin.technology}</p>
        </details>
        <details className={styles.details}>
          <summary>Pitch materials</summary>
          <p className={styles.note}>{checkin.pitchMaterials}</p>
        </details>
        <details className={styles.details}>
          <summary>GTM progress</summary>
          <p className={styles.note}>{checkin.gtmProgress}</p>
        </details>
        <details className={styles.details}>
          <summary>PM notes</summary>
          <p className={styles.note}>{checkin.pmNotes}</p>
        </details>
      </div>
    </section>
  );
}
