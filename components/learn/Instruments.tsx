"use client";
// The same chord on piano, guitar or bass. The choice is kept in this browser and shared by every lesson.
import { playNotes } from "@/lib/sound";
import { useLocal } from "@/lib/storage";
import { BASS_FRETS, BASS_OPEN, bassMap, bassRoot, chordDegrees, chordNotes, rising } from "@/lib/theory";
import { guitarVoicings, voicingMidis } from "@/lib/voicing";
import { GuitarDiagram } from "../Diagrams";
import { Chips, Keyboard } from "./Widgets";

const NAMES = { piano: "Piano", guitar: "Gitar", bass: "Bass" } as const;
export type Instrument = keyof typeof NAMES;
const IDS = Object.keys(NAMES) as Instrument[];

export function useInstrument() {
  const [saved, set] = useLocal<Instrument>("echord:learn-instrument", "piano");
  return [IDS.includes(saved) ? saved : "piano", set] as const;
}

const UP = 12; // bass sounds an octave above real pitch so phone speakers can play it

/** The chord's notes as this instrument plays them one by one, lowest first. */
export function chordMidis(chord: string, inst: Instrument) {
  const v = inst === "guitar" ? guitarVoicings(chord)[0] : undefined;
  if (v) return voicingMidis(v);
  const notes = rising(chordNotes(chord));
  if (inst !== "bass") return notes;
  const root = bassRoot(chord).midi + UP;
  return notes.map((m) => m - notes[0] + root);
}

/** Sound the chord: guitar strums its shape, bass plays the root, piano adds the root an octave below. */
export function playChord(chord: string, inst: Instrument) {
  const m = chordMidis(chord, inst);
  if (inst === "guitar") playNotes(m, 0.025);
  else playNotes(inst === "bass" ? m.slice(0, 1) : [m[0] - 12, ...m]);
}

export function InstrumentView({ chord, inst, onPick, active, labels }: { chord: string; inst: Instrument; onPick: (i: Instrument) => void; active?: number; labels?: string[] }) {
  const midis = chordMidis(chord, "piano");
  const names = labels ?? chordNotes(chord);
  const shape = inst === "guitar" ? guitarVoicings(chord)[0] : undefined;
  return (
    <div className="space-y-3">
      <Chips items={IDS.map((i) => NAMES[i])} value={NAMES[inst]} onPick={(l) => onPick(IDS.find((i) => NAMES[i] === l)!)} label="Instrumen" />
      {inst === "piano" && <Keyboard on={midis} active={active} labels={Object.fromEntries(midis.map((m, i) => [m, names[i]]))} />}
      {inst === "guitar" && (
        <div className="flex justify-center">
          {shape ? <GuitarDiagram v={shape} size={1.5} notes /> : <p className="text-sm text-muted">Belum ada bentuk gitar untuk {chord}.</p>}
        </div>
      )}
      {inst === "bass" && <BassNeck chord={chord} active={active} />}
    </div>
  );
}

/** Four-string neck, frets 0-7, G string on top (as in tab). Roots are solid, the other chord tones faint. */
function BassNeck({ chord, active }: { chord: string; active?: number }) {
  const main = bassRoot(chord);
  const degrees = chordDegrees(chord);
  const x0 = 46, fw = 44, sh = 30, y0 = 18;
  const W = x0 + BASS_FRETS * fw + 8, H = y0 + 3 * sh + 36;
  const y = (s: number) => y0 + (3 - s) * sh;
  const x = (f: number) => (f === 0 ? x0 - 15 : x0 + (f - 0.5) * fw);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block w-full max-w-xl" role="group" aria-label={`Nada chord ${chord} di bass, ketuk untuk mendengar`}>
        <rect x={x0} y={y0 - 8} width={BASS_FRETS * fw} height={3 * sh + 16} rx={3} fill="#3b2516" />
        {Array.from({ length: BASS_FRETS + 1 }, (_, f) => (
          <line key={f} x1={x0 + f * fw} x2={x0 + f * fw} y1={y0 - 8} y2={y0 + 3 * sh + 8} stroke={f ? "#a8a8a8" : "#f1ead8"} strokeWidth={f ? 1.5 : 5} />
        ))}
        {[3, 5, 7].map((f) => <circle key={f} cx={x(f)} cy={y0 + 1.5 * sh} r={4} fill="#fff" fillOpacity={0.3} />)}
        {BASS_OPEN.map((_, s) => (
          <g key={s}>
            <line x1={x0} x2={x0 + BASS_FRETS * fw} y1={y(s)} y2={y(s)} stroke="#cfcfcf" strokeWidth={2.6 - s * 0.5} />
            <text x={8} y={y(s) + 4} fontSize={12} fontWeight={700} textAnchor="middle" fill="var(--muted)">{"EADG"[s]}</text>
          </g>
        ))}
        {Array.from({ length: BASS_FRETS }, (_, i) => (
          <text key={i} x={x(i + 1)} y={H - 6} fontSize={11} textAnchor="middle" fill="var(--muted)">{i + 1}</text>
        ))}
        {bassMap(chord).map((p) => {
          const root = p.tone === 0;
          const now = p.midi + UP === active;
          const play = () => playNotes([p.midi + UP]);
          return (
            <g
              key={`${p.string}-${p.fret}`}
              role="button"
              tabIndex={0}
              aria-label={`${p.note}, senar ${"EADG"[p.string]}, ${p.fret ? `fret ${p.fret}` : "senar lepas"}`}
              onClick={play}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), play())}
              className="cursor-pointer outline-none [&:focus-visible>circle]:stroke-[var(--ink)]"
            >
              <circle cx={x(p.fret)} cy={y(p.string)} r={12} fill={now ? "var(--ink)" : root ? "var(--brand)" : "#4a4a4a"} stroke={p.midi === main.midi && p.string === main.string ? "#fff" : "transparent"} strokeWidth={2.5} />
              <text x={x(p.fret)} y={y(p.string) + 4} fontSize={11} fontWeight={800} textAnchor="middle" fill={now || root ? "#000" : "#ddd"} className="pointer-events-none">{degrees[p.tone]}</text>
            </g>
          );
        })}
      </svg>
      <p className="mt-2 text-sm text-muted">
        Bassist memainkan akar chord dulu: <b className="text-ink">{main.note}</b>, senar {"EADG"[main.string]} {main.fret ? `fret ${main.fret}` : "lepas"} (lingkaran putih). Nada abu-abu untuk variasi.
      </p>
    </div>
  );
}
