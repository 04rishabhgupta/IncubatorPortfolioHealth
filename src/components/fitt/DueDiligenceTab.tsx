import type React from 'react';
import { FittDDSection, FittTracker } from '@/types';
import styles from './fitt.module.css';
import { cx } from './helpers';
import { CircleCheck, CircleSlash, ShieldAlert, ShieldCheck } from 'lucide-react';
import { TonePill, type Tone } from '@/lib/tones';
import { Kpi } from './Kpi';
import { SectionTitle } from './SectionTitle';

function counts(items: FittDDSection['items']) {
  const compliant = items.filter(i => i.status === 'COMPLIANT').length;
  const issue = items.filter(i => i.status === 'ISSUE').length;
  const waived = items.filter(i => i.status === 'WAIVED').length;
  return { compliant, issue, waived, total: items.length };
}

const STATUS_LABEL: Record<string, string> = { COMPLIANT: 'Compliant', ISSUE: 'Issue found', WAIVED: 'Waived' };
const STATUS_TONE: Record<string, Tone> = { COMPLIANT: 'emerald', ISSUE: 'rose', WAIVED: 'neutral' };

export function DueDiligenceTab({ tracker }: { tracker: FittTracker }) {
  const all = tracker.dueDiligence.flatMap(s => s.items);
  const totals = counts(all);

  return (
    <section className={styles.panel}>
      <div className={cx(styles.grid, styles.kpis)}>
        <Kpi tone="emerald" icon={CircleCheck} label="Compliant" value={totals.compliant} />
        <Kpi tone="rose" icon={ShieldAlert} label="Issue found" value={totals.issue} />
        <Kpi tone="brand" icon={CircleSlash} label="Waived" value={totals.waived} />
      </div>

      <div className={styles.card}>
        <SectionTitle icon={ShieldCheck} tone="ocean">By section &middot; expand for checklist items</SectionTitle>
        {tracker.dueDiligence.map(sec => {
          const c = counts(sec.items);
          return (
            <details className={styles.details} key={sec.label}>
              <summary>
                <div className={styles.row} style={{ flex: 1, minWidth: 0, margin: 0, fontWeight: 600 }}>
                  <span className={styles.name} style={{ width: 190 }}>{sec.label}</span>
                  <div className={styles.stack} style={{ flex: 1, height: 12 }}>
                    <i style={{ width: `${(c.compliant / c.total) * 100}%`, background: 'var(--strong)' }} />
                    <i style={{ width: `${(c.issue / c.total) * 100}%`, background: 'var(--weak)' }} />
                    <i style={{ width: `${(c.waived / c.total) * 100}%`, background: 'var(--grey)' }} />
                  </div>
                  <span className={styles.val} style={{ width: 76 }}>{c.issue} issues</span>
                </div>
              </summary>
              <table className={styles.table} style={{ marginTop: 8 }}>
                <thead>
                  <tr><th>Item</th><th>Status</th><th>Reference</th><th>Notes</th></tr>
                </thead>
                <tbody>
                  {sec.items.map((it, i) => (
                    <tr key={i}>
                      <td>{it.item}</td>
                      <td><TonePill tone={STATUS_TONE[it.status] ?? 'neutral'}>{STATUS_LABEL[it.status]}</TonePill></td>
                      <td className={styles.note}>{it.reference}</td>
                      <td className={styles.note}>{it.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          );
        })}
        <div className={styles.legend}>
          <span style={{ '--c': 'var(--strong)' } as React.CSSProperties}>Compliant</span>
          <span style={{ '--c': 'var(--weak)' } as React.CSSProperties}>Issue found</span>
          <span style={{ '--c': 'var(--grey)' } as React.CSSProperties}>Waived</span>
        </div>
      </div>
    </section>
  );
}
