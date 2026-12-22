"use client";
// Instrument anatomy: a drawing per instrument with numbered hotspots. Tap a hotspot (or a chip) to see the part,
// tap a drum to hear it. Part names, text and hotspot positions live in lib/anatomy.ts.
import { useState, type ReactNode } from "react";
import { INSTRUMENTS, bassStrings, type InstrumentId, type Part } from "@/lib/anatomy";
import { playDrum, playNotes } from "@/lib/sound";
import { Drums, Keys } from "./DrumsKeys";
import { Acoustic, Bass, Electric } from "./Guitars";

const BASS_MIDI: Record<string, number> = { B: 23, E: 28, A: 33, D: 38, G: 43 };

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
