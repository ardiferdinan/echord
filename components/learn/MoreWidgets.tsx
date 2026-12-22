"use client";
// More Echord Learn pictures: beat grids / drum patterns, note lengths, intervals, chords in a key, progressions,
// voicing with a band, capo, transpose and a sample chord sheet.
import { useEffect, useRef, useState } from "react";
import type { Widget } from "@/lib/learn";
import { playDrum, playNotes } from "@/lib/sound";
import { transposeChord, transposeKey, toNumber } from "@/lib/chordpro";
import {
  CHROMATIC, INTERVALS, MAJOR_NUMERALS, MINOR_NUMERALS, NASHVILLE, capoKey, capoOptions, chordNotes, diatonic, invertInterval, rising, up, type IntervalInfo,
} from "@/lib/theory";
import { PianoDiagram } from "../Diagrams";
import { PauseIcon, PlayIcon } from "../icons";
import { InstrumentView, playChord, useInstrument } from "./Instruments";
import { Chips, Keyboard, PlayButton } from "./Widgets";

type W<T extends Widget["type"]> = Extract<Widget, { type: T }>;
const small = "h-11 rounded-full bg-white/10 px-5 text-sm font-bold hover:bg-white/20";
const chordMidis = (name: string, octave = 4) => rising(chordNotes(name), octave);
/** Chord plus its root an octave below, like a band would sound it. */
const strum = (name: string) => {
  const m = chordMidis(name);
  playNotes([m[0] - 12, ...m]);
};

// ---------- rhythm ----------
const METER = { "4/4": { beats: 4, accent: [0] }, "3/4": { beats: 3, accent: [0] }, "6/8": { beats: 6, accent: [0, 3] } } as const;
const COUNT = { 1: [""], 2: ["", "&"], 4: ["", "e", "&", "a"] } as const;

function RhythmWidget({ w }: { w: W<"rhythm"> }) {
  const meter = METER[w.meter];
  const sub = w.sub ?? 1;
  const cells = meter.beats * sub;
  const [rows, setRows] = useState(() => w.rows.map((r) => ({ ...r, hits: Array.from({ length: cells }, (_, i) => r.pattern[i] === "x") })));
  const [bpm, setBpm] = useState(w.bpm ?? 90);
  const [click, setClick] = useState(w.click ?? true);
  const [pos, setPos] = useState(-1);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const live = useRef({ rows, click });
  useEffect(() => {
    live.current = { rows, click };
  });
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setPos(-1);
  };
  useEffect(() => stop, []);
  const start = () => {
    stop();
    let i = 0;
    const tick = () => {
      const c = i % cells;
      const { rows, click } = live.current;
      if (click && c % sub === 0) playDrum(meter.accent.includes(c / sub as never) ? "accent" : "click");
      rows.forEach((r) => r.hits[c] && playDrum(r.voice));
      setPos(c);
      i++;
    };
    tick();
    timer.current = setInterval(tick, (60 / bpm / sub) * 1000);
  };
  const playing = pos >= 0;
  const toggle = (ri: number, c: number) => {
    if (!w.editable) return playDrum(rows[ri].voice);
    setRows(rows.map((r, j) => (j === ri ? { ...r, hits: r.hits.map((h, k) => (k === c ? !h : h)) } : r)));
    if (!rows[ri].hits[c]) playDrum(rows[ri].voice);
  };
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <div className="grid min-w-[18rem] gap-1.5" style={{ gridTemplateColumns: `4rem repeat(${cells}, minmax(0, 1fr))` }}>
          <span />
          {Array.from({ length: cells }, (_, c) => (
            <span key={c} className={`text-center text-[11px] font-bold ${c % sub === 0 ? "text-ink" : "text-muted"} ${pos === c ? "!text-brand" : ""}`}>
              {c % sub === 0 ? c / sub + 1 : COUNT[sub as 1 | 2 | 4][c % sub]}
            </span>
          ))}
          {rows.map((r, ri) => (
            <div key={r.label} className="contents">
              <span className="flex items-center text-xs font-bold text-muted">{r.label}</span>
              {r.hits.map((h, c) => (
                <button
                  key={c}
                  onClick={() => toggle(ri, c)}
                  aria-pressed={h}
                  aria-label={`${r.label} ketukan ${c + 1}`}
                  className={`aspect-square min-h-6 rounded-md transition ${c % sub === 0 && c ? "ml-0.5" : ""} ${
                    h ? (pos === c ? "scale-110 bg-ink" : "bg-brand") : pos === c ? "bg-white/30" : (c / sub) % 2 < 1 ? "bg-white/10" : "bg-white/[0.06]"
                  } ${w.editable ? "hover:ring-2 hover:ring-white/30" : ""}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={playing ? stop : start} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand pl-3 pr-5 text-sm font-bold text-on-brand">
          {playing ? <PauseIcon className="size-5" /> : <PlayIcon className="size-5" />} {playing ? "Stop" : "Putar"}
        </button>
        <Chips items={["60", "90", "120"]} value={String(bpm)} onPick={(v) => (setBpm(+v), playing && stop())} label="Tempo (BPM)" />
        <button onClick={() => setClick(!click)} aria-pressed={click} className={`h-9 rounded-full px-3 text-sm font-bold ${click ? "bg-ink text-app" : "bg-white/10"}`}>Metronom</button>
      </div>
      {w.editable && <p className="text-sm text-muted">Ketuk kotak untuk menambah atau menghapus pukulan, lalu putar.</p>}
    </div>
  );
}

// ---------- note lengths ----------
type Sym = "whole" | "half" | "quarter" | "eighth" | "sixteenth";
function NoteSym({ kind, dot, x = 0 }: { kind: Sym; dot?: boolean; x?: number }) {
  const hollow = kind === "whole" || kind === "half";
  const flags = kind === "eighth" ? 1 : kind === "sixteenth" ? 2 : 0;
  return (
    <g transform={`translate(${x} 0)`} fill="currentColor">
      <ellipse cx={12} cy={31} rx={6.5} ry={4.6} transform="rotate(-20 12 31)" fill={hollow ? "none" : "currentColor"} stroke="currentColor" strokeWidth={2} />
      {kind !== "whole" && <rect x={17} y={6} width={2} height={25} />}
      {Array.from({ length: flags }, (_, i) => <path key={i} d={`M19 ${6 + i * 7} c6 3 9 7 7 14 c-1-5-4-7-7-8z`} />)}
      {dot && <circle cx={25} cy={31} r={2.4} />}
    </g>
  );
}
const LENGTHS: Record<"basic" | "dotted", { name: string; beats: number; syms: { kind: Sym; dot?: boolean }[]; tie?: boolean }[]> = {
  basic: [
    { name: "Whole (not penuh)", beats: 4, syms: [{ kind: "whole" }] },
    { name: "Half (setengah)", beats: 2, syms: [{ kind: "half" }] },
    { name: "Quarter (seperempat)", beats: 1, syms: [{ kind: "quarter" }] },
    { name: "Eighth (seperdelapan)", beats: 0.5, syms: [{ kind: "eighth" }] },
    { name: "Sixteenth (seperenam belas)", beats: 0.25, syms: [{ kind: "sixteenth" }] },
  ],
  dotted: [
    { name: "Half bertitik", beats: 3, syms: [{ kind: "half", dot: true }] },
    { name: "Half + quarter (sambung)", beats: 3, syms: [{ kind: "half" }, { kind: "quarter" }], tie: true },
    { name: "Quarter bertitik", beats: 1.5, syms: [{ kind: "quarter", dot: true }] },
    { name: "Quarter + eighth (sambung)", beats: 1.5, syms: [{ kind: "quarter" }, { kind: "eighth" }], tie: true },
  ],
};

function DurationsWidget({ w }: { w: W<"durations"> }) {
  const [on, setOn] = useState<number | null>(null);
  const play = (i: number, beats: number) => {
    const beat = 0.5; // 120 BPM
    setOn(i);
    playNotes([67], 0, beats * beat);
    for (let b = 0; b < 4; b++) playDrum(b ? "click" : "accent", b * beat);
    setTimeout(() => setOn((x) => (x === i ? null : x)), 4 * beat * 1000);
  };
  return (
    <ul className="space-y-2">
      {LENGTHS[w.set].map((l, i) => (
        <li key={l.name}>
          <button onClick={() => play(i, l.beats)} className={`grid w-full grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-3 rounded-lg p-2 text-left transition sm:grid-cols-[3.5rem_12rem_minmax(0,1fr)] ${on === i ? "bg-white/15" : "bg-white/5 hover:bg-white/10"}`}>
            <svg viewBox={`0 0 ${l.syms.length * 30 + 6} 40`} className="h-10 text-ink" aria-hidden>
              {l.syms.map((s, j) => <NoteSym key={j} kind={s.kind} dot={s.dot} x={j * 30} />)}
              {l.tie && <path d="M12 38 q15 8 30 0" fill="none" stroke="currentColor" strokeWidth={1.8} />}
            </svg>
            <span>
              <span className="block text-sm font-bold">{l.name}</span>
              <span className="text-xs text-muted">{l.beats} ketukan</span>
            </span>
            <span className="col-span-2 grid grid-cols-4 gap-0.5 sm:col-span-1" aria-hidden>
              {[0, 1, 2, 3].map((b) => (
                <span key={b} className="relative h-6 overflow-hidden rounded bg-white/10">
                  <span className={`absolute inset-y-0 left-0 bg-brand ${on === i ? "transition-[width] duration-500" : ""}`} style={{ width: `${Math.max(0, Math.min(1, l.beats - b)) * 100}%` }} />
                  <span className="absolute left-1 top-0.5 text-[10px] font-bold text-white/70">{b + 1}</span>
                </span>
              ))}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

// ---------- intervals ----------
function IntervalWidget({ w }: { w: W<"interval"> }) {
  const list = INTERVALS.filter((i) => !w.only || (w.only as readonly string[]).includes(i.short));
  const [root, setRoot] = useState("C");
  const [iv, setIv] = useState<IntervalInfo>(list.find((i) => i.short === w.start) ?? list[0]);
  const [flip, setFlip] = useState(false);
  const shown = flip ? invertInterval(iv) : iv;
  const low = flip ? up(root, iv.semis) : root;
  const base = rising([low])[0];
  const pair = [base, base + shown.semis];
  return (
    <div className="space-y-4">
      <Chips items={["C", "D", "E", "F", "G", "A"]} value={root} onPick={setRoot} label="Nada bawah" />
      <Chips items={list.map((i) => i.short)} value={iv.short} onPick={(s) => (setIv(list.find((i) => i.short === s)!), setFlip(false))} label="Interval" />
      <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
        <span className="text-4xl font-black tracking-tight sm:text-5xl">{shown.short}</span>
        <span className="pb-1 text-sm text-muted">{shown.name} · {low} ke {up(low, shown.semis)} · <b className="text-ink">{shown.semis} half step</b> = {shown.semis} fret di senar yang sama</span>
      </div>
      <Keyboard on={pair} labels={{ [pair[0]]: low, [pair[1]]: up(low, shown.semis) }} />
      <div className="flex flex-wrap gap-2">
        <PlayButton onClick={() => playNotes(pair)} label="Bersamaan" />
        <button onClick={() => playNotes(pair, 0.45)} className={small}>Berurutan</button>
        {w.invert && <button onClick={() => setFlip(!flip)} aria-pressed={flip} className={`${small} ${flip ? "!bg-ink text-app" : ""}`}>⇅ Balik ({invertInterval(iv).short})</button>}
      </div>
    </div>
  );
}

// ---------- chords in a key ----------
const QUALITY = (c: string) => (c.endsWith("dim") ? "bg-white/30" : /m$/.test(c) ? "bg-[#4dabf7]" : "bg-brand");

function DiatonicWidget({ w }: { w: W<"diatonic"> }) {
  const [tonic, setTonic] = useState(w.tonic ?? (w.minor ? "A" : "C"));
  const [sel, setSel] = useState(0);
  const chords = diatonic(tonic, w.minor);
  const labels = w.minor ? MINOR_NUMERALS : w.labels === "number" ? NASHVILLE : MAJOR_NUMERALS;
  const [inst, setInst] = useInstrument();
  return (
    <div className="space-y-4">
      <Chips items={w.minor ? ["A", "E", "B", "D", "G", "C"] : ["C", "G", "D", "A", "E", "F", "Bb"]} value={tonic} onPick={setTonic} label="Kunci" />
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7" role="group" aria-label="Chord dalam kunci">
        {chords.map((c, i) => (
          <button key={i} onClick={() => (setSel(i), playChord(c, inst))} aria-pressed={sel === i} className={`relative overflow-hidden rounded-lg p-2.5 text-left transition ${sel === i ? "bg-ink text-app" : "bg-white/10 hover:bg-white/15"}`}>
            <span className={`absolute inset-x-0 top-0 h-1 ${QUALITY(c)}`} />
            <span className={`block text-xs font-bold ${sel === i ? "text-app/60" : "text-muted"}`}>{labels[i]}</span>
            <span className="block text-xl font-black">{c}</span>
          </button>
        ))}
      </div>
      <p className="flex flex-wrap gap-3 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-brand" /> mayor</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#4dabf7]" /> minor</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-white/30" /> diminished</span>
      </p>
      <InstrumentView chord={chords[sel]} inst={inst} onPick={setInst} />
    </div>
  );
}

function ProgressionWidget({ w }: { w: W<"progression"> }) {
  const [tonic, setTonic] = useState(w.tonic ?? "G");
  const [k, setK] = useState(0);
  const [now, setNow] = useState(-1);
  const [inst, setInst] = useInstrument();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const opt = w.options[k];
  const chords = opt.degrees.map((d) => diatonic(tonic)[d - 1]);
  const play = () => {
    timers.current.forEach(clearTimeout);
    timers.current = chords.map((c, i) => setTimeout(() => (setNow(i), playChord(c, inst)), i * 1000));
    timers.current.push(setTimeout(() => setNow(-1), chords.length * 1000 + 400));
  };
  const cur = chords[Math.max(0, now)];
  return (
    <div className="space-y-4">
      <Chips items={["C", "D", "E", "F", "G", "A", "Bb"]} value={tonic} onPick={setTonic} label="Kunci" />
      {w.options.length > 1 && <Chips items={w.options.map((o) => o.label)} value={opt.label} onPick={(l) => (setK(w.options.findIndex((o) => o.label === l)), setNow(-1))} label="Progresi" />}
      <ol className={`grid gap-2 ${chords.length > 5 ? "grid-cols-4" : ""}`} style={chords.length > 5 ? undefined : { gridTemplateColumns: `repeat(${chords.length}, minmax(0, 1fr))` }}>
        {chords.map((c, i) => (
          <li key={i}>
            <button onClick={() => (setNow(i), playChord(c, inst))} className={`w-full rounded-lg p-3 text-left transition ${now === i ? "scale-[1.04] bg-brand text-on-brand" : "bg-white/10 hover:bg-white/15"}`}>
              <span className={`block text-xs font-bold ${now === i ? "text-on-brand/70" : "text-muted"}`}>{NASHVILLE[opt.degrees[i] - 1]}</span>
              <span className="block text-2xl font-black">{c}</span>
            </button>
          </li>
        ))}
      </ol>
      {opt.note && <p className="text-sm text-muted">{opt.note}</p>}
      <InstrumentView chord={cur} inst={inst} onPick={setInst} />
      <PlayButton onClick={play} label="Putar progresi" />
    </div>
  );
}

function VoicingWidget({ w }: { w: W<"voicing"> }) {
  const [band, setBand] = useState(false);
  const notes = chordNotes(w.chord);
  const right = rising(notes, 4).map((m) => CHROMATIC[m % 12] + Math.floor(m / 12 - 1));
  const left = band ? [] : [notes[0] + "2", (CHROMATIC[(CHROMATIC.indexOf(notes[0]) + 7) % 12]) + (CHROMATIC.indexOf(notes[0]) + 7 >= 12 ? "3" : "2")];
  const midi = (n: string) => (CHROMATIC.indexOf(n.slice(0, -1)) + 12 * (+n.slice(-1) + 1));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Situasi">
        {[false, true].map((b) => (
          <button key={String(b)} onClick={() => setBand(b)} aria-pressed={band === b} className={`h-9 rounded-full px-4 text-sm font-bold ${band === b ? "bg-ink text-app" : "bg-white/10 hover:bg-white/20"}`}>
            {b ? "Bersama bassist" : "Main sendiri"}
          </button>
        ))}
      </div>
      <div className="rounded-md bg-black/30 p-4"><PianoDiagram left={left} right={right} /></div>
      <p className="text-sm text-muted">
        {band ? `Tangan kiri diam atau main tinggi. Nada rendah ${notes[0]} sudah dimainkan bass, jadi tidak bertabrakan.` : `Tangan kiri main ${left.join(" + ")} (akar dan kuint) untuk mengisi bagian bawah. Tangan kanan: ${right.join(" ")}.`}
      </p>
      <PlayButton onClick={() => playNotes([...left, ...right].map(midi))} label={`Bunyikan ${w.chord}`} />
    </div>
  );
}

// ---------- band skills ----------
function CapoWidget() {
  const [shape, setShape] = useState("G");
  const [capo, setCapo] = useState(2);
  const [target, setTarget] = useState("Bb");
  const key = capoKey(shape, capo);
  const frets = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted">Bentuk chord</span>
        <Chips items={["C", "G", "D", "A", "E"]} value={shape} onPick={setShape} label="Bentuk chord" />
      </div>
      <svg viewBox="0 0 400 70" className="w-full max-w-xl" aria-label={`Capo di fret ${capo}`}>
        <rect x={10} y={15} width={380} height={40} fill="#3b2516" />
        <rect x={6} y={13} width={6} height={44} fill="#efe7d2" />
        {frets.slice(1).map((f) => <line key={f} x1={10 + f * 44} x2={10 + f * 44} y1={15} y2={55} stroke="#c9c9c9" strokeWidth={2} />)}
        {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={8} x2={390} y1={18 + i * 6.8} y2={18 + i * 6.8} stroke="#ddd" strokeWidth={0.6 + (5 - i) * 0.25} />)}
        {[3, 5, 7].map((f) => <circle key={f} cx={10 + f * 44 - 22} cy={35} r={3.5} fill="#e9e2cf" />)}
        {capo > 0 && <rect x={10 + capo * 44 - 14} y={8} width={11} height={54} rx={4} fill="var(--brand)" className="transition-[x] duration-300" />}
        {frets.slice(1).map((f) => <text key={f} x={10 + f * 44 - 22} y={68} textAnchor="middle" fontSize={9} fill="var(--muted)">{f}</text>)}
      </svg>
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={() => setCapo(Math.max(0, capo - 1))} className="btn-icon bg-white/10" aria-label="Capo turun">−</button>
        <span className="min-w-20 text-center font-bold">Capo {capo || "–"}</span>
        <button onClick={() => setCapo(Math.min(7, capo + 1))} className="btn-icon bg-white/10" aria-label="Capo naik">+</button>
        <span className="text-muted">→ terdengar di kunci</span>
        <span className="rounded-full bg-brand px-4 py-1.5 text-xl font-black text-on-brand">{key}</span>
        <button onClick={() => strum(key)} className={small}>Dengarkan</button>
      </div>
      <div className="rounded-lg bg-white/5 p-4">
        <p className="mb-2 text-sm font-bold">Lagu di kunci…</p>
        <Chips items={["F", "Bb", "Eb", "Ab", "B", "F#"]} value={target} onPick={setTarget} label="Kunci lagu" />
        <p className="mt-3 flex flex-wrap gap-2 text-sm">
          {capoOptions(target).map((o) => (
            <button key={o.shape} onClick={() => (setShape(o.shape), setCapo(o.capo))} className="rounded-full bg-white/10 px-3 py-1.5 font-bold hover:bg-white/20">
              Bentuk {o.shape} + capo {o.capo}
            </button>
          ))}
        </p>
      </div>
    </div>
  );
}

function TransposeWidget({ w }: { w: W<"transpose"> }) {
  const [n, setN] = useState(0);
  const key = transposeKey(w.from, n);
  const out = w.chords.map((c) => transposeChord(c, n, key));
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => setN(Math.max(-6, n - 1))} className="btn-icon bg-white/10" aria-label="Turun setengah nada">−</button>
        <span className="min-w-28 text-center"><span className="block text-2xl font-black">{key}</span><span className="text-xs text-muted">{n > 0 ? `+${n}` : n} half step</span></span>
        <button onClick={() => setN(Math.min(6, n + 1))} className="btn-icon bg-white/10" aria-label="Naik setengah nada">+</button>
      </div>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${w.chords.length}, minmax(0, 1fr))` }}>
        {w.chords.map((c, i) => (
          <div key={i} className="rounded-lg bg-white/5 p-2 text-center">
            <span className="block text-xs text-muted line-through decoration-white/20">{n ? c : "\u00a0"}</span>
            <span className="block text-2xl font-black">{out[i]}</span>
          </div>
        ))}
      </div>
      <PlayButton onClick={() => out.forEach((c, i) => setTimeout(() => strum(c), i * 900))} label={`Putar di ${key}`} />
    </div>
  );
}

type SheetLine = { chords: [string, number][]; text: string };
const SHEET: { label: string; lines: SheetLine[] }[] = [
  {
    label: "VERSE",
    lines: [
      { chords: [["G", 0], ["D/F#", 13], ["Em", 25]], text: "Ku datang dengan hati bersyukur" },
      { chords: [["C", 0], ["G/B", 10], ["Am", 19], ["D", 26]], text: "Atas kasih yang tak berkesudahan" },
    ],
  },
  { label: "CHORUS", lines: [{ chords: [["C", 0], ["G", 9], ["D", 20], ["Em", 28]], text: "Haleluya, haleluya, bagi-Mu" }] },
];

function SheetWidget() {
  const [num, setNum] = useState(false);
  const [n, setN] = useState(0);
  const key = transposeKey("G", n);
  const show = (c: string) => (num ? toNumber(transposeChord(c, n, key), key) : transposeChord(c, n, key));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex h-10 rounded-full bg-white/10 p-1 text-sm font-bold">
          {[false, true].map((b) => (
            <button key={String(b)} onClick={() => setNum(b)} aria-pressed={num === b} className={`rounded-full px-4 ${num === b ? "bg-ink text-app" : "text-muted"}`}>{b ? "123" : "Abc"}</button>
          ))}
        </span>
        <span className="inline-flex h-10 items-center rounded-full bg-white/10 text-sm font-bold">
          <button onClick={() => setN(n - 1)} className="px-4" aria-label="Turunkan kunci">−</button>
          <span className="min-w-8 text-center">{key}</span>
          <button onClick={() => setN(n + 1)} className="px-4" aria-label="Naikkan kunci">+</button>
        </span>
      </div>
      <div className="space-y-5 rounded-lg bg-black/30 p-4 font-mono text-[13px] sm:text-[15px]">
        {SHEET.map((s) => (
          <div key={s.label}>
            <span className={`mb-2 inline-block rounded px-1.5 py-0.5 font-sans text-xs font-black ${s.label === "CHORUS" ? "bg-[#f59f00] text-black" : "bg-[#4dabf7] text-black"}`}>{s.label}</span>
            {s.lines.map(({ chords, text }, i) => (
              <div key={i} className="mb-2">
                <div className="relative h-5 font-bold text-brand">
                  {chords.map(([c, at]) => <span key={at} className="absolute" style={{ left: `${at}ch` }}>{show(c)}</span>)}
                </div>
                <div className="whitespace-pre">{text}</div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function MoreWidgetView({ w }: { w: Widget }) {
  switch (w.type) {
    case "rhythm": return <RhythmWidget w={w} />;
    case "durations": return <DurationsWidget w={w} />;
    case "interval": return <IntervalWidget w={w} />;
    case "diatonic": return <DiatonicWidget w={w} />;
    case "progression": return <ProgressionWidget w={w} />;
    case "voicing": return <VoicingWidget w={w} />;
    case "capo": return <CapoWidget />;
    case "transpose": return <TransposeWidget w={w} />;
    case "sheet": return <SheetWidget />;
    default: return null;
  }
}

