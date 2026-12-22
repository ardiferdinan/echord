// Drawings for the guitar and bass anatomy lessons, laid flat with the headstock on the right (low string on top).
// Lengths follow real instruments (scale length, fret spacing, body size); strings run along y = 120.
// Shading is gradients and stacked strokes only, no SVG filters, so the pulsing hotspots stay cheap on phones.
import { useId } from "react";

const r1 = (n: number) => Math.round(n * 10) / 10;
const MID = 120;
type Scale = { bridge: number; nut: number; strings: number; wNut: number; wBridge: number };
const fretAt = (s: Scale, n: number) => r1(s.nut - (s.nut - s.bridge) * (1 - 2 ** (-n / 12)));
/** Outer strings' spread at x: narrow at the nut, wider at the bridge. */
const spread = (s: Scale, x: number) => s.wNut + ((s.nut - x) / (s.nut - s.bridge)) * (s.wBridge - s.wNut);
const stringY = (s: Scale, i: number, x: number) => r1(MID - spread(s, x) / 2 + (spread(s, x) * i) / (s.strings - 1));

/** Colour that deepens towards the outline (sunburst, rounded edges): wide faint strokes kept inside the shape. */
function Edge({ d, clip, color, depth, opacity = 0.16, steps = 8 }: { d: string; clip: string; color: string; depth: number; opacity?: number; steps?: number }) {
  return (
    <g clipPath={`url(#${clip})`} fill="none" stroke={color} strokeOpacity={opacity} strokeLinejoin="round">
      {Array.from({ length: steps }, (_, i) => <path key={i} d={d} strokeWidth={r1((depth * 2 * (i + 1)) / steps)} />)}
    </g>
  );
}

/** Wood grain along the strings, clipped to a shape. */
function Grain({ clip, x0, x1, y0, y1, gap, color, opacity }: { clip: string; x0: number; x1: number; y0: number; y1: number; gap: number; color: string; opacity: number }) {
  const w = x1 - x0;
  return (
    <g clipPath={`url(#${clip})`} fill="none" stroke={color} strokeWidth={0.6}>
      {Array.from({ length: Math.floor((y1 - y0) / gap) }, (_, i) => {
        const y = r1(y0 + i * gap), a = ((i * 7) % 5) - 2;
        return <path key={i} d={`M${x0} ${y} C${r1(x0 + w / 3)} ${y + a * 0.6} ${r1(x0 + (2 * w) / 3)} ${y - a * 0.6} ${x1} ${y}`} strokeOpacity={r1(opacity * (6 + ((i * 3) % 5))) / 100} />;
      })}
    </g>
  );
}

export function Metal({ id }: { id: string }) {
  return <linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fbfbfb" /><stop offset="0.45" stopColor="#b9bdc2" /><stop offset="0.6" stopColor="#8b9096" /><stop offset="1" stopColor="#dfe2e5" /></linearGradient>;
}

/** Fingerboard with its frets, inlays and nut. */
function Board({ s, frets, wood, edge, id }: { s: Scale; frets: number; wood: [string, string]; edge: string; id: string }) {
  const end = fretAt(s, frets) - 5;
  const half = (x: number) => r1(spread(s, x) / 2 + 3.5);
  const mid = (n: number) => r1((fretAt(s, n) + fretAt(s, n - 1)) / 2);
  const d = `M${end} ${MID - half(end)} L${s.nut} ${MID - half(s.nut)} V${MID + half(s.nut)} L${end} ${MID + half(end)} Z`;
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={wood[1]} /><stop offset="0.5" stopColor={wood[0]} /><stop offset="1" stopColor={wood[1]} /></linearGradient>
        <clipPath id={`${id}c`}><path d={d} /></clipPath>
      </defs>
      <path d={d} transform="translate(1 4)" fill="#000" opacity={0.35} />
      <path d={d} fill={`url(#${id})`} stroke={edge} strokeWidth={1} />
      <Grain clip={`${id}c`} x0={end} x1={s.nut} y0={MID - 20} y1={MID + 20} gap={2.3} color="#000" opacity={2.6} />
      {[3, 5, 7, 9, 15, 17, 19, 21].filter((n) => n <= frets).map((n) => <circle key={n} cx={mid(n)} cy={MID} r={2.6} fill="#f3eee0" stroke="#b9b09a" strokeWidth={0.5} />)}
      {[-7, 7].map((o) => <circle key={o} cx={mid(12)} cy={MID + o} r={2.6} fill="#f3eee0" stroke="#b9b09a" strokeWidth={0.5} />)}
      {Array.from({ length: frets }, (_, i) => {
        const x = fretAt(s, i + 1), h = half(x);
        return (
          <g key={i}>
            <line x1={x - 0.9} x2={x - 0.9} y1={MID - h} y2={MID + h} stroke="#000" strokeOpacity={0.45} strokeWidth={1.2} />
            <line x1={x} x2={x} y1={MID - h} y2={MID + h} stroke="#d9dadc" strokeWidth={1.3} />
          </g>
        );
      })}
      <rect x={s.nut} y={MID - half(s.nut) - 0.5} width={4.5} height={2 * half(s.nut) + 1} rx={1} fill="#f6f0df" stroke="#a89f88" strokeWidth={0.6} />
    </g>
  );
}

/** Strings from their anchor over the saddle and nut to the tuner posts; wound ones are thicker and warmer. */
function Strings({ s, anchor, posts, gauge, wound, warm }: { s: Scale; anchor: number; posts: [number, number][]; gauge: [number, number]; wound: number; warm: string }) {
  return (
    <g fill="none" strokeLinejoin="round">
      {posts.map(([px, py], i) => {
        const w = r1(gauge[0] + ((gauge[1] - gauge[0]) * i) / (s.strings - 1));
        const d = `M${anchor} ${stringY(s, i, s.bridge)} H${s.bridge} L${s.nut + 2} ${stringY(s, i, s.nut)} L${px} ${py}`;
        return (
          <g key={i}>
            <path d={d} stroke="#000" strokeOpacity={0.35} strokeWidth={w} transform="translate(0 1.6)" />
            <path d={d} stroke={i < wound ? warm : "#e4e7ea"} strokeWidth={w} />
            <path d={d} stroke="#fff" strokeOpacity={0.55} strokeWidth={r1(w * 0.3)} transform={`translate(0 ${r1(-w * 0.2)})`} />
          </g>
        );
      })}
    </g>
  );
}

/** Tuner: button outside the headstock (dir -1 above, 1 below), shaft and the post the string winds on. */
function Tuner({ x, y, edge, dir, metal, big = 1, cream }: { x: number; y: number; edge: number; dir: 1 | -1; metal: string; big?: number; cream?: boolean }) {
  const cy = edge + dir * (8 + 3 * big);
  return (
    <g>
      <rect x={x - 1.5 * big} y={Math.min(edge, cy)} width={3 * big} height={Math.abs(cy - edge)} fill={`url(#${metal})`} />
      <ellipse cx={x} cy={cy} rx={5.4 * big} ry={4.6 * big} fill={cream ? "#efe6cf" : `url(#${metal})`} stroke="#4b4d50" strokeWidth={0.7} />
      <ellipse cx={x - 1.2} cy={cy - 1.5} rx={2.6 * big} ry={1.2 * big} fill="#fff" opacity={0.6} />
      <circle cx={x} cy={y} r={4 * big} fill={`url(#${metal})`} stroke="#4b4d50" strokeWidth={0.6} />
    </g>
  );
}
const Post = ({ x, y, r = 2 }: { x: number; y: number; r?: number }) => <circle cx={x} cy={y} r={r} fill="#f4f5f6" stroke="#55585c" strokeWidth={0.7} />;

const Knob = ({ x, y, r = 8.5, face }: { x: number; y: number; r?: number; face: string }) => (
  <g>
    <circle cx={x + 1} cy={y + 2} r={r} fill="#000" opacity={0.35} />
    <circle cx={x} cy={y} r={r} fill={face} stroke="#00000066" strokeWidth={0.8} />
    <circle cx={x} cy={y} r={r - 0.8} fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={1.6} strokeDasharray="1 1.3" />
    <circle cx={x} cy={y} r={r * 0.62} fill="#fff" fillOpacity={0.16} />
    <line x1={x} x2={x} y1={y - r + 1.5} y2={y - r * 0.4} stroke="#fff" strokeWidth={1.4} strokeLinecap="round" />
  </g>
);
const Screw = ({ x, y }: { x: number; y: number }) => (
  <g><circle cx={x} cy={y} r={1.7} fill="#d5d8db" stroke="#6d7074" strokeWidth={0.4} /><path d={`M${x - 1} ${y - 0.6} l2 1.2`} stroke="#55585c" strokeWidth={0.5} /></g>
);

/** Output jack on its small metal plate. */
const Jack = ({ x, y, metal, turn }: { x: number; y: number; metal: string; turn: number }) => (
  <g transform={`rotate(${turn} ${x} ${y})`}>
    <rect x={x - 15} y={y - 7} width={30} height={14} rx={7} fill={`url(#${metal})`} stroke="#5d6165" strokeWidth={0.7} />
    <Screw x={x - 11} y={y} /><Screw x={x + 11} y={y} />
    <circle cx={x} cy={y} r={4.6} fill="#888d92" stroke="#4d5054" strokeWidth={0.8} /><circle cx={x} cy={y} r={2.5} fill="#08090a" />
  </g>
);

export function Acoustic() {
  const id = "ac" + useId().replace(/\W/g, "");
  const u = (n: string) => `url(#${id}${n})`;
  const s: Scale = { bridge: 128, nut: 489, strings: 6, wNut: 20, wBridge: 30 };
  const body = "M10 120 C10 58 40 13 90 13 C137 13 156 49 192 50 C215 50 226 38 250 40 C276 42 289 70 289 104 L289 136 C289 170 276 198 250 200 C226 202 215 190 192 190 C156 191 137 227 90 227 C40 227 10 182 10 120 Z";
  const head = "M489 106 L497 105 C503 101 504 95 512 94 L577 90 C586 91 585 101 592 106 C588 115 588 125 592 134 C585 139 586 149 577 150 L512 146 C504 145 503 139 497 135 L489 134 Z";
  const xs = [515, 541, 567];
  const posts: [number, number][] = [[515, 105], [541, 104], [567, 103], [567, 137], [541, 136], [515, 135]];
  return (
    <>
      <defs>
        <radialGradient id={`${id}top`} gradientUnits="userSpaceOnUse" cx={150} cy={85} r={190}><stop offset="0" stopColor="#f3cd8c" /><stop offset="0.6" stopColor="#dfa65c" /><stop offset="1" stopColor="#b97633" /></radialGradient>
        <linearGradient id={`${id}head`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#5a3420" /><stop offset="1" stopColor="#2a160c" /></linearGradient>
        <radialGradient id={`${id}hole`} cx="50%" cy="38%" r="65%"><stop offset="0" stopColor="#0a0503" /><stop offset="0.75" stopColor="#1c0f08" /><stop offset="1" stopColor="#4a2b17" /></radialGradient>
        <linearGradient id={`${id}guard`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#5b2a17" /><stop offset="0.5" stopColor="#2b110a" /><stop offset="1" stopColor="#63301a" /></linearGradient>
        <linearGradient id={`${id}shine`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity={0.2} /><stop offset="0.45" stopColor="#fff" stopOpacity={0} /></linearGradient>
        <Metal id={`${id}m`} />
        <clipPath id={`${id}c`}><path d={body} /></clipPath>
      </defs>
      <path d={body} fill="#3a1d0e" stroke="#3a1d0e" strokeWidth={9} strokeLinejoin="round" />
      <path d={body} fill={u("top")} stroke="#f7ecd2" strokeWidth={4} />
      <Grain clip={`${id}c`} x0={8} x1={291} y0={14} y1={228} gap={3.1} color="#8a4f1d" opacity={2.6} />
      <Edge d={body} clip={`${id}c`} color="#6b3410" depth={20} opacity={0.07} />
      <path d={body} fill="none" stroke="#3a1d0e" strokeWidth={0.8} transform="translate(5.6 4.6) scale(.9625)" />
      <path d={body} fill={u("shine")} />
      {/* rosette and sound hole */}
      <circle cx={214} cy={MID} r={37} fill="none" stroke="#3a1d0e" strokeWidth={1.2} />
      <circle cx={214} cy={MID} r={33.5} fill="none" stroke="#f4e6c4" strokeWidth={4.5} />
      <circle cx={214} cy={MID} r={33.5} fill="none" stroke="#5a2c14" strokeWidth={3.4} strokeDasharray="2.6 1.7" />
      <circle cx={214} cy={MID} r={27.5} fill={u("hole")} stroke="#f4e6c4" strokeWidth={1.4} />
      <path d="M205 157 C220 160 238 154 246 145 C252 158 262 170 258 183 C250 194 216 196 200 184 C190 176 194 160 205 157 Z" fill={u("guard")} stroke="#1a0a05" strokeWidth={0.8} />
      <path d="M206 160 C222 163 236 158 245 150 C240 166 214 172 199 172 C198 166 201 161 206 160 Z" fill="#fff" opacity={0.12} />
      {/* bridge, pins, saddle */}
      <path d="M110 80 C120 78 126 82 134 86 L138 100 V140 L134 154 C126 158 120 162 110 160 C106 140 106 100 110 80 Z" fill="#000" opacity={0.3} transform="translate(1.5 3)" />
      <path d="M110 80 C120 78 126 82 134 86 L138 100 V140 L134 154 C126 158 120 162 110 160 C106 140 106 100 110 80 Z" fill={u("head")} stroke="#1a0c05" strokeWidth={0.8} />
      <rect x={126} y={100} width={4} height={40} rx={1.6} fill="#fbf6e6" stroke="#9c927a" strokeWidth={0.5} />
      <path d={head} fill={u("head")} stroke="#1a0c05" strokeWidth={1} />
      <path d={head} fill="none" stroke="#f0e2c0" strokeWidth={0.8} strokeOpacity={0.6} transform="translate(27.2 6) scale(.95)" />
      {xs.map((x, i) => <Tuner key={x} x={x} y={posts[i][1]} edge={94 - i * 1.6} dir={-1} metal={`${id}m`} cream />)}
      {xs.map((x, i) => <Tuner key={x} x={x} y={posts[5 - i][1]} edge={146 + i * 1.6} dir={1} metal={`${id}m`} cream />)}
      <Board s={s} frets={20} wood={["#4a2b1b", "#2e190f"]} edge="#1a0c05" id={`${id}b`} />
      <Strings s={s} anchor={117} posts={posts} gauge={[2, 0.8]} wound={4} warm="#d9a860" />
      {posts.map((_, i) => <circle key={i} cx={117} cy={stringY(s, i, s.bridge)} r={2.1} fill="#fbf6e6" stroke="#6b5f48" strokeWidth={0.6} />)}
      {posts.map(([x, y], i) => <Post key={i} x={x} y={y} />)}
    </>
  );
}

const E_BODY = "M12 122 C10 78 28 34 70 28 C104 23 128 44 160 42 C196 40 222 20 262 22 C290 24 302 34 298 44 C293 54 268 54 256 72 C248 84 250 94 250 104 L250 138 C250 150 246 156 250 166 C256 178 276 178 280 190 C283 202 264 212 238 210 C206 207 190 194 160 197 C126 200 104 216 68 212 C28 206 13 166 12 122 Z";
const E_GUARD = "M250 100 C246 80 254 64 276 45 C284 35 262 31 240 42 C222 52 206 66 180 72 C154 77 118 76 116 90 L116 146 C106 154 94 166 92 176 C92 188 104 189 114 184 C134 176 172 182 200 182 C224 182 240 196 258 196 C270 194 262 182 250 174 C242 166 248 152 250 140 Z";

export function Electric() {
  const id = "el" + useId().replace(/\W/g, "");
  const u = (n: string) => `url(#${id}${n})`;
  const s: Scale = { bridge: 107, nut: 490, strings: 6, wNut: 20, wBridge: 30 };
  const head = "M490 107 C497 106 497 97 505 96 L578 105 C592 107 597 114 594 122 C590 135 574 143 560 139 C546 134 544 133 530 133 L490 133 Z";
  const posts = Array.from({ length: 6 }, (_, i): [number, number] => [510 + i * 13, r1(106 + i * 2.7)]);
  return (
    <>
      <defs>
        <radialGradient id={`${id}body`} gradientUnits="userSpaceOnUse" cx={140} cy={115} r={165}><stop offset="0" stopColor="#ffc94f" /><stop offset="0.45" stopColor="#ee8f2a" /><stop offset="1" stopColor="#b43c14" /></radialGradient>
        <linearGradient id={`${id}guard`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#fffdf5" /><stop offset="1" stopColor="#ddd8c8" /></linearGradient>
        <linearGradient id={`${id}head`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f3d6a0" /><stop offset="1" stopColor="#c9985a" /></linearGradient>
        <linearGradient id={`${id}shine`} x1="0.2" x2="0.6" y1="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity={0.2} /><stop offset="0.4" stopColor="#fff" stopOpacity={0} /></linearGradient>
        <Metal id={`${id}m`} />
        <clipPath id={`${id}c`}><path d={E_BODY} /></clipPath>
      </defs>
      <path d={E_BODY} fill="#120503" stroke="#120503" strokeWidth={5} strokeLinejoin="round" transform="translate(1 3)" />
      <path d={E_BODY} fill={u("body")} />
      <Grain clip={`${id}c`} x0={8} x1={300} y0={22} y1={214} gap={4.3} color="#7a2a08" opacity={1.6} />
      <Edge d={E_BODY} clip={`${id}c`} color="#1d0603" depth={34} opacity={0.2} steps={10} />
      <path d={E_BODY} fill={u("shine")} />
      <path d={E_BODY} fill="none" stroke="#fff" strokeOpacity={0.22} strokeWidth={1} />
      <path d={E_GUARD} fill="#000" opacity={0.35} transform="translate(1 2.5)" />
      <path d={E_GUARD} fill={u("guard")} stroke="#24211b" strokeWidth={1.6} />
      <path d={E_GUARD} fill="none" stroke="#fff" strokeWidth={0.7} />
      {[[262, 44], [222, 60], [184, 76], [126, 83], [100, 177], [178, 177], [254, 190]].map(([x, y]) => <Screw key={x} x={x} y={y} />)}
      {/* three single coils, the bridge one slanted */}
      {[[132, 7], [168, 0], [201, 0]].map(([x, turn]) => (
        <g key={x} transform={`rotate(${turn} ${x} 120)`}>
          <rect x={x - 6.5} y={94} width={13} height={52} rx={6.5} fill="#000" opacity={0.3} transform="translate(1 2)" />
          <rect x={x - 6.5} y={94} width={13} height={52} rx={6.5} fill="#f4efe0" stroke="#8d8672" strokeWidth={0.8} />
          {posts.map((_, i) => <circle key={i} cx={x} cy={stringY(s, i, x)} r={2} fill={u("m")} stroke="#5d6165" strokeWidth={0.5} />)}
        </g>
      ))}
      {/* tremolo bridge with its arm */}
      <path d="M100 147 C94 164 74 165 40 161" fill="none" stroke="#3c3f43" strokeWidth={4.4} strokeLinecap="round" transform="translate(1 2)" opacity={0.5} />
      <path d="M100 147 C94 164 74 165 40 161" fill="none" stroke="#cfd3d7" strokeWidth={3.4} strokeLinecap="round" />
      <path d="M52 162.4 L34 160" stroke="#fbf7ea" strokeWidth={6} strokeLinecap="round" />
      <rect x={88} y={94} width={26} height={56} rx={2.5} fill={u("m")} stroke="#5d6165" strokeWidth={0.8} />
      {posts.map((_, i) => {
        const y = stringY(s, i, s.bridge);
        return (
          <g key={i}>
            <rect x={91} y={y - 2.6} width={18} height={5.2} rx={1} fill="#e9ecee" stroke="#6d7074" strokeWidth={0.6} />
            <circle cx={104} cy={y - 1.3} r={0.6} fill="#333" /><circle cx={104} cy={y + 1.3} r={0.6} fill="#333" />
          </g>
        );
      })}
      <Knob x={174} y={159} face="#f4efe0" r={8} /><Knob x={147} y={164} face="#f4efe0" r={8} /><Knob x={120} y={170} face="#f4efe0" r={8} />
      <g transform="rotate(20 210 166)">
        <rect x={197} y={164.4} width={26} height={3.2} rx={1.6} fill="#14110c" /><Screw x={194} y={166} /><Screw x={226} y={166} />
        <rect x={211} y={161.5} width={6} height={9} rx={2.4} fill="#fffaf0" stroke="#77705d" strokeWidth={0.7} />
      </g>
      <Jack x={68} y={192} metal={`${id}m`} turn={-24} />
      {posts.map(([x, y], i) => <Tuner key={i} x={x} y={y} edge={r1(96.6 + i * 1.6)} dir={-1} metal={`${id}m`} big={0.9} />)}
      <path d={head} fill={u("head")} stroke="#7d5a2c" strokeWidth={1} />
      <Board s={s} frets={22} wood={["#4b2a1c", "#2c170e"]} edge="#caa062" id={`${id}b`} />
      <Strings s={s} anchor={97} posts={posts} gauge={[1.7, 0.7]} wound={3} warm="#c9ced3" />
      {posts.map(([x, y], i) => <Post key={i} x={x} y={y} r={2.6} />)}
    </>
  );
}

const B_BODY = "M12 128 C8 88 26 42 66 34 C100 28 122 51 152 49 C188 46 214 26 250 28 C276 30 288 41 281 52 C272 63 250 62 242 80 C236 92 238 96 238 104 L238 138 C238 150 236 156 240 164 C246 174 262 176 264 187 C265 200 244 206 222 204 C190 201 172 190 140 196 C108 204 90 214 60 210 C26 204 15 168 12 128 Z";
const B_GUARD = "M238 100 C233 80 244 66 262 50 C268 39 244 38 224 49 C204 61 190 70 168 74 C146 78 128 80 127 94 L127 146 C120 153 102 158 94 168 C88 180 98 187 109 183 C132 174 168 180 190 186 C212 192 236 198 248 191 C254 183 240 177 236 168 C232 158 238 148 238 140 Z";

export function Bass({ strings }: { strings: 4 | 5 }) {
  const id = "bs" + useId().replace(/\W/g, "");
  const u = (n: string) => `url(#${id}${n})`;
  const s: Scale = strings === 5 ? { bridge: 67, nut: 495, strings, wNut: 25, wBridge: 38 } : { bridge: 67, nut: 495, strings, wNut: 21, wBridge: 32 };
  const head = "M495 103 C502 102 503 92 511 91 L580 101 C594 104 599 114 595 124 C590 138 574 146 560 141 C546 136 540 137 528 137 L495 137 Z";
  const step = strings === 5 ? 12.7 : 19; // either way a tuner sits at x = 553, where the lesson marker points
  const posts = Array.from({ length: strings }, (_, i): [number, number] => [r1(515 + i * step), r1(105 + (i * 16) / (strings - 1))]);
  const low = Math.ceil(strings / 2); // strings over the split pickup's neck-side half
  const half = (from: number, to: number, x: number) => {
    const y0 = stringY(s, from, x) - 5.5, y1 = stringY(s, to, x) + 5.5;
    return (
      <g key={from}>
        <rect x={x - 9} y={y0} width={18} height={y1 - y0} rx={3} fill="#17181a" stroke="#000" strokeWidth={0.8} />
        <rect x={x - 7.5} y={y0 + 1.2} width={15} height={2} rx={1} fill="#fff" opacity={0.16} />
        {Array.from({ length: to - from + 1 }, (_, k) => [-2.6, 2.6].map((o) => <circle key={`${k}${o}`} cx={x} cy={stringY(s, from + k, x) + o} r={1.5} fill={u("m")} />))}
      </g>
    );
  };
  return (
    <>
      <defs>
        <radialGradient id={`${id}body`} gradientUnits="userSpaceOnUse" cx={110} cy={80} r={190}><stop offset="0" stopColor="#6db4ff" /><stop offset="0.45" stopColor="#2b6fd0" /><stop offset="1" stopColor="#123a7c" /></radialGradient>
        <linearGradient id={`${id}guard`} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#dfe5ea" /><stop offset="1" stopColor="#f6f8fa" /></linearGradient>
        <linearGradient id={`${id}head`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f3d6a0" /><stop offset="1" stopColor="#c9985a" /></linearGradient>
        <linearGradient id={`${id}shine`} x1="0.2" x2="0.6" y1="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity={0.24} /><stop offset="0.4" stopColor="#fff" stopOpacity={0} /></linearGradient>
        <Metal id={`${id}m`} />
        <clipPath id={`${id}c`}><path d={B_BODY} /></clipPath>
      </defs>
      <path d={B_BODY} fill="#050d1c" stroke="#050d1c" strokeWidth={5} strokeLinejoin="round" transform="translate(1 3)" />
      <path d={B_BODY} fill={u("body")} />
      <Edge d={B_BODY} clip={`${id}c`} color="#061c44" depth={22} opacity={0.12} />
      <path d={B_BODY} fill={u("shine")} />
      <path d={B_BODY} fill="none" stroke="#fff" strokeOpacity={0.28} strokeWidth={1} />
      <path d={B_GUARD} fill="#000" opacity={0.35} transform="translate(1 2.5)" />
      <path d={B_GUARD} fill={u("guard")} stroke="#1c2127" strokeWidth={1.6} />
      <path d={B_GUARD} fill="none" stroke="#fff" strokeWidth={0.7} />
      {[[249, 50], [206, 66], [136, 84], [101, 176], [190, 180], [242, 189]].map(([x, y]) => <Screw key={x} x={x} y={y} />)}
      {half(0, low - 1, 172)}
      {half(low, strings - 1, 155)}
      <rect x={98} y={MID - s.wBridge / 2 - 8} width={13} height={s.wBridge + 16} rx={3} fill="#17181a" stroke="#000" strokeWidth={0.8} />
      {posts.map((_, i) => [-2.6, 2.6].map((o) => <circle key={`${i}${o}`} cx={104.5} cy={stringY(s, i, 104) + o} r={1.5} fill={u("m")} />))}
      {/* bridge plate, one barrel saddle per string */}
      <rect x={42} y={MID - s.wBridge / 2 - 8} width={34} height={s.wBridge + 16} rx={2.5} fill={u("m")} stroke="#5d6165" strokeWidth={0.8} />
      <rect x={42} y={MID - s.wBridge / 2 - 8} width={5} height={s.wBridge + 16} rx={2} fill="#9ea3a8" stroke="#5d6165" strokeWidth={0.6} />
      {posts.map((_, i) => {
        const y = stringY(s, i, s.bridge);
        return <g key={i}><line x1={47} x2={62} y1={y} y2={y} stroke="#6d7074" strokeWidth={1.4} /><rect x={62} y={y - 3.4} width={9} height={6.8} rx={1.6} fill="#eef0f2" stroke="#5d6165" strokeWidth={0.7} /></g>;
      })}
      <Knob x={172} y={164} face={u("m")} /><Knob x={145} y={164} face={u("m")} /><Knob x={118} y={169} face={u("m")} />
      <Jack x={62} y={186} metal={`${id}m`} turn={-24} />
      {posts.map(([x, y], i) => <Tuner key={i} x={x} y={y} edge={r1(92 + ((x - 515) / 65) * 9)} dir={-1} metal={`${id}m`} big={strings === 5 ? 1.05 : 1.35} />)}
      <path d={head} fill={u("head")} stroke="#7d5a2c" strokeWidth={1} />
      <Board s={s} frets={20} wood={["#4b2a1c", "#2c170e"]} edge="#caa062" id={`${id}b`} />
      <Strings s={s} anchor={46} posts={posts} gauge={strings === 5 ? [3.6, 1.6] : [3.1, 1.6]} wound={strings} warm="#cfd4d9" />
      {posts.map(([x, y], i) => <Post key={i} x={x} y={y} r={3.6} />)}
    </>
  );
}
