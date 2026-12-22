"use client";
// Interactive pictures for Echord Learn lessons: a playable keyboard, scales, the circle of fifths, a chord builder
// and inversions. Sounds come from lib/sound (Web Audio), so nothing is downloaded.
import { useEffect, useRef, useState } from "react";
import type { Widget } from "@/lib/learn";
import { playNotes } from "@/lib/sound";
import { CHROMATIC, CIRCLE, accidentals, chordDegrees, chordNotes, relativeMinor, rising, scaleNotes, semis, stepPattern } from "@/lib/theory";
import { PlayIcon } from "../icons";
import { AnatomyWidget } from "./Anatomy";
import { InstrumentView, chordMidis, playChord, useInstrument } from "./Instruments";
import { MoreWidgetView } from "./MoreWidgets";

const WHITE = [0, 2, 4, 5, 7, 9, 11];
const isBlack = (m: number) => !WHITE.includes(((m % 12) + 12) % 12);

/** Playable keyboard. `on` keys are lit and carry their label; `active` pulses (the note playing now). */
export function Keyboard({ on, labels = {}, active, from, to }: { on: number[]; labels?: Record<number, string>; active?: number; from?: number; to?: number }) {
  // just the lit notes plus a little room, starting and ending on white keys, so keys stay big on phones
  const white = (m: number, d: number) => (isBlack(m) ? m + d : m);
  const lo = from ?? white(Math.min(...on) - 2, -1);
  const hi = to ?? white(Math.max(lo + 11, Math.max(...on) + 2), 1);
  const keys = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const whites = keys.filter((m) => !isBlack(m));
  const kw = 32, H = 128;
  const xOf = (m: number) => whites.filter((w) => w < m).length * kw;
  const lit = new Set(on);
  const key = (m: number) => {
    const black = isBlack(m);
    const x = black ? xOf(m) - 10 : xOf(m);
    const w = black ? 20 : kw - 2;
    const h = black ? H * 0.6 : H;
    const fill = m === active ? "var(--ink)" : lit.has(m) ? "var(--brand)" : black ? "#141414" : "#ececec";
    const label = labels[m];
    return (
      <g
        key={m}
        role="button"
        tabIndex={0}
        aria-label={`Mainkan ${CHROMATIC[m % 12]}`}
        onClick={() => playNotes([m])}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), playNotes([m]))}
        className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-[var(--ink)] [&:focus-visible>rect]:stroke-[3px]"
      >
        <rect x={x + 1} y={0} width={w} height={h} rx={black ? 3 : 5} fill={fill} stroke="#000" strokeOpacity={0.35} className="transition-[fill] duration-150" />
        {label && (
          <text x={x + 1 + w / 2} y={h - (black ? 10 : 14)} textAnchor="middle" fontSize={black ? 10 : 13} fontWeight={800} fill={lit.has(m) || m === active ? "#000" : black ? "#fff" : "#111"} className="pointer-events-none">
            {label}
          </text>
        )}
      </g>
    );
  };
  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <svg viewBox={`0 0 ${whites.length * kw} ${H}`} className="mx-auto block h-32 min-w-[18rem] sm:h-40" style={{ width: whites.length * kw * 1.15, maxWidth: "100%" }} role="group" aria-label="Keyboard piano, ketuk untuk mendengar">
        {keys.filter((m) => !isBlack(m)).map(key)}
        {keys.filter(isBlack).map(key)}
      </svg>
    </div>
  );
}

/** Plays notes in turn and reports which one sounds now, so the picture can follow along. */
export function usePlayback() {
  const [now, setNow] = useState<number | undefined>();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const play = (midis: number[], gap = 0.32) => {
    timers.current.forEach(clearTimeout);
    playNotes(midis, gap);
    timers.current = midis.map((m, i) => setTimeout(() => setNow(m), i * gap * 1000));
    timers.current.push(setTimeout(() => setNow(undefined), midis.length * gap * 1000 + 250));
  };
  return [now, play] as const;
}

export function PlayButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand pl-3 pr-5 text-sm font-bold text-on-brand transition hover:scale-[1.03] active:scale-95">
      <PlayIcon className="size-5" /> {label}
    </button>
  );
}

export function Chips({ items, value, onPick, label }: { items: string[]; value: string; onPick: (v: string) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {items.map((x) => (
        <button key={x} onClick={() => onPick(x)} aria-pressed={x === value} className={`h-9 min-w-9 rounded-full px-3 text-sm font-bold transition ${x === value ? "bg-ink text-app" : "bg-white/10 hover:bg-white/20"}`}>
          {x}
        </button>
      ))}
    </div>
  );
}

function NotesWidget({ notes, labels }: { notes: string[]; labels?: string[] }) {
  const midis = rising(notes);
  const [now, play] = usePlayback();
  return (
    <div className="space-y-4">
      <Keyboard on={midis} active={now} labels={Object.fromEntries(midis.map((m, i) => [m, labels?.[i] ?? notes[i]]))} />
      <PlayButton onClick={() => play(midis)} label="Dengarkan" />
    </div>
  );
}

function ScaleWidget({ w }: { w: Extract<Widget, { type: "scale" }> }) {
  const [tonic, setTonic] = useState(w.tonic);
  const notes = scaleNotes(tonic, w.scale);
  const midis = rising([...notes, notes[0]]);
  const steps = stepPattern(notes);
  const [now, play] = usePlayback();
  return (
    <div className="space-y-4">
      {w.tonics && <Chips items={w.tonics} value={tonic} onPick={setTonic} label="Nada dasar" />}
      <Keyboard on={midis} active={now} labels={Object.fromEntries(midis.map((m, i) => [m, w.degrees ? String((i % 7) + 1) : notes[i % 7]]))} />
      <ol className="flex flex-wrap items-center gap-1 text-sm font-bold" aria-label="Nada dan jaraknya">
        {notes.concat(notes[0]).map((nt, i) => (
          <li key={i} className="flex items-center gap-1">
            <span className={`grid h-9 min-w-9 place-items-center rounded-full px-2 transition ${now === midis[i] ? "bg-ink text-app scale-110" : "bg-white/10"}`}>
              {nt}
              {w.degrees && <span className="sr-only"> nomor {(i % 7) + 1}</span>}
            </span>
            {i < 7 && <span className={`rounded px-1 text-[11px] ${steps[i] === "H" ? "bg-[#f59f00]/25 text-[#ffc94d]" : "text-muted"}`}>{steps[i]}</span>}
          </li>
        ))}
      </ol>
      <PlayButton onClick={() => play(midis)} label={`Mainkan ${tonic} ${w.scale === "major" ? "mayor" : "minor"}`} />
    </div>
  );
}

function CircleWidget() {
  // turn counts steps clockwise without wrapping, so the wheel always spins the short way round
  const [turn, setTurn] = useState(0);
  const i = ((turn % 12) + 12) % 12;
  const key = CIRCLE[i];
  const a = accidentals(key);
  const go = (j: number) => {
    setTurn(turn + (((j - i + 18) % 12) - 6));
    playNotes(rising(chordNotes(CIRCLE[j]), 4));
  };
  const at = (j: number, rad: number) => {
    const ang = (j / 12) * Math.PI * 2 - Math.PI / 2;
    return { x: Math.round(150 + Math.cos(ang) * rad), y: Math.round(150 + Math.sin(ang) * rad) };
  };
  const spin = "transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none";
  const upright = { transform: `rotate(${turn * 30}deg)`, transformBox: "fill-box", transformOrigin: "center" } as const;
  return (
    <div className="grid items-center gap-5 sm:grid-cols-[minmax(0,20rem)_1fr]">
      <svg viewBox="0 0 300 300" className="mx-auto w-full max-w-[20rem]" role="group" aria-label="Lingkaran kuint">
        <circle cx={150} cy={150} r={120} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth={46} />
        <circle cx={150} cy={150} r={80} fill="none" stroke="rgba(255,255,255,.05)" strokeWidth={34} />
        <g className={spin} style={{ transform: `rotate(${-turn * 30}deg)`, transformOrigin: "150px 150px" }}>
          {CIRCLE.map((k, j) => {
            const p = at(j, 120), q = at(j, 80);
            const on = j === i;
            return (
              <g key={k}>
                <g
                  role="button"
                  tabIndex={0}
                  aria-pressed={on}
                  aria-label={`Kunci ${k}`}
                  onClick={() => go(j)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go(j))}
                  className="cursor-pointer outline-none [&:focus-visible>circle]:stroke-[var(--ink)]"
                >
                  <circle cx={p.x} cy={p.y} r={21} fill={on ? "var(--brand)" : "#2a2a2a"} stroke="transparent" strokeWidth={3} className="transition-[fill]" />
                  <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize={15} fontWeight={800} fill={on ? "#000" : "#fff"} className={`pointer-events-none ${spin}`} style={upright}>{k}</text>
                </g>
                <text x={q.x} y={q.y + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={on ? "var(--ink)" : "var(--muted)"} className={`pointer-events-none ${spin}`} style={upright}>{relativeMinor(k)}m</text>
              </g>
            );
          })}
        </g>
        <path d="M141 2 h18 l-9 13 z" fill="var(--brand)" />
        <text x={150} y={146} textAnchor="middle" fontSize={44} fontWeight={900} fill="var(--ink)">{key}</text>
        <text x={150} y={170} textAnchor="middle" fontSize={12} fill="var(--muted)">{a === 0 ? "tanpa # / b" : a > 0 ? `${a} kres` : `${-a} mol`}</text>
      </svg>
      <div className="space-y-3">
        <div className="flex gap-2">
          <button onClick={() => go((i + 11) % 12)} className="h-10 rounded-full bg-white/10 px-4 text-sm font-bold hover:bg-white/20" aria-label="Putar ke kiri, tambah mol">↺ +b</button>
          <button onClick={() => go((i + 1) % 12)} className="h-10 rounded-full bg-white/10 px-4 text-sm font-bold hover:bg-white/20" aria-label="Putar ke kanan, tambah kres">+# ↻</button>
        </div>
        <p className="text-sm text-muted">Nada di kunci <b className="text-ink">{key}</b>:</p>
        <p className="flex flex-wrap gap-1.5">
          {scaleNotes(key).map((x) => (
            <span key={x} className={`grid h-9 min-w-9 place-items-center rounded-full px-2 text-sm font-bold ${/[#b]/.test(x) ? "bg-brand text-on-brand" : "bg-white/10"}`}>{x}</span>
          ))}
        </p>
        <p className="text-sm text-muted">Minor relatif: <b className="text-ink">{relativeMinor(key)}m</b></p>
      </div>
    </div>
  );
}

const QUALITY_LABEL: Record<string, string> = { "": "Mayor", m: "Minor", dim: "dim", aug: "aug", maj7: "maj7", "7": "7", m7: "m7", sus2: "sus2", sus4: "sus4", add9: "add9" };

function BuilderWidget({ w }: { w: Extract<Widget, { type: "builder" }> }) {
  const [root, setRoot] = useState(w.root ?? "C");
  const [q, setQ] = useState(w.qualities[0]);
  const name = root + q;
  const notes = chordNotes(name);
  const [inst, setInst] = useInstrument();
  const deg = chordDegrees(name);
  const [now, play] = usePlayback();
  return (
    <div className="space-y-4">
      {w.roots && <Chips items={["C", "D", "E", "F", "G", "A", "B", "Bb", "Eb"]} value={root} onPick={setRoot} label="Nada dasar" />}
      {w.qualities.length > 1 && <Chips items={w.qualities.map((x) => QUALITY_LABEL[x] ?? x)} value={QUALITY_LABEL[q] ?? q} onPick={(l) => setQ(w.qualities.find((x) => (QUALITY_LABEL[x] ?? x) === l)!)} label="Jenis chord" />}
      <div className="flex items-end gap-4">
        <span className="text-5xl font-black tracking-tight text-ink sm:text-6xl">{name}</span>
        <span className="pb-2 text-sm text-muted">{notes.join(" · ")}</span>
      </div>
      <InstrumentView chord={name} inst={inst} onPick={setInst} active={now} labels={deg} />
      <p className="flex flex-wrap items-center gap-1 text-sm font-bold" aria-label="Jarak antar nada (half step)">
        {notes.map((x, i) => (
          <span key={x} className="flex items-center gap-1">
            <span className="grid h-9 min-w-9 place-items-center rounded-full bg-white/10 px-2">{x}</span>
            {i < notes.length - 1 && <span className="rounded bg-white/5 px-1.5 text-[11px] text-muted">+{semis(x, notes[i + 1])}</span>}
          </span>
        ))}
      </p>
      <div className="flex flex-wrap gap-2">
        <PlayButton onClick={() => (inst === "piano" ? playNotes(chordMidis(name, inst)) : playChord(name, inst))} label={inst === "bass" ? "Bunyikan akar" : "Bunyikan chord"} />
        <button onClick={() => play(chordMidis(name, inst), inst === "piano" ? 0.22 : 0.3)} className="h-11 rounded-full bg-white/10 px-5 text-sm font-bold hover:bg-white/20">Satu per satu</button>
      </div>
    </div>
  );
}

function InversionsWidget({ chord }: { chord: string }) {
  const notes = chordNotes(chord);
  const shapes = [0, 1, 2].map((k) => {
    const order = [...notes.slice(k), ...notes.slice(0, k)];
    return { label: k === 0 ? "Posisi dasar" : k === 1 ? "Inversi 1" : "Inversi 2", name: k === 0 ? chord : `${chord}/${order[0]}`, midis: rising(order, 3) };
  });
  const [k, setK] = useState(0);
  const s = shapes[k];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Pilih inversi">
        {shapes.map((x, j) => (
          <button key={x.name} onClick={() => (setK(j), playNotes(x.midis))} aria-pressed={j === k} className={`rounded-lg p-3 text-left transition ${j === k ? "bg-ink text-app" : "bg-white/10 hover:bg-white/15"}`}>
            <span className="block text-xl font-black sm:text-2xl">{x.name}</span>
            <span className={`text-xs ${j === k ? "text-app/70" : "text-muted"}`}>{x.label}</span>
          </button>
        ))}
      </div>
      <Keyboard on={s.midis} labels={Object.fromEntries(s.midis.map((m, i) => [m, i === 0 ? `${CHROMATIC[m % 12]} bass` : CHROMATIC[m % 12]]))} />
      <PlayButton onClick={() => playNotes(s.midis)} label={`Bunyikan ${s.name}`} />
    </div>
  );
}

export function WidgetView({ w }: { w: Widget }) {
  switch (w.type) {
    case "keyboard":
      return <NotesWidget notes={w.notes} labels={w.labels} />;
    case "scale":
      return <ScaleWidget w={w} />;
    case "circle":
      return <CircleWidget />;
    case "builder":
      return <BuilderWidget w={w} />;
    case "inversions":
      return <InversionsWidget chord={w.chord} />;
    case "anatomy":
      return <AnatomyWidget instrument={w.instrument} focus={w.focus} />;
    default:
      return <MoreWidgetView w={w} />;
  }
}
