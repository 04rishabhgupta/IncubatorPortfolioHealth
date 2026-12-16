import { HealthAssessment, MonthlyMetrics, Startup } from '@/types';

/** The last `n` calendar months up to and including `today`, as 'YYYY-MM'. */
export function lastMonths(today: string, n = 6): string[] {
  const d = new Date(today);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1));
    out.push(`${m.getUTCFullYear()}-${String(m.getUTCMonth() + 1).padStart(2, '0')}`);
  }
  return out;
}

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-IN', { month: 'short', timeZone: 'UTC' });
}

function latestApprovedAsOf(startupId: string, assessments: HealthAssessment[], month: string) {
  let best: HealthAssessment | undefined;
  for (const a of assessments) {
    if (a.startupId !== startupId || a.status !== 'APPROVED' || a.month.slice(0, 7) > month) continue;
    if (!best || a.month > best.month) best = a;
  }
  return best;
}

/** Average health score (latest approved assessment per startup as of each month). null where no data. */
export function avgHealthSeries(startups: Startup[], assessments: HealthAssessment[], months: string[]) {
  return months.map((m) => {
    const totals = startups
      .map((s) => latestApprovedAsOf(s.id, assessments, m)?.total)
      .filter((v): v is number => typeof v === 'number');
    return totals.length ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length) : null;
  });
}

/** Startups in AT_RISK or CRITICAL band as of each month. */
export function atRiskSeries(startups: Startup[], assessments: HealthAssessment[], months: string[]) {
  return months.map((m) => {
    let any = false;
    let n = 0;
    for (const s of startups) {
      const a = latestApprovedAsOf(s.id, assessments, m);
      if (!a) continue;
      any = true;
      if (a.band === 'AT_RISK' || a.band === 'CRITICAL') n++;
    }
    return any ? n : null;
  });
}

/** Startups whose runway (cash / burn) was under 3 months, using each startup's latest metrics as of each month. */
export function runwayUnder3Series(startups: Startup[], metrics: MonthlyMetrics[], months: string[]) {
  return months.map((m) => {
    let any = false;
    let n = 0;
    for (const s of startups) {
      let latest: MonthlyMetrics | undefined;
      for (const x of metrics) {
        if (x.startupId !== s.id || x.month.slice(0, 7) > m) continue;
        if (!latest || x.month > latest.month) latest = x;
      }
      if (!latest) continue;
      any = true;
      const runway = latest.monthlyBurn > 0 ? latest.cashBalance / latest.monthlyBurn : 99;
      if (runway < 3) n++;
    }
    return any ? n : null;
  });
}

/** Assessments approved in each month. */
export function approvedAssessmentsSeries(assessments: HealthAssessment[], months: string[]) {
  const counts = months.map(() => 0);
  let any = false;
  for (const a of assessments) {
    if (a.status !== 'APPROVED') continue;
    const m = (a.approvedOn || a.month).slice(0, 7);
    const i = months.indexOf(m);
    if (i >= 0) {
      counts[i]++;
      any = true;
    }
  }
  return any ? counts : months.map(() => null);
}

/** Trim leading nulls; return a series only if it has at least two real points. */
export function usableSeries(series: (number | null)[]): number[] | undefined {
  const firstIdx = series.findIndex((v) => v !== null);
  if (firstIdx < 0) return undefined;
  const trimmed: number[] = [];
  for (const v of series.slice(firstIdx)) trimmed.push(v === null ? trimmed[trimmed.length - 1] : v);
  return trimmed.length >= 2 ? trimmed : undefined;
}

/** One startup's approved health score as of each month (latest approved assessment). null where none yet. */
export function startupHealthSeries(startupId: string, assessments: HealthAssessment[], months: string[]) {
  return months.map((m) => latestApprovedAsOf(startupId, assessments, m)?.total ?? null);
}

/** One startup's runway in months (cash ÷ net burn, latest metrics as of each month). null where it can't be calculated. */
export function startupRunwaySeries(startupId: string, metrics: MonthlyMetrics[], months: string[]) {
  return months.map((m) => {
    let latest: MonthlyMetrics | undefined;
    for (const x of metrics) {
      if (x.startupId !== startupId || x.month.slice(0, 7) > m) continue;
      if (!latest || x.month > latest.month) latest = x;
    }
    if (!latest || !(latest.monthlyBurn > 0)) return null;
    return Math.round((latest.cashBalance / latest.monthlyBurn) * 10) / 10;
  });
}
