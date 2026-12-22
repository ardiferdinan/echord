"use client";
// Instrument anatomy: a drawing per instrument with numbered hotspots. Tap a hotspot (or a chip) to see the part,
// tap a drum to hear it. Part names, text and hotspot positions live in lib/anatomy.ts.
import { useState, type ReactNode } from "react";
import { INSTRUMENTS, bassStrings, type InstrumentId, type Part } from "@/lib/anatomy";
import { playDrum, playNotes } from "@/lib/sound";
import { Acoustic, Bass, Electric } from "./Guitars";

const BASS_MIDI: Record<string, number> = { B: 23, E: 28, A: 33, D: 38, G: 43 };
const r1 = (n: number) => Math.round(n * 10) / 10;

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
    case "acoustic": return <g transform="translate(0 30)"><Acoustic /></g>;
    case "electric": return <g transform="translate(0 30)"><Electric /></g>;
    case "bass": return <g transform="translate(0 30)"><Bass strings={bass} /></g>;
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
          {inst.parts.map((p) => p.to && (
            <g key={p.id} className="pointer-events-none" stroke={p.id === part.id ? "var(--brand)" : "#fff"}>
              <line x1={p.x} y1={p.y} x2={p.to[0]} y2={p.to[1]} stroke="#000" strokeOpacity={0.45} strokeWidth={4} />
              <line x1={p.x} y1={p.y} x2={p.to[0]} y2={p.to[1]} strokeWidth={p.id === part.id ? 2.2 : 1.2} strokeOpacity={p.id === part.id ? 1 : 0.75} />
              <circle cx={p.to[0]} cy={p.to[1]} r={p.id === part.id ? 5 : 3.2} fill={p.id === part.id ? "var(--brand)" : "#fff"} stroke="#000" strokeWidth={1.2} />
            </g>
          ))}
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
                <circle cx={p.x} cy={p.y} r={on ? 15 : 12.5} fill={on ? "var(--brand)" : p.to ? "#1c1c1c" : "rgba(0,0,0,.75)"} stroke={on ? "#000" : "#fff"} strokeWidth={2} className="transition-all" />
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
