"use client";
// Instrument anatomy: a drawing per instrument with numbered hotspots. Tap a hotspot (or a chip) to see the part,
// tap a drum to hear it. Part names, text and hotspot positions live in lib/anatomy.ts.
import { useState, type ReactNode } from "react";
import { INSTRUMENTS, bassStrings, type InstrumentId, type Part } from "@/lib/anatomy";
import { playDrum, playNotes } from "@/lib/sound";

const BASS_MIDI: Record<string, number> = { B: 23, E: 28, A: 33, D: 38, G: 43 };
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Fretboard, frets (real spacing), inlays, nut and strings from the bridge to the nut. */
function Neck({ bridge, start, nut, width, strings, wood = "#3b2516", thick = 1 }: { bridge: number; start: number; nut: number; width: number; strings: number; wood?: string; thick?: number }) {
  const L = nut - bridge;
  const fretX: number[] = [];
  for (let n = 1; ; n++) {
    const x = nut - L * (1 - 2 ** (-n / 12));
    if (x < start + 6) break;
    fretX.push(r1(x));
  }
  const at = (n: number) => r1((fretX[n - 2] ?? nut) / 2 + fretX[n - 1] / 2);
  const top = 120 - width / 2;
  const gap = (width - 6) / (strings - 1);
  return (
    <g>
      <rect x={start} y={top} width={nut - start} height={width} fill={wood} />
      {fretX.map((x) => <line key={x} x1={x} x2={x} y1={top} y2={top + width} stroke="#c9c9c9" strokeWidth={1.6} />)}
      {[3, 5, 7, 9, 15, 17].filter((n) => fretX[n - 1]).map((n) => <circle key={n} cx={at(n)} cy={120} r={3} fill="#e9e2cf" />)}
      {fretX[11] && [-7, 7].map((d) => <circle key={d} cx={at(12)} cy={120 + d} r={3} fill="#e9e2cf" />)}
      <rect x={nut} y={top - 1} width={5} height={width + 2} fill="#efe7d2" />
      {Array.from({ length: strings }, (_, i) => (
        <line key={i} x1={bridge} x2={nut + 3} y1={r1(top + 3 + i * gap)} y2={r1(top + 3 + i * gap)} stroke="#d8d8d8" strokeWidth={r1((0.7 + (strings - 1 - i) * 0.25) * thick)} />
      ))}
    </g>
  );
}

function Acoustic() {
  return (
    <>
      <defs>
        <radialGradient id="ac-wood" gradientUnits="userSpaceOnUse" cx={160} cy={100} r={200}><stop offset="0" stopColor="#e2a868" /><stop offset="1" stopColor="#8a5323" /></radialGradient>
      </defs>
      <g stroke="#f1e3c6" strokeWidth={3}>
        <ellipse cx={120} cy={120} rx={100} ry={98} fill="url(#ac-wood)" />
        <ellipse cx={245} cy={120} rx={75} ry={78} fill="url(#ac-wood)" />
      </g>
      <ellipse cx={120} cy={120} rx={97} ry={95} fill="url(#ac-wood)" />
      <path d="M252 148 q34 8 40 42 q-28 16 -50 -12 z" fill="#2a1a10" opacity={0.85} />
      <circle cx={245} cy={120} r={34} fill="none" stroke="#f1e3c6" strokeWidth={4} strokeDasharray="2 3" />
      <circle cx={245} cy={120} r={28} fill="#140c07" />
      <rect x={78} y={86} width={26} height={68} rx={6} fill="#2a1a10" />
      <line x1={98} x2={98} y1={98} y2={142} stroke="#f4efe2" strokeWidth={3} />
      <Neck bridge={98} start={316} nut={520} width={30} strings={6} />
      <path d="M525 104 L590 96 Q598 120 590 144 L525 136 Z" fill="#2a1a10" />
      {[542, 560, 578].map((x) => (
        <g key={x} fill="#d6d6d6"><rect x={x - 4} y={84} width={8} height={12} rx={3} /><rect x={x - 4} y={144} width={8} height={12} rx={3} /></g>
      ))}
    </>
  );
}

const BODY = "M70 30 C25 30 8 80 22 120 C8 160 25 210 70 210 C120 212 150 192 185 186 C215 182 240 200 262 188 C282 176 276 152 252 146 L282 136 L282 104 L252 94 C276 88 282 64 262 52 C240 40 215 58 185 54 C150 48 120 28 70 30 Z";

function Electric() {
  return (
    <>
      <defs>
        <radialGradient id="el-burst" cx="45%" cy="50%" r="65%"><stop offset="0.25" stopColor="#f0b33c" /><stop offset="0.7" stopColor="#b2391d" /><stop offset="1" stopColor="#2a0c06" /></radialGradient>
      </defs>
      <path d={BODY} fill="url(#el-burst)" stroke="#111" strokeWidth={2} />
      <path d="M100 70 C150 58 210 70 240 92 L250 150 C220 170 180 176 150 176 C120 176 100 160 98 140 Z" fill="#f2efe6" opacity={0.92} />
      <rect x={62} y={92} width={26} height={56} rx={4} fill="#c7c7c7" stroke="#888" />
      {[118, 165, 210].map((x) => (
        <g key={x}>
          <rect x={x - 7} y={94} width={14} height={52} rx={7} fill="#151515" />
          {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={x} cy={102 + i * 7.2} r={1.6} fill="#8a8a8a" />)}
        </g>
      ))}
      <path d="M78 150 C78 175 62 196 32 208" fill="none" stroke="#e6e6e6" strokeWidth={3.5} strokeLinecap="round" />
      {[110, 138].map((x) => <circle key={x} cx={x} cy={180} r={9} fill="#1b1b1b" stroke="#bbb" strokeWidth={1.5} />)}
      <rect x={176} y={160} width={20} height={6} rx={3} fill="#333" />
      <circle cx={190} cy={163} r={3.5} fill="#eee" />
      <circle cx={42} cy={166} r={6} fill="#bbb" stroke="#555" />
      <Neck bridge={80} start={282} nut={520} width={26} strings={6} wood="#2b1a10" />
      <path d="M525 107 L525 133 L548 140 C566 146 584 138 596 126 L596 112 C580 100 560 96 540 99 Z" fill="#e7c89a" stroke="#9c7a4b" />
      {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={530 + i * 10} y={86} width={6} height={10} rx={2} fill="#d6d6d6" />)}
    </>
  );
}

function Bass({ strings }: { strings: 4 | 5 }) {
  const names = bassStrings(strings);
  return (
    <>
      <defs>
        <linearGradient id="bs-body" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#3d7bd9" /><stop offset="1" stopColor="#173a73" /></linearGradient>
      </defs>
      <path d={BODY} fill="url(#bs-body)" stroke="#0c1a33" strokeWidth={2} />
      <rect x={55} y={92} width={26} height={56} rx={3} fill="#c7c7c7" stroke="#888" />
      <rect x={103} y={94} width={14} height={52} rx={4} fill="#151515" />
      <rect x={158} y={94} width={14} height={26} rx={4} fill="#151515" />
      <rect x={170} y={120} width={14} height={26} rx={4} fill="#151515" />
      {[110, 138, 166].map((x) => <circle key={x} cx={x} cy={182} r={8.5} fill="#1b1b1b" stroke="#bbb" strokeWidth={1.5} />)}
      <circle cx={42} cy={166} r={6} fill="#bbb" stroke="#555" />
      <Neck bridge={74} start={282} nut={540} width={30} strings={strings} wood="#2b1a10" thick={2.2} />
      <path d="M545 104 L545 136 L562 142 C580 146 592 138 598 126 L598 110 C588 98 570 96 556 99 Z" fill="#173a73" stroke="#0c1a33" />
      {names.map((_, i) => <rect key={i} x={552 + i * (40 / strings)} y={82} width={7} height={12} rx={2} fill="#d6d6d6" />)}
    </>
  );
}

function Drums({ onHit }: { onHit: (p: Part) => void }) {
  const parts = INSTRUMENTS.drums.parts;
  const hit = (id: string) => ({ onClick: () => onHit(parts.find((p) => p.id === id)!), className: "cursor-pointer" });
  const shell = (x: number, y: number, rx: number, ry: number, h: number, color: string) => (
    <>
      <rect x={x - rx} y={y} width={rx * 2} height={h} fill={color} />
      <ellipse cx={x} cy={y + h} rx={rx} ry={ry} fill={color} />
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#ece7dc" stroke="#999" strokeWidth={2} />
    </>
  );
  return (
    <>
      <g stroke="#888" strokeWidth={3}>
        <line x1={175} y1={80} x2={175} y2={290} />
        <line x1={470} y1={100} x2={470} y2={290} />
        <line x1={85} y1={156} x2={85} y2={286} />
        <line x1={150} y1={236} x2={135} y2={290} /><line x1={190} y1={236} x2={205} y2={290} />
        <line x1={415} y1={262} x2={410} y2={292} /><line x1={495} y1={262} x2={500} y2={292} />
      </g>
      <rect x={66} y={282} width={38} height={8} rx={3} fill="#666" />
      <g {...hit("kick")}>
        <circle cx={300} cy={222} r={72} fill="#7a1f2b" />
        <circle cx={300} cy={222} r={62} fill="#1b1b1b" stroke="#c9c9c9" strokeWidth={3} />
        <circle cx={300} cy={222} r={24} fill="none" stroke="#7a1f2b" strokeWidth={4} />
      </g>
      <g {...hit("tom")}>{shell(255, 128, 34, 10, 38, "#7a1f2b")}</g>
      <g {...hit("tom")}>{shell(345, 128, 34, 10, 38, "#7a1f2b")}</g>
      <g {...hit("snare")}>{shell(170, 205, 48, 12, 30, "#c9c9c9")}</g>
      <g {...hit("floor")}>{shell(455, 200, 52, 13, 60, "#7a1f2b")}</g>
      <g {...hit("hihat")} fill="#d8b24a" stroke="#8a6a1c">
        <ellipse cx={85} cy={154} rx={45} ry={6} />
        <ellipse cx={85} cy={146} rx={45} ry={6} />
      </g>
      <ellipse {...hit("crash")} cx={175} cy={70} rx={62} ry={9} fill="#d8b24a" stroke="#8a6a1c" transform="rotate(-10 175 70)" />
      <ellipse {...hit("ride")} cx={470} cy={92} rx={70} ry={10} fill="#d8b24a" stroke="#8a6a1c" transform="rotate(8 470 92)" />
    </>
  );
}

function Keys() {
  const x0 = 80, kw = 500 / 22;
  const whites = Array.from({ length: 22 }, (_, i) => i);
  const blackAfter = [0, 1, 3, 4, 5];
  return (
    <>
      <rect x={10} y={40} width={580} height={152} rx={14} fill="#222" stroke="#3a3a3a" />
      <rect x={250} y={55} width={100} height={28} rx={4} fill="#123d2a" stroke="#1ed760" strokeOpacity={0.5} />
      <text x={300} y={74} textAnchor="middle" fontSize={11} fontWeight={700} fill="#1ed760">WARM PAD</text>
      {[390, 410, 430, 450, 470].map((x) => <circle key={x} cx={x} cy={70} r={7} fill="#111" stroke="#666" />)}
      {[100, 125, 150, 175].map((x) => <rect key={x} x={x} y={60} width={16} height={8} rx={2} fill="#444" />)}
      {[30, 52].map((x) => (
        <g key={x}>
          <rect x={x} y={110} width={14} height={70} rx={4} fill="#111" />
          <rect x={x + 2} y={138} width={10} height={14} rx={2} fill="#555" />
        </g>
      ))}
      {whites.map((i) => (
        <rect key={i} x={r1(x0 + i * kw)} y={104} width={r1(kw - 1)} height={82} rx={2} fill={i === 7 ? "#d6f5e1" : "#f2f2f2"} />
      ))}
      {whites.slice(0, 21).filter((i) => blackAfter.includes(i % 7)).map((i) => (
        <rect key={i} x={r1(x0 + (i + 1) * kw - kw * 0.3)} y={104} width={r1(kw * 0.6)} height={50} rx={2} fill="#111" />
      ))}
      <path d={`M${x0 + 1} 100 v-5 h${r1(kw * 7 - 2)} v5`} fill="none" stroke="#1ed760" strokeWidth={2} />
      <path d="M470 192 C500 200 510 214 520 214" fill="none" stroke="#555" strokeWidth={2} />
      <rect x={520} y={204} width={52} height={22} rx={6} fill="#333" stroke="#555" />
    </>
  );
}

function Drawing({ id, bass, onHit }: { id: InstrumentId; bass: 4 | 5; onHit: (p: Part) => void }) {
  switch (id) {
    case "acoustic": return <Acoustic />;
    case "electric": return <Electric />;
    case "bass": return <Bass strings={bass} />;
    case "drums": return <Drums onHit={onHit} />;
    case "keys": return <Keys />;
  }
}

function sound(p: Part, id: InstrumentId, bass: 4 | 5) {
  if (p.drum) return playDrum(p.drum);
  // an octave above real bass pitch so phone speakers can play it
  if (id === "bass" && p.id === "strings") return playNotes(bassStrings(bass).map((n) => BASS_MIDI[n] + 12), 0.35);
  if (p.notes) playNotes(p.notes, p.notes.length > 1 ? 0.18 : 0);
}

export function AnatomyWidget({ instrument, focus }: { instrument: InstrumentId; focus?: string }) {
  const inst = INSTRUMENTS[instrument];
  const [sel, setSel] = useState(focus ?? inst.parts[0].id);
  const [bass, setBass] = useState<4 | 5>(4);
  const part = inst.parts.find((p) => p.id === sel) ?? inst.parts[0];
  const pick = (p: Part) => {
    setSel(p.id);
    sound(p, instrument, bass);
  };
  let extra: ReactNode = null;
  if (instrument === "bass")
    extra = (
      <div className="flex gap-2" role="group" aria-label="Jumlah senar">
        {([4, 5] as const).map((n) => (
          <button key={n} onClick={() => (setBass(n), setSel("strings"))} aria-pressed={bass === n} className={`h-9 rounded-full px-4 text-sm font-bold ${bass === n ? "bg-ink text-app" : "bg-white/10 hover:bg-white/20"}`}>
            {n} senar
          </button>
        ))}
      </div>
    );
  return (
    <div className="space-y-4">
      {extra}
      <div>
        <svg viewBox={`0 0 ${inst.w} ${inst.h}`} className="mx-auto block w-full max-w-3xl" role="group" aria-label={`Anatomi ${inst.name}`}>
          <Drawing id={instrument} bass={bass} onHit={pick} />
          {inst.parts.map((p, i) => {
            const on = p.id === part.id;
            return (
              <g
                key={p.id}
                role="button"
                tabIndex={0}
                aria-label={p.name}
                aria-pressed={on}
                onClick={() => pick(p)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), pick(p))}
                className="cursor-pointer outline-none [&:focus-visible>circle:nth-child(2)]:stroke-[var(--ink)]"
              >
                <circle cx={p.x} cy={p.y} r={22} fill="transparent" />
                <circle cx={p.x} cy={p.y} r={on ? 15 : 12.5} fill={on ? "var(--brand)" : "rgba(0,0,0,.75)"} stroke={on ? "#000" : "#fff"} strokeWidth={2} className="transition-all" />
                {on && <circle cx={p.x} cy={p.y} r={15} fill="none" stroke="var(--brand)" strokeWidth={2} className="animate-ping [transform-box:fill-box] [transform-origin:center] motion-reduce:animate-none" />}
                <text x={p.x} y={p.y + 4.5} textAnchor="middle" fontSize={13} fontWeight={800} fill={on ? "#000" : "#fff"} className="pointer-events-none">{i + 1}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="rounded-lg bg-white/5 p-4" aria-live="polite">
        <p className="text-lg font-bold"><span className="mr-2 text-brand">{inst.parts.indexOf(part) + 1}</span>{part.name}</p>
        <p className="mt-1 text-[15px] leading-relaxed text-muted">{part.desc}</p>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Bagian">
        {inst.parts.map((p, i) => (
          <button key={p.id} onClick={() => pick(p)} aria-pressed={p.id === part.id} className={`h-8 rounded-full px-3 text-xs font-bold transition ${p.id === part.id ? "bg-brand text-on-brand" : "bg-white/10 hover:bg-white/20"}`}>
            {i + 1}. {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}
