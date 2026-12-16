import React, { useState } from 'react';
import { FittTracker } from '@/types';
import { useStore } from '@/store';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Send, Presentation, PieChart, Landmark, TrendingDown, Fingerprint, ArrowRight } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { TonePill, ToneAvatar, statusTone } from '@/lib/tones';
import { SectionTitle } from './SectionTitle';
import { ConnectStartupModal } from '@/components/demoday/ConnectStartupModal';
import styles from './fitt.module.css';
import { cx, fmtCr } from './helpers';

import { DonutChartComponent, HorizontalBarChartComponent } from './charts';

// Categorical chart palette from the app tokens (rose last: it means risk elsewhere).
const DONUT_PALETTE = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', '#0EA5E9', 'var(--color-ink-400)', 'var(--chart-5)'];

export function CompanyFundingTab({
  tracker,
  startupId,
  startupName,
}: {
  tracker: FittTracker;
  startupId?: string;
  startupName?: string;
}) {
  const { pitchConnections, investors } = useStore();
  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const b = tracker.baseline;

  const startupPitches = startupId
    ? pitchConnections.filter((p) => p.startupId === startupId)
    : [];

  return (
    <section className={styles.panel}>
      <div className={styles.grid} style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))' }}>
        {b.founders.map(f => (
          <div className={cx(styles.card, styles.founder)} key={f.name}>
            <ToneAvatar name={f.name} size="md" />
            <div className="min-w-0">
              <b>{f.name}</b><br />
              {f.role} &middot;{' '}
              {f.commitment === 'PART_TIME'
                ? <span style={{ color: 'var(--danger-text)', fontWeight: 600 }}>part-time</span>
                : 'full-time'}
              <br />
              <span className={styles.note}>{f.note}{f.flag ? ` · ${f.flag}` : ''}</span>
            </div>
          </div>
        ))}
      </div>

      <div className={styles.card}>
        <SectionTitle icon={PieChart} tone="emerald">Cap table (fully diluted, as-converted)</SectionTitle>
        <DonutChartComponent
          data={b.capTable.map((c, i) => ({
            name: c.holder,
            value: c.pct,
            color: DONUT_PALETTE[i % DONUT_PALETTE.length],
          }))}
          centerLabel="Equity"
          centerValue="100%"
          height={240}
        />
        {b.capTableNote && <p className={styles.note} style={{ marginTop: 10 }}>{b.capTableNote}</p>}
      </div>

      <div className={cx(styles.grid, styles.g2)}>
        <div className={styles.card}>
          <SectionTitle icon={Landmark} tone="emerald">Funding ledger (₹ Cr)</SectionTitle>
          <HorizontalBarChartComponent
            data={b.funding.map(f => ({
              label: f.label,
              value: f.amountCr,
              max: b.fundingWidthDenominatorCr,
              color: f.kind === 'GRANT' ? 'var(--chart-3)' : f.kind === 'SIGNING' ? 'var(--grey)' : 'var(--chart-1)',
              unit: ' Cr',
              badge: f.kind === 'GRANT' ? 'Grant' : f.kind === 'SIGNING' ? 'Signing' : 'Equity',
            }))}
            valuePrefix="₹"
            valueSuffix=" Cr"
            height={200}
          />
        </div>
        <div className={styles.card}>
          <SectionTitle icon={TrendingDown} tone="ocean" aside={<span className={cx(styles.pill, styles.pDanger)}>Down round</span>}>
            Valuation
          </SectionTitle>
          <div className={styles.valRow}>
            <div className={styles.valTile}><span>Round 1 post-money</span><b>{fmtCr(b.roundPostMoneyCr)}</b></div>
            <ArrowRight className={cx(styles.valArrow, 'h-4 w-4')} aria-label="to" />
            <div className={styles.valTile}><span>current pre-money</span><b>{fmtCr(b.currentPreMoneyCr)}</b></div>
          </div>
          <p className={styles.lbl2}>Use of funds (current round)</p>
          <DonutChartComponent
            data={b.useOfFunds.map((u, i) => ({
              name: u.label,
              value: u.pct,
              color: DONUT_PALETTE[i % DONUT_PALETTE.length],
            }))}
            centerLabel="Funds"
            centerValue="100%"
            height={180}
            innerRadius={45}
            outerRadius={68}
          />
        </div>
      </div>

      <div className={styles.card}>
        <SectionTitle icon={Fingerprint} tone="neutral">Identity and IP facts</SectionTitle>
        <table className={styles.table}>
          <tbody>
            <tr><td style={{ width: 220 }} className={styles.note}>CIN</td><td>{b.cin} &middot; {b.roc} &middot; incorporated {b.incorporatedOn}</td></tr>
            <tr><td className={styles.note}>Locations</td><td>{b.locations}</td></tr>
            <tr><td className={styles.note}>IP status</td><td>{b.ipStatusNote}</td></tr>
            <tr><td className={styles.note}>Tech transfer</td><td>{b.techTransferNote}</td></tr>
            <tr><td className={styles.note}>Total raised</td><td>{b.totalRaisedNote}</td></tr>
          </tbody>
        </table>
      </div>

      {/* Demo Day & Investor Introductions Section */}
      <div className={styles.card}>
        <SectionTitle
          icon={Send}
          tone="emerald"
          sub="Active venture capital connections, pitch tracks, and syndicate introductions"
          aside={
            <>
              <Link href="/demo-day" style={{ textDecoration: 'none' }}>
                <Button size="sm" variant="outline">
                  <Presentation />
                  Demo Day Platform
                </Button>
              </Link>
              <Button size="sm" onClick={() => setConnectModalOpen(true)}>
                <Send />
                Pitch to Investor
              </Button>
            </>
          }
        >
          Investor & VC Pitches (Demo Day)
        </SectionTitle>

        {startupPitches.length === 0 ? (
          <EmptyState
            framed
            size="compact"
            icon={Send}
            tone="emerald"
            title={`No pitch connections recorded for ${startupName || 'this startup'} yet.`}
            action={
              <Button size="sm" variant="outline" onClick={() => setConnectModalOpen(true)}>
                <Send />
                Introduce to an Investor or VC
              </Button>
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {startupPitches.map((p) => {
              const inv = investors.find((i) => i.id === p.investorId);
              return (
                <div key={p.id} className={styles.pitch}>
                  <div className="flex min-w-0 items-start gap-3">
                    <ToneAvatar name={inv?.firm || 'Investor Firm'} square size="md" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <b className="text-[13.5px] font-semibold text-ink-900">{inv?.firm || 'Investor Firm'}</b>
                        <span className="text-xs text-ink-500">
                          ({inv?.name || 'Partner'} &middot; {p.round})
                        </span>
                        <TonePill tone={statusTone(p.status)}>{p.status}</TonePill>
                      </div>
                      <div className="mt-1 text-xs text-ink-600">
                        Ask: <b className="font-semibold text-[var(--tint-emerald-fg)]">{p.askAmount}</b>
                        {p.nextAction && <span> &middot; Next: {p.nextAction}</span>}
                      </div>
                      {p.notes && <div className="mt-0.5 text-[11.5px] text-ink-500">{p.notes}</div>}
                    </div>
                  </div>
                  <Link href="/demo-day">
                    <Button size="sm" variant="ghost" className="text-[var(--tint-ocean-fg)]">
                      Manage Track &rarr;
                    </Button>
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConnectStartupModal
        isOpen={connectModalOpen}
        onClose={() => setConnectModalOpen(false)}
        preselectedStartupId={startupId}
      />
    </section>
  );
}
