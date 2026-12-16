'use client';

import * as React from 'react';

const NUM_RE = /-?\d[\d,]*(?:\.\d+)?/;

/** Split "₹1,80,92,000" / "0.0 mo" / "76" into prefix, number, suffix and formatting hints. */
function parse(text: string) {
  // Only single-number values animate: ranges ("10–15 Cr") or dates ("by 2030") stay static.
  if ((text.match(new RegExp(NUM_RE.source, 'g')) || []).length !== 1) return null;
  const m = text.match(NUM_RE);
  if (!m || m.index === undefined) return null;
  const raw = m[0];
  const value = Number(raw.replace(/,/g, ''));
  if (!Number.isFinite(value)) return null;
  const decimals = raw.includes('.') ? raw.split('.')[1].length : 0;
  // Indian grouping (12,34,567) vs western (1,234,567): detect from the source string.
  const intPart = raw.split('.')[0].replace('-', '');
  const groups = intPart.split(',');
  const indian = groups.length > 2 && groups.slice(1, -1).every((g) => g.length === 2);
  const grouped = groups.length > 1;
  return { prefix: text.slice(0, m.index), suffix: text.slice(m.index + raw.length), value, decimals, grouped, indian };
}

function format(n: number, p: NonNullable<ReturnType<typeof parse>>) {
  const fixed = n.toFixed(p.decimals);
  if (!p.grouped) return fixed;
  return Number(fixed).toLocaleString(p.indian ? 'en-IN' : 'en-US', {
    minimumFractionDigits: p.decimals,
    maximumFractionDigits: p.decimals,
  });
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Animates the first number inside `value` from 0 on first mount (~700ms ease-out), keeping the
 * surrounding text and number formatting. Non-numeric values render as-is; reduced motion skips it.
 */
export function CountUp({ value, duration = 700 }: { value: string | number; duration?: number }) {
  const text = String(value);
  const parsed = React.useMemo(() => parse(text), [text]);
  const [progress, setProgress] = React.useState(() => (parsed && parsed.value !== 0 ? 0 : 1));
  // Set once the animation has played, so later value changes (e.g. live data replacing seed
  // data) just swap the number instead of replaying the count.
  const done = React.useRef(false);

  React.useEffect(() => {
    if (done.current || !parsed || parsed.value === 0) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = prefersReducedMotion() ? 1 : Math.min(1, (now - start) / duration);
      setProgress(1 - Math.pow(1 - t, 3));
      if (t < 1) raf = requestAnimationFrame(tick);
      else done.current = true;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [parsed, duration]);

  if (!parsed || progress >= 1) return <>{text}</>;
  return (
    <>
      {parsed.prefix}
      {format(parsed.value * progress, parsed)}
      {parsed.suffix}
    </>
  );
}
