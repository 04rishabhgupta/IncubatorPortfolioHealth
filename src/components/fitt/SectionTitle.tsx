import type React from 'react';
import { ToneIcon, type Tone } from '@/lib/tones';
import styles from './fitt.module.css';
import { cx } from './helpers';

/** Card heading for the FITT tabs: gradient icon chip + title (+ optional sub line and right-side slot),
 *  the same pattern as the Admin Overview panels. */
export function SectionTitle({
  icon,
  tone,
  children,
  sub,
  aside,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone: Tone;
  children: React.ReactNode;
  sub?: React.ReactNode;
  aside?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cx(styles.secHead, className)}>
      <ToneIcon tone={tone} icon={icon} gradient size="sm" />
      <div className={styles.secText}>
        <p className={styles.lbl}>{children}</p>
        {sub && <div className={styles.note}>{sub}</div>}
      </div>
      {aside && <div className={styles.secAside}>{aside}</div>}
    </div>
  );
}
