import type React from 'react';
import styles from './fitt.module.css';
import { cx } from './helpers';

export type KpiTone = 'ocean' | 'emerald' | 'violet' | 'amber' | 'rose' | 'brand';

function isEmpty(v: React.ReactNode) {
  return v === null || v === undefined || v === '' || v === 0 || (typeof v === 'string' && /^(-|—|₹0|0%)$/.test(v.trim()));
}

/** Gradient tone tile in the spirit of StatCard. An empty value ('-', 0) stays a plain white tile so
 *  "nothing here yet" never looks like a highlight. */
export function Kpi({
  label,
  value,
  note,
  icon: Icon,
  tone,
}: {
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  tone?: KpiTone;
}) {
  const empty = isEmpty(value);
  return (
    <div className={cx(styles.kpi, empty && styles.kpiEmpty)} data-tone={empty ? undefined : tone}>
      <div className={styles.kpiTop}>
        <span className={styles.kpiIco} aria-hidden>
          <Icon />
        </span>
        <span className={styles.kpiLbl}>{label}</span>
      </div>
      <b className={styles.kpiVal}>{value}</b>
      {note ? <small className={styles.kpiNote}>{note}</small> : null}
    </div>
  );
}
