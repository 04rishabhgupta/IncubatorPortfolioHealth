import { Activity, Presentation, ShieldAlert, TrendingUp, UsersRound } from 'lucide-react';

/*
 * Brand panel shown beside the sign-in form on large screens.
 * Deliberately data-free: it renders before authentication, so it must not
 * reveal portfolio data, and it must look complete however many startups exist.
 */

const FEATURES = [
  {
    icon: Activity,
    title: 'Health scoring',
    body: 'Monthly metrics roll up into one investibility score per startup.',
  },
  {
    icon: ShieldAlert,
    title: 'Early-warning flags',
    body: 'AI surfaces red flags while there is still time to act.',
  },
  {
    icon: UsersRound,
    title: 'Mentor oversight',
    body: 'See which founders are getting support, and which are not.',
  },
  {
    icon: Presentation,
    title: 'Demo day pipeline',
    body: 'Track pitches, investor interest and follow-ups in one place.',
  },
] as const;

// Decorative orbit: concentric rings with a few satellites in brand colours.
// Centred on the panel's bottom-right corner. Only the innermost ring carries
// satellites, so nothing ever moves across the text; outer rings turn slowly.
const RINGS = [
  { size: 30, duration: 50, dashed: false, dots: [{ angle: 200, color: '#A8DADC', px: 9 }, { angle: 290, color: '#F1FAEE', px: 6 }] },
  { size: 52, duration: 120, reverse: true, dashed: true, dots: [] },
  { size: 74, duration: 180, dashed: true, dots: [] },
  { size: 96, duration: 0, dashed: false, dots: [] },
];

function OrbitArt() {
  return (
    <div aria-hidden className="pointer-events-none absolute -bottom-[23rem] -right-[23rem] h-[46rem] w-[46rem]">
      {RINGS.map(ring => (
        <div
          key={ring.size}
          className="absolute left-1/2 top-1/2"
          style={{
            width: `${ring.size}%`,
            height: `${ring.size}%`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div
            className={`absolute inset-0 rounded-full border ${ring.dashed ? 'border-dashed border-white/[0.12]' : 'border-white/[0.08]'}`}
            style={ring.duration ? { animation: `ls-spin ${ring.duration}s linear infinite${'reverse' in ring && ring.reverse ? ' reverse' : ''}` } : undefined}
          >
            {ring.dots.map(dot => {
              const rad = (dot.angle * Math.PI) / 180;
              return (
                <span
                  key={dot.angle}
                  className="absolute rounded-full"
                  style={{
                    left: `${50 + 50 * Math.cos(rad)}%`,
                    top: `${50 + 50 * Math.sin(rad)}%`,
                    width: dot.px,
                    height: dot.px,
                    transform: 'translate(-50%, -50%)',
                    background: dot.color,
                    boxShadow: `0 0 18px ${dot.color}`,
                  }}
                />
              );
            })}
          </div>
        </div>
      ))}
      {/* Core */}
      <div className="absolute left-1/2 top-1/2 h-[18%] w-[18%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#457B9D]/25 blur-2xl" />
    </div>
  );
}

export function LoginShowcase() {
  const year = new Date().getFullYear();

  return (
    <aside
      className="login-showcase relative hidden overflow-hidden text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-[48%] lg:flex-col lg:justify-between lg:px-12 lg:py-10 xl:px-16 xl:py-12"
      style={{
        background:
          'radial-gradient(900px 600px at -10% -15%, rgba(168,218,220,0.16), transparent 60%),' +
          'radial-gradient(1000px 700px at 115% 115%, rgba(69,123,157,0.45), transparent 60%),' +
          'linear-gradient(160deg, #0d1f37 0%, #13294a 50%, #1d3557 100%)',
      }}
    >
      {/* Texture: fine dot grid, faded toward the edges */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.35) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
          maskImage: 'radial-gradient(ellipse 80% 70% at 30% 40%, black, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(ellipse 80% 70% at 30% 40%, black, transparent 75%)',
        }}
      />
      <OrbitArt />

      {/* Brand */}
      <div className="relative flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-surface/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur">
          <TrendingUp className="h-5 w-5 text-[#A8DADC]" aria-hidden />
        </div>
        <div className="leading-tight">
          <p className="font-heading text-[17px] font-semibold tracking-[-0.01em] text-white">Folio OS</p>
          <p className="text-[13px] text-white/55">FITT · IIT Delhi</p>
        </div>
      </div>

      {/* Message */}
      <div className="relative max-w-[34rem]">
        <span
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-surface/[0.06] px-3 py-1 text-xs font-medium tracking-[0.02em] text-white/75 backdrop-blur"
          style={{ animation: 'ls-feed-in 0.7s cubic-bezier(0.22,1,0.36,1) both' }}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#A8DADC]" />
          Portfolio Health &amp; Governance
        </span>

        <h2
          className="mt-6 font-heading !text-[2.5rem] !leading-[1.1] !font-semibold !tracking-[-0.035em] text-white xl:!text-[2.875rem]"
          style={{ animation: 'ls-feed-in 0.7s cubic-bezier(0.22,1,0.36,1) 0.08s both' }}
        >
          Clarity across every startup{' '}
          <span className="text-[#A8DADC]">in your portfolio.</span>
        </h2>

        <p
          className="mt-5 max-w-[30rem] text-[15px] leading-relaxed text-white/65"
          style={{ animation: 'ls-feed-in 0.7s cubic-bezier(0.22,1,0.36,1) 0.16s both' }}
        >
          One governed workspace for incubator teams to monitor progress, spot risk early and support founders.
        </p>

        <ul className="mt-10 grid grid-cols-2 gap-x-8 gap-y-7">
          {FEATURES.map(({ icon: Icon, title, body }, i) => (
            <li
              key={title}
              className="flex gap-3.5"
              style={{ animation: `ls-feed-in 0.7s cubic-bezier(0.22,1,0.36,1) ${0.24 + i * 0.08}s both` }}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-surface/[0.06]">
                <Icon className="h-[18px] w-[18px] text-[#A8DADC]" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-semibold text-white">{title}</span>
                <span className="mt-1 block text-[13px] leading-snug text-white/60">{body}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Footer */}
      <p className="relative pr-24 text-xs leading-relaxed text-white/50">
        © {year} Folio OS · Foundation for Innovation and Technology Transfer, IIT Delhi
      </p>
    </aside>
  );
}
