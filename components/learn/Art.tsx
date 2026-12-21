// Decorative SVG illustrations for Echord Learn: one scene per unit, drawn in the unit's color.
import type { Art } from "@/lib/learn";

const W = "rgba(255,255,255,";
/** Rounded so server and browser print the same SVG numbers. */
const r2 = (n: number) => Math.round(n * 100) / 100;

function Keys({ y = 70, lit = [] as number[] }) {
  const whites = Array.from({ length: 8 }, (_, i) => (
    <rect key={i} x={20 + i * 20} y={y} width={19} height={60} rx={3} fill={lit.includes(i) ? "#1ed760" : `${W}0.92)`} />
  ));
  const blacks = [0, 1, 3, 4, 5].map((i) => <rect key={i} x={33 + i * 20} y={y} width={12} height={36} rx={2} fill="#111" />);
  return <g>{whites}{blacks}</g>;
}

function Note({ x, y, s = 1, o = 0.95 }: { x: number; y: number; s?: number; o?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={`${W}${o})`}>
      <ellipse cx="0" cy="0" rx="7" ry="5.2" transform="rotate(-20)" />
      <rect x="5" y="-34" width="2.6" height="34" />
      <path d="M7.6 -34c6 3 10 7 8 15-1-6-4-8-8-9z" />
    </g>
  );
}

const scenes: Record<Art, React.ReactNode> = {
  scales: (
    <>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect key={i} x={22 + i * 20} y={128 - i * 12} width={16} height={8 + i * 12} rx={4} fill={`${W}${0.35 + i * 0.08})`} />
      ))}
      <Note x={44} y={46} s={0.9} />
      <Note x={166} y={18} s={0.7} o={0.7} />
      <circle cx={170} cy={124} r={6} fill="#1ed760" />
    </>
  ),
  chords: (
    <>
      <Keys y={78} lit={[0, 2, 4]} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={58 + i * 34} cy={50 - i * 12} r={13 - i} fill="none" stroke={`${W}0.9)`} strokeWidth={3} />
      ))}
      <path d="M58 37 L92 25 L126 13" stroke={`${W}0.5)`} strokeWidth={2} strokeDasharray="3 4" fill="none" />
    </>
  ),
  rhythm: (
    <>
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={40 + i * 40} cy={95} r={i === 0 ? 16 : 11} fill={i === 0 ? "#fff" : `${W}0.45)`} />
      ))}
      <path d="M28 52h144" stroke={`${W}0.35)`} strokeWidth={2} />
      <Note x={60} y={50} s={0.8} />
      <Note x={120} y={44} s={0.8} />
      <path d="M100 150 L100 110 M100 110 L130 70" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
      <circle cx={130} cy={70} r={7} fill="#1ed760" />
    </>
  ),
  intervals: (
    <>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <line key={i} x1={20} x2={180} y1={40 + i * 16} y2={40 + i * 16} stroke={`${W}${0.3 + i * 0.1})`} strokeWidth={1 + i * 0.5} />
      ))}
      {[60, 100, 140].map((x) => <line key={x} x1={x} x2={x} y1={36} y2={124} stroke={`${W}0.5)`} strokeWidth={3} />)}
      <circle cx={80} cy={72} r={9} fill="#fff" />
      <circle cx={120} cy={104} r={9} fill="#1ed760" />
      <path d="M80 60 Q100 20 120 92" fill="none" stroke="#fff" strokeWidth={2.5} strokeDasharray="4 4" />
    </>
  ),
  keys: (
    <>
      <circle cx={100} cy={80} r={58} fill="none" stroke={`${W}0.85)`} strokeWidth={10} />
      <circle cx={100} cy={80} r={34} fill={`${W}0.15)`} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        return <circle key={i} cx={r2(100 + Math.cos(a) * 58)} cy={r2(80 + Math.sin(a) * 58)} r={i === 0 ? 9 : 5} fill={i === 0 ? "#1ed760" : "#fff"} />;
      })}
      <text x={100} y={92} textAnchor="middle" fontSize={34} fontWeight={900} fill="#fff">1</text>
    </>
  ),
  progressions: (
    <>
      {["1", "5", "6", "4"].map((d, i) => (
        <g key={d} transform={`translate(${22 + i * 42} ${60 + (i % 2) * 22})`}>
          <rect width={34} height={44} rx={8} fill={i === 0 ? "#fff" : `${W}0.3)`} />
          <text x={17} y={30} textAnchor="middle" fontSize={22} fontWeight={900} fill={i === 0 ? "#111" : "#fff"}>{d}</text>
        </g>
      ))}
      <path d="M40 50 C70 20 130 20 160 50" fill="none" stroke="#1ed760" strokeWidth={3} />
      <path d="M150 44 L162 52 L148 56 Z" fill="#1ed760" />
    </>
  ),
  instruments: (
    <>
      <g transform="rotate(-28 100 80)">
        <ellipse cx={62} cy={92} rx={34} ry={33} fill="#f0c38a" />
        <ellipse cx={100} cy={92} rx={25} ry={26} fill="#f0c38a" />
        <circle cx={98} cy={92} r={9} fill="#3a1d0b" />
        <rect x={122} y={87} width={62} height={10} fill="#3a1d0b" />
        <rect x={182} y={84} width={16} height={16} rx={3} fill="#3a1d0b" />
        <path d="M60 89 H184 M60 95 H184" stroke={`${W}0.8)`} strokeWidth={1} />
      </g>
      <ellipse cx={150} cy={130} rx={34} ry={9} fill="#ece7dc" />
      <rect x={116} y={130} width={68} height={22} fill="#fff" opacity={0.85} />
      <ellipse cx={150} cy={130} rx={34} ry={9} fill="#ece7dc" stroke="#999" />
      <ellipse cx={150} cy={34} rx={36} ry={6} fill="#ffd36e" transform="rotate(-8 150 34)" />
      <line x1={150} y1={40} x2={150} y2={124} stroke={`${W}0.5)`} strokeWidth={2} />
    </>
  ),
  modern: (
    <>
      <rect x={70} y={22} width={22} height={112} rx={6} fill={`${W}0.9)`} />
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={70} x2={92} y1={46 + i * 18} y2={46 + i * 18} stroke="#555" strokeWidth={2} />)}
      <rect x={62} y={60} width={38} height={10} rx={5} fill="#1ed760" />
      <path d="M118 52h52M118 72h40M118 92h52M118 112h30" stroke={`${W}0.7)`} strokeWidth={6} strokeLinecap="round" />
      <path d="M30 70 l14 -14 l14 14 M44 56 v48" stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
};

/** Unit artwork: color gradient + shapes. Decorative (aria-hidden). */
export function UnitArt({ art, color, className = "" }: { art: Art; color: string; className?: string }) {
  return (
    <span aria-hidden className={`relative block overflow-hidden ${className}`} style={{ background: `linear-gradient(135deg, ${color}, color-mix(in srgb, ${color} 45%, #000))` }}>
      <svg viewBox="0 0 200 160" className="absolute inset-0 size-full" preserveAspectRatio="xMidYMid slice">
        <circle cx={180} cy={10} r={60} fill={`${W}0.08)`} />
        <circle cx={10} cy={160} r={44} fill="rgba(0,0,0,0.18)" />
        {scenes[art]}
      </svg>
    </span>
  );
}

/** Big banner for the Learn home: keyboard, notes and the circle, layered. */
export function LearnHero({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 320 220" className={className}>
      <circle cx={210} cy={96} r={84} fill="none" stroke={`${W}0.12)`} strokeWidth={18} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        return <circle key={i} cx={r2(210 + Math.cos(a) * 84)} cy={r2(96 + Math.sin(a) * 84)} r={i % 3 === 0 ? 7 : 4} fill={i === 0 ? "#1ed760" : `${W}0.55)`} />;
      })}
      <g transform="translate(36 120)">
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={i * 24} y={0} width={23} height={84} rx={4} fill={[0, 2, 4].includes(i) ? "#1ed760" : `${W}0.94)`} />
        ))}
        {[0, 1, 3, 4, 5, 7, 8].map((i) => <rect key={i} x={15 + i * 24} y={0} width={15} height={50} rx={3} fill="#0d0d0d" />)}
      </g>
      <Note x={64} y={86} s={1.3} />
      <Note x={118} y={56} s={1} o={0.7} />
      <Note x={292} y={176} s={0.8} o={0.5} />
    </svg>
  );
}
