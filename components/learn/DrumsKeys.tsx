// Drawings for the drum set and keyboard anatomy lessons, in the same style as Guitars.tsx (gradients, no filters).
import { useId } from "react";
import { INSTRUMENTS, type Part } from "@/lib/anatomy";
import { Metal } from "./Guitars";

const r1 = (n: number) => Math.round(n * 10) / 10;
type U = (n: string) => string;

/** A drum seen from slightly above: shell, lugs with tension rods, two hoops and the head. */
function Drum({ x, y, rx, ry, h, fill, lugs, u }: { x: number; y: number; rx: number; ry: number; h: number; fill: string; lugs: number[]; u: U }) {
  const band = (top: number, t: number) => `M${x - rx} ${top} A${rx} ${ry} 0 0 0 ${x + rx} ${top} v${t} A${rx} ${ry} 0 0 1 ${x - rx} ${top + t} Z`;
  return (
    <g>
      <path d={band(y, h)} fill={fill} />
      <path d={band(y + 5, 5)} fill="#000" opacity={0.28} />
      {lugs.map((deg) => {
        const a = (deg * Math.PI) / 180, lx = r1(x + rx * Math.cos(a)), ly = y + ry * Math.sin(a);
        const w = r1(1.6 + 2.6 * Math.sin(a)); // lugs turn away towards the sides
        return (
          <g key={deg}>
            <line x1={lx} x2={lx} y1={r1(ly + 3)} y2={r1(ly + h)} stroke="#d9dcdf" strokeWidth={1.1} />
            <rect x={r1(lx - w)} y={r1(ly + h * 0.36)} width={r1(w * 2)} height={r1(h * 0.34)} rx={1.8} fill={u("m")} stroke="#3c3f43" strokeWidth={0.5} />
          </g>
        );
      })}
      <path d={band(y + h - 3, 5)} fill={u("hoop")} stroke="#3c3f43" strokeWidth={0.5} />
      <path d={band(y, 5.5)} fill={u("hoop")} stroke="#3c3f43" strokeWidth={0.5} />
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#d9dcdf" stroke="#5d6165" strokeWidth={0.8} />
      <ellipse cx={x} cy={y + 0.8} rx={rx - 3} ry={ry - 1.8} fill={u("head")} stroke="#8c877a" strokeWidth={0.6} />
      <ellipse cx={r1(x - rx * 0.2)} cy={r1(y - ry * 0.25)} rx={r1(rx * 0.55)} ry={r1(ry * 0.4)} fill="#fff" opacity={0.3} />
    </g>
  );
}

function Cymbal({ x, y, rx, ry, turn = 0, u, bell = true }: { x: number; y: number; rx: number; ry: number; turn?: number; u: U; bell?: boolean }) {
  return (
    <g transform={`rotate(${turn} ${x} ${y})`}>
      <ellipse cx={x} cy={y + 2} rx={rx} ry={ry} fill="#5b3f0c" />
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={u("cym")} stroke="#fbe6a4" strokeWidth={0.7} />
      {[0.9, 0.78, 0.66, 0.54, 0.42].map((k) => <ellipse key={k} cx={x} cy={y} rx={r1(rx * k)} ry={r1(ry * k)} fill="none" stroke="#6b4a10" strokeOpacity={0.35} strokeWidth={0.7} />)}
      {bell && <path d={`M${r1(x - rx * 0.2)} ${y} Q${r1(x - rx * 0.13)} ${r1(y - ry * 0.75)} ${x} ${r1(y - ry * 0.75)} T${r1(x + rx * 0.2)} ${y} Q${x} ${r1(y + ry * 0.4)} ${r1(x - rx * 0.2)} ${y} Z`} fill={u("cym")} stroke="#6b4a10" strokeOpacity={0.6} strokeWidth={0.7} />}
      <rect x={x - 1.4} y={y - ry * 0.75 - 9} width={2.8} height={10} rx={1} fill={u("m")} />
      <rect x={x - 4} y={y - ry * 0.75 - 7} width={8} height={3.4} rx={1.5} fill={u("m")} stroke="#3c3f43" strokeWidth={0.4} />
    </g>
  );
}

/** Upright stand with folding legs. */
function Stand({ x, top, foot = 306, reach = 26, u }: { x: number; top: number; foot?: number; reach?: number; u: U }) {
  return (
    <g>
      <g stroke="#8d9297" strokeWidth={3} strokeLinecap="round">
        <line x1={x} y1={foot - 34} x2={x - reach} y2={foot} /><line x1={x} y1={foot - 34} x2={x + reach} y2={foot} /><line x1={x} y1={foot - 34} x2={x + 3} y2={foot + 4} />
      </g>
      {[x - reach, x + reach, x + 3].map((fx, i) => <ellipse key={i} cx={fx} cy={i === 2 ? foot + 5 : foot + 1} rx={4} ry={2.4} fill="#111" />)}
      <rect x={x - 1.7} y={top} width={3.4} height={foot - 30 - top} fill={u("tube")} />
      <rect x={x - 2.8} y={r1((top + foot) / 2)} width={5.6} height={foot - 30 - r1((top + foot) / 2)} rx={1} fill={u("tube")} />
      <rect x={x - 4.5} y={r1((top + foot) / 2) - 3} width={9} height={6} rx={2} fill="#3c3f43" />
    </g>
  );
}

/** Seen from the drummer's seat: hi-hat on the left, floor tom on the right. Tap a drum to hear it. */
export function Drums({ onHit }: { onHit: (p: Part) => void }) {
  const id = "dr" + useId().replace(/\W/g, "");
  const u: U = (n) => `url(#${id}${n})`;
  const hit = (part: string) => ({ onClick: () => onHit(INSTRUMENTS.drums.parts.find((p) => p.id === part)!), className: "cursor-pointer" });
  const lugs = [18, 54, 90, 126, 162];
  return (
    <>
      <defs>
        <linearGradient id={`${id}shell`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#3d0a12" /><stop offset="0.28" stopColor="#d23a4a" /><stop offset="0.42" stopColor="#a81f30" /><stop offset="0.8" stopColor="#6d101d" /><stop offset="1" stopColor="#2c060c" /></linearGradient>
        <linearGradient id={`${id}steel`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#5d6165" /><stop offset="0.25" stopColor="#f7f8f9" /><stop offset="0.45" stopColor="#a5aaaf" /><stop offset="0.7" stopColor="#dfe2e5" /><stop offset="1" stopColor="#4b4f53" /></linearGradient>
        <linearGradient id={`${id}hoop`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#7c8186" /><stop offset="0.3" stopColor="#ffffff" /><stop offset="0.55" stopColor="#a9aeb3" /><stop offset="0.75" stopColor="#eceef0" /><stop offset="1" stopColor="#6b7075" /></linearGradient>
        <linearGradient id={`${id}tube`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#6b7075" /><stop offset="0.4" stopColor="#f1f3f4" /><stop offset="1" stopColor="#63686c" /></linearGradient>
        <radialGradient id={`${id}head`} cx="42%" cy="35%" r="75%"><stop offset="0" stopColor="#fffdf6" /><stop offset="0.7" stopColor="#ebe6d8" /><stop offset="1" stopColor="#c4bda9" /></radialGradient>
        <linearGradient id={`${id}cym`} x1="0" x2="1" y1="0" y2="0.25"><stop offset="0" stopColor="#a87820" /><stop offset="0.2" stopColor="#f2cf6b" /><stop offset="0.36" stopColor="#c3922f" /><stop offset="0.52" stopColor="#fff0b8" /><stop offset="0.66" stopColor="#cc9b36" /><stop offset="0.84" stopColor="#eec660" /><stop offset="1" stopColor="#94681a" /></linearGradient>
        <radialGradient id={`${id}floor`}><stop offset="0" stopColor="#000" stopOpacity={0.6} /><stop offset="1" stopColor="#000" stopOpacity={0} /></radialGradient>
        <Metal id={`${id}m`} />
      </defs>
      <ellipse cx={290} cy={304} rx={285} ry={24} fill={u("floor")} />
      <Stand x={160} top={84} u={u} /><Stand x={478} top={98} u={u} /><Stand x={66} top={134} reach={24} u={u} />
      <g {...hit("crash")}><Cymbal x={160} y={84} rx={70} ry={14} turn={-9} u={u} /></g>
      <g {...hit("ride")}><Cymbal x={478} y={98} rx={82} ry={17} turn={8} u={u} /></g>
      {/* kick: batter head, wooden hoop with claws, pedal in front */}
      <g {...hit("kick")}>
        <circle cx={295} cy={228} r={75} fill="#2c060c" />
        <circle cx={295} cy={228} r={71.5} fill="none" stroke={u("shell")} strokeWidth={8} />
        <circle cx={295} cy={228} r={67} fill={u("head")} stroke={u("hoop")} strokeWidth={2.5} />
        <circle cx={295} cy={228} r={52} fill="none" stroke="#a49d8a" strokeOpacity={0.45} strokeWidth={0.9} />
        <circle cx={295} cy={234} r={13} fill="#cfc8b6" stroke="#a49d8a" strokeWidth={0.7} />
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i} transform={`rotate(${22.5 + i * 45} 295 228)`}><rect x={291} y={150.5} width={8} height={13} rx={2} fill={u("m")} stroke="#3c3f43" strokeWidth={0.5} /><rect x={294} y={146} width={2} height={5} fill="#d9dcdf" /></g>
        ))}
        <path d="M278 296 V276 H312 V296" fill="none" stroke={u("hoop")} strokeWidth={4} strokeLinejoin="round" />
        <line x1={295} y1={278} x2={295} y2={238} stroke="#e4e7ea" strokeWidth={2.6} />
        <rect x={287} y={225} width={16} height={18} rx={6} fill="#f6f2e8" stroke="#77705d" strokeWidth={0.8} /><rect x={287} y={232} width={16} height={4} fill="#b3192b" />
        <path d="M285 284 H305 L311 322 Q295 327 279 322 Z" fill="#3a3d41" stroke="#0c0d0e" strokeWidth={1} />
        <path d="M288 289 H302 L306 317 Q295 320 284 317 Z" fill={u("m")} opacity={0.85} />
        {[294, 300, 306, 312].map((y) => <line key={y} x1={289} x2={301} y1={y} y2={y} stroke="#3c3f43" strokeWidth={1.4} strokeLinecap="round" />)}
      </g>
      <path d="M284 168 L276 142 M306 168 L314 142" stroke="#b9bdc2" strokeWidth={5} />
      <g {...hit("tom")}><Drum x={246} y={112} rx={43} ry={14} h={38} fill={u("shell")} lugs={lugs} u={u} /></g>
      <g {...hit("tom")}><Drum x={342} y={112} rx={46} ry={15} h={42} fill={u("shell")} lugs={lugs} u={u} /></g>
      <g stroke="#b9bdc2" strokeWidth={3.6} strokeLinecap="round">{[[388, 304], [496, 304], [444, 316]].map(([x, y]) => <line key={x} x1={x} x2={x} y1={236} y2={y} />)}</g>
      {[[388, 305], [496, 305], [444, 317]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx={4.6} ry={2.8} fill="#111" />)}
      <g {...hit("floor")}><Drum x={442} y={202} rx={58} ry={19} h={70} fill={u("shell")} lugs={lugs} u={u} /></g>
      <Stand x={158} top={244} foot={310} reach={34} u={u} />
      <path d="M112 236 L158 262 L204 236" fill="none" stroke="#a3a8ad" strokeWidth={3.4} strokeLinecap="round" />
      <g {...hit("snare")}><Drum x={158} y={206} rx={54} ry={17} h={26} fill={u("steel")} lugs={lugs} u={u} /></g>
      <path d="M57 300 H75 L79 320 H53 Z" fill={u("m")} stroke="#0c0d0e" strokeWidth={0.8} />
      <g {...hit("hihat")}>
        <ellipse cx={66} cy={165} rx={48} ry={9} fill="#5b3f0c" /><ellipse cx={66} cy={163} rx={48} ry={9} fill={u("cym")} />
        <Cymbal x={66} y={157} rx={48} ry={9} u={u} />
      </g>
    </>
  );
}

export function Keys() {
  const id = "ky" + useId().replace(/\W/g, "");
  const u: U = (n) => `url(#${id}${n})`;
  const x0 = 80, kw = 500 / 22, top = 126; // C3 to C6
  const whites = Array.from({ length: 22 }, (_, i) => i);
  const wheel = (x: number, at: number) => (
    <g key={x}>
      <rect x={x - 9} y={134} width={18} height={76} rx={6} fill="#070809" stroke="#4a4d51" strokeWidth={0.8} />
      <rect x={x - 6} y={138} width={12} height={68} rx={4} fill={u("wheel")} />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1={x - 6} x2={x + 6} y1={143 + i * 5.3} y2={143 + i * 5.3} stroke="#000" strokeOpacity={0.55} strokeWidth={1} />)}
      <rect x={x - 6} y={at} width={12} height={4} rx={1.5} fill="#e8eaec" />
    </g>
  );
  return (
    <>
      <defs>
        <linearGradient id={`${id}case`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#4c5056" /><stop offset="0.05" stopColor="#33363b" /><stop offset="0.4" stopColor="#24262a" /><stop offset="1" stopColor="#15171a" /></linearGradient>
        <linearGradient id={`${id}wood`} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#6b3d1f" /><stop offset="0.5" stopColor="#a5673a" /><stop offset="1" stopColor="#5a3118" /></linearGradient>
        <linearGradient id={`${id}white`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#b9b9b4" /><stop offset="0.14" stopColor="#f1f1ed" /><stop offset="0.9" stopColor="#ffffff" /><stop offset="1" stopColor="#d5d5cf" /></linearGradient>
        <linearGradient id={`${id}mid`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#86c79c" /><stop offset="0.14" stopColor="#b5efc8" /><stop offset="0.9" stopColor="#d6fbe2" /><stop offset="1" stopColor="#8fd3a6" /></linearGradient>
        <linearGradient id={`${id}black`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#050505" /><stop offset="0.8" stopColor="#2b2c2f" /><stop offset="0.86" stopColor="#55575c" /><stop offset="0.9" stopColor="#17181a" /><stop offset="1" stopColor="#060606" /></linearGradient>
        <linearGradient id={`${id}wheel`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#17181a" /><stop offset="0.5" stopColor="#7b8086" /><stop offset="1" stopColor="#17181a" /></linearGradient>
        <linearGradient id={`${id}screen`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#12573a" /><stop offset="1" stopColor="#062418" /></linearGradient>
        <radialGradient id={`${id}knob`} cx="38%" cy="30%" r="80%"><stop offset="0" stopColor="#7d8288" /><stop offset="0.5" stopColor="#2f3237" /><stop offset="1" stopColor="#0c0d0e" /></radialGradient>
        <Metal id={`${id}m`} />
      </defs>
      <rect x={10} y={62} width={582} height={172} rx={9} fill="#000" opacity={0.45} />
      <rect x={8} y={56} width={584} height={172} rx={8} fill={u("case")} stroke="#5a5e64" strokeWidth={0.8} />
      {[8, 583].map((x) => <rect key={x} x={x} y={56} width={9} height={172} rx={4} fill={u("wood")} stroke="#2c170b" strokeWidth={0.7} />)}
      {/* panel: buttons, sliders, screen, knobs */}
      {[0, 1].flatMap((row) => [0, 1, 2, 3, 4].map((i) => (
        <g key={`${row}${i}`}>
          <rect x={32 + i * 23} y={72 + row * 20} width={17} height={11} rx={2.4} fill="#50545a" stroke="#0c0d0e" strokeWidth={0.8} />
          <rect x={33.5 + i * 23} y={73.2 + row * 20} width={14} height={2.4} rx={1.2} fill="#fff" opacity={0.2} />
          {row === 0 && i === 1 && <circle cx={40.5 + i * 23} cy={78.5} r={1.8} fill="#1ed760" />}
        </g>
      )))}
      {[86, 76, 93, 82].map((y, i) => (
        <g key={i}>
          <rect x={166 + i * 19} y={69} width={3} height={40} rx={1.5} fill="#050505" />
          <rect x={161 + i * 19} y={y} width={13} height={8} rx={2} fill={u("m")} stroke="#0c0d0e" strokeWidth={0.6} /><line x1={161 + i * 19} x2={174 + i * 19} y1={y + 4} y2={y + 4} stroke="#1c1d1f" strokeWidth={1} />
        </g>
      ))}
      <rect x={250} y={66} width={122} height={48} rx={5} fill="#060707" stroke="#5a5e64" strokeWidth={0.8} />
      <rect x={255} y={71} width={112} height={38} rx={3} fill={u("screen")} />
      <text x={262} y={83} fontSize={7} fontWeight={700} fill="#8ff0b4" fillOpacity={0.75}>PATCH 012</text>
      <text x={262} y={96} fontSize={12.5} fontWeight={800} fill="#4dff94">WARM PAD</text>
      <path d="M335 103 V97 M340 103 V91 M345 103 V86 M350 103 V93 M355 103 V89 M360 103 V98" stroke="#1ed760" strokeWidth={2.6} />
      <path d="M255 71 H330 L300 109 H255 Z" fill="#fff" opacity={0.06} />
      {[-40, 20, 65, -100, -10].map((turn, i) => {
        const x = 402 + i * 38;
        return (
          <g key={i}>
            <circle cx={x} cy={89} r={14.5} fill="none" stroke="#8b9096" strokeWidth={1.4} strokeDasharray="1 5.1" />
            <circle cx={x + 1} cy={91} r={10.5} fill="#000" opacity={0.5} />
            <circle cx={x} cy={89} r={10.5} fill={u("knob")} stroke="#050505" strokeWidth={0.8} />
            <line x1={x} x2={x} y1={80.5} y2={85.5} stroke="#fff" strokeWidth={1.8} strokeLinecap="round" transform={`rotate(${turn} ${x} 89)`} />
          </g>
        );
      })}
      {wheel(36, 170)}{wheel(61, 194)}
      <rect x={x0 - 2} y={top - 5} width={504} height={96} rx={2} fill="#050505" />
      <rect x={x0 - 1} y={top - 3.5} width={502} height={3} fill="#a3182a" />
      {whites.map((i) => (
        <g key={i}>
          <rect x={r1(x0 + i * kw)} y={top} width={r1(kw - 1)} height={88} rx={2.2} fill={i === 7 ? u("mid") : u("white")} />
          <line x1={r1(x0 + (i + 1) * kw - 1.8)} x2={r1(x0 + (i + 1) * kw - 1.8)} y1={top + 2} y2={top + 86} stroke="#000" strokeOpacity={0.16} />
        </g>
      ))}
      {whites.slice(0, 21).filter((i) => ![2, 6].includes(i % 7)).map((i) => {
        const x = r1(x0 + (i + 1) * kw - kw * 0.3), w = r1(kw * 0.6);
        return (
          <g key={i}>
            <rect x={x + 1.5} y={top} width={w + 1.5} height={57} rx={2} fill="#000" opacity={0.28} />
            <rect x={x} y={top} width={w} height={54} rx={2} fill={u("black")} />
            <rect x={x + 2} y={top + 2} width={1.6} height={42} rx={0.8} fill="#fff" opacity={0.2} />
          </g>
        );
      })}
      <path d={`M${x0 + 1} 219 v5 h${r1(kw * 7 - 3)} v-5`} fill="none" stroke="#1ed760" strokeWidth={2.2} strokeLinejoin="round" />
      {/* sustain pedal on its cable */}
      <path d="M400 228 C400 252 372 268 404 268 H424" fill="none" stroke="#000" strokeWidth={5} /><path d="M400 228 C400 252 372 268 404 268 H424" fill="none" stroke="#55595e" strokeWidth={2.6} />
      <rect x={424} y={250} width={44} height={36} rx={6} fill={u("case")} stroke="#6b7075" strokeWidth={0.8} />
      <path d="M452 260 H496 Q512 260 512 268 Q512 276 496 276 H452 Z" fill="#000" opacity={0.5} transform="translate(1 3)" />
      <path d="M452 260 H496 Q512 260 512 268 Q512 276 496 276 H452 Z" fill={u("m")} stroke="#4b4f53" strokeWidth={0.8} />
    </>
  );
}
