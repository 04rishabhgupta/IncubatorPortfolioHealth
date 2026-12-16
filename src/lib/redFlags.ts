import type { AccentTone } from '@/lib/tones';

/**
 * Severity for the AI red flags produced by detectRedFlags (src/lib/aiAnalysis.ts). Those flags are
 * plain strings of the form "<Kind>: <detail>", so severity is read from the kind:
 *   critical: Critical Runway (immediate liquidity risk)
 *   high:     Down-Round Repricing, Customer Concentration, IP Ownership Ambiguity
 *   medium:   Key Personnel Risk, Operational Bottleneck, and any kind not listed here
 */
export type FlagSeverity = 'critical' | 'high' | 'medium';

export const SEVERITY_ORDER: FlagSeverity[] = ['critical', 'high', 'medium'];

export const SEVERITY_META: Record<FlagSeverity, { label: string; tone: AccentTone }> = {
  critical: { label: 'Critical', tone: 'rose' },
  high: { label: 'High', tone: 'amber' },
  medium: { label: 'Medium', tone: 'violet' },
};

const RULES: [RegExp, FlagSeverity][] = [
  [/^critical runway/i, 'critical'],
  [/^(down-round|customer concentration|ip ownership)/i, 'high'],
];

export interface ParsedFlag {
  kind: string;
  detail: string;
  severity: FlagSeverity;
  text: string;
}

export function parseRedFlag(text: string): ParsedFlag {
  const i = text.indexOf(':');
  const kind = i > 0 ? text.slice(0, i).trim() : text.trim();
  const detail = i > 0 ? text.slice(i + 1).trim() : '';
  const severity = RULES.find(([re]) => re.test(kind))?.[1] ?? 'medium';
  return { kind, detail, severity, text };
}

/** Flags sorted most severe first, plus counts per severity. */
export function summarizeRedFlags(flags: string[]) {
  const parsed = flags.map(parseRedFlag).sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity));
  const counts = SEVERITY_ORDER.map((s) => ({ severity: s, count: parsed.filter((f) => f.severity === s).length })).filter((c) => c.count > 0);
  return { parsed, counts };
}
