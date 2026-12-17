import type { Band, DataRequest, FounderSubmission, HealthAssessment, MentorMatch, Milestone, MonthlyMetrics, Startup } from '@/types';
import { getStartupHealth, getStartupRedFlags, type StartupHealth, type StartupRedFlag } from '@/lib/oversight';
import { getLatestMetrics, getRunwayInfo, type RunwayInfo } from '@/lib/derived';

/**
 * Everything the Portfolio page shows about one startup, derived once so the summary tiles,
 * "Needs attention" list, table, cards and quick view all agree. Red flags come from a single
 * source (getStartupRedFlags), so counts match everywhere on the page.
 */
export interface PortfolioItem {
  startup: Startup;
  health: StartupHealth | null;
  investibility: { total: number; grade: string } | null;
  flags: StartupRedFlag[];
  criticalFlags: number;
  runway: RunwayInfo;
  cash: number;
  burn: number;
  revenue: number;
  milestones: { done: number; total: number; overdue: number };
  lastUpdateDays: number | null;
  openRequests: number;
  activeMentors: number;
  /** Needs attention: critical flags, At-risk/Critical health, or under 3 months of runway. */
  attention: { needed: boolean; reason: string | null };
}

export interface PortfolioData {
  metrics: MonthlyMetrics[];
  assessments: HealthAssessment[];
  milestones: Milestone[];
  dataRequests: DataRequest[];
  submissions: FounderSubmission[];
  mentorMatches: MentorMatch[];
}

export const BAND_RANK: Record<Band, number> = { CRITICAL: 0, AT_RISK: 1, WATCH: 2, HEALTHY: 3 };
const DAY = 1000 * 3600 * 24;

export function buildPortfolioItem(s: Startup, data: PortfolioData, today: string): PortfolioItem {
  const health = getStartupHealth(s, data.assessments);
  const flags = getStartupRedFlags(s, data, today);
  const criticalFlags = flags.filter((f) => f.critical).length;
  const runway = getRunwayInfo(s.id, data.metrics);
  const latest = getLatestMetrics(s.id, data.metrics);

  const sMilestones = data.milestones.filter((m) => m.startupId === s.id);
  const overdue = sMilestones.filter((m) => {
    if (!['NOT_STARTED', 'IN_PROGRESS', 'DELAYED', 'AT_RISK'].includes(m.status)) return false;
    const target = m.revisedDate || m.targetDate;
    return (new Date(today).getTime() - new Date(target).getTime()) / DAY > 14;
  }).length;

  const lastAccepted = data.submissions
    .filter((sub) => sub.startupId === s.id && sub.status === 'ACCEPTED')
    .sort((a, b) => new Date(b.submittedOn).getTime() - new Date(a.submittedOn).getTime())[0];

  const lowRunway = runway.months !== null && runway.months < 3;
  const weakBand = health?.band === 'AT_RISK' || health?.band === 'CRITICAL';
  const topCritical = flags.find((f) => f.critical);
  const reason = topCritical
    ? topCritical.text
    : weakBand
      ? `Health ${health!.total}/100 (${health!.band === 'CRITICAL' ? 'critical' : 'at risk'})`
      : lowRunway
        ? 'Under 3 months of runway'
        : null;

  return {
    startup: s,
    health,
    investibility: s.investibility ? { total: s.investibility.total, grade: s.investibility.grade } : null,
    flags,
    criticalFlags,
    runway,
    cash: latest?.cashBalance || 0,
    burn: latest?.monthlyBurn || 0,
    revenue: latest?.monthlyRevenue || 0,
    milestones: { done: sMilestones.filter((m) => m.status === 'COMPLETED').length, total: sMilestones.length, overdue },
    lastUpdateDays: lastAccepted ? Math.floor((new Date(today).getTime() - new Date(lastAccepted.submittedOn).getTime()) / DAY) : null,
    openRequests: data.dataRequests.filter((r) => r.startupId === s.id && r.status === 'OPEN').length,
    activeMentors: data.mentorMatches.filter((m) => m.startupId === s.id && m.status === 'ACTIVE').length,
    attention: { needed: Boolean(topCritical || weakBand || lowRunway), reason },
  };
}

/** Worst first: most critical flags, then weakest health band, then shortest runway. */
export function attentionOrder(a: PortfolioItem, b: PortfolioItem) {
  if (b.criticalFlags !== a.criticalFlags) return b.criticalFlags - a.criticalFlags;
  const ra = a.health ? BAND_RANK[a.health.band] : 4;
  const rb = b.health ? BAND_RANK[b.health.band] : 4;
  if (ra !== rb) return ra - rb;
  return (a.runway.months ?? Infinity) - (b.runway.months ?? Infinity);
}

/** 'ADVANCED_MATERIALS' -> 'Advanced materials', 'LATE_INCUBATION' -> 'Late incubation' */
export function prettyEnum(v: string) {
  const special: Record<string, string> = { AI_ML: 'AI / ML', MEDTECH: 'MedTech', AGRITECH: 'AgriTech', DEEPTECH: 'DeepTech', IOT: 'IoT' };
  if (special[v]) return special[v];
  const t = v.replace(/_/g, ' ').toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** "Portfolio Head 1" -> "PH1", "Portfolio Manager 3" -> "PM3"; other names use ToneAvatar's own initials. */
export function roleInitials(label: string) {
  const m = label.match(/^Portfolio (Head|Manager) (\S+)$/);
  return m ? `P${m[1][0]}${m[2]}` : undefined;
}
