// Music theory for Echord Learn: scales, keys, chords and quiz helpers, on top of tonal (already a dependency).
import { Chord, Key, Note, Scale } from "tonal";

export type ScaleType = "major" | "minor";

/** Keys clockwise round the circle of fifths, with their relative minors. */
export const CIRCLE = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"];
export const relativeMinor = (major: string) => Key.majorKey(major).minorRelative;

export const scaleNotes = (tonic: string, type: ScaleType = "major") => Scale.get(`${tonic} ${type}`).notes;

/** Half steps from a up to b (0–11). */
export const semis = (a: string, b: string) => (((Note.chroma(b) ?? 0) - (Note.chroma(a) ?? 0)) % 12 + 12) % 12;

/** "W" / "H" between each note of a scale and the next (the last one back up to the tonic). */
export const stepPattern = (notes: string[]) => notes.map((n, i) => (semis(n, notes[(i + 1) % notes.length]) === 1 ? "H" : "W"));

/** Sharps (> 0) or flats (< 0) in a major key's signature. */
export const accidentals = (major: string) => Key.majorKey(major).alteration;

/** Notes as MIDI numbers that rise from octave `octave` (C4 = 60), for drawing on a keyboard. */
export function rising(notes: string[], octave = 4) {
  const out: number[] = [];
  for (const n of notes) {
    let m = Note.midi(`${n}${octave}`) ?? 60;
    while (out.length && m <= out[out.length - 1]) m += 12;
    out.push(m);
  }
  return out;
}

/** Chord tones of a chord symbol ("C", "Am", "Gmaj7", "Csus2"). */
export const chordNotes = (name: string) => Chord.get(name).notes.map(Note.simplify);

/** Degree labels of a chord's tones: 1, 3, ♭3, 5, ♭5, #5, 7, ♭7, 2, 4, 9. */
export const chordDegrees = (name: string) =>
  Chord.get(name).intervals.map((iv) => {
    const m = iv.match(/^(\d+)([PMmdA])$/);
    if (!m) return iv;
    return (m[2] === "m" || m[2] === "d" ? "♭" : m[2] === "A" ? "#" : "") + m[1];
  });

/** Same pitch, other name: C# ↔ Db (naturals stay). */
export const enharmonic = (n: string) => Note.enharmonic(n);

// ---------- quizzes ----------
export type Question = { prompt: string; options: string[]; answer: string; notes?: number[]; explain?: string };

export const shuffle = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
export const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

/** A multiple-choice question: the answer plus up to three distinct wrong options, in random order. */
export function choice(prompt: string, answer: string, wrong: string[], extra: Partial<Question> = {}): Question {
  const others = shuffle([...new Set(wrong.filter((w) => w !== answer))]).slice(0, 3);
  return { prompt, answer, options: shuffle([answer, ...others]), ...extra };
}

export const CHROMATIC = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

/** Sharp/flat spelling used across Echord (C#, Eb, F#, Ab, Bb). */
export const spell = (n: string) => CHROMATIC[Note.chroma(n) ?? 0];
export const up = (n: string, semitones: number) => CHROMATIC[((Note.chroma(n) ?? 0) + semitones + 120) % 12];

// ---------- intervals ----------
export const INTERVALS = [
  { id: "2m", short: "m2", name: "Minor 2nd", semis: 1 },
  { id: "2M", short: "M2", name: "Major 2nd", semis: 2 },
  { id: "3m", short: "m3", name: "Minor 3rd", semis: 3 },
  { id: "3M", short: "M3", name: "Major 3rd", semis: 4 },
  { id: "4P", short: "P4", name: "Perfect 4th", semis: 5 },
  { id: "4A", short: "TT", name: "Tritone", semis: 6 },
  { id: "5P", short: "P5", name: "Perfect 5th", semis: 7 },
  { id: "6m", short: "m6", name: "Minor 6th", semis: 8 },
  { id: "6M", short: "M6", name: "Major 6th", semis: 9 },
  { id: "7m", short: "m7", name: "Minor 7th", semis: 10 },
  { id: "7M", short: "M7", name: "Major 7th", semis: 11 },
  { id: "8P", short: "P8", name: "Oktaf", semis: 12 },
] as const;
export type IntervalInfo = (typeof INTERVALS)[number];
export const intervalBySemis = (n: number) => INTERVALS.find((i) => i.semis === n)!;
/** m3 <-> M6, P4 <-> P5, M2 <-> m7 … (the two always add up to 12 half steps). */
export const invertInterval = (i: IntervalInfo) => intervalBySemis(12 - i.semis);

// ---------- chords in a key ----------
export const MAJOR_NUMERALS = ["I", "ii", "iii", "IV", "V", "vi", "vii°"];
export const MINOR_NUMERALS = ["i", "ii°", "III", "iv", "v", "VI", "VII"];
/** Nashville numbers as Echord's 123 mode writes them. */
export const NASHVILLE = ["1", "2m", "3m", "4", "5", "6m", "7dim"];
const tidy = (c: string) => c.replace(/^([A-G][#b]?)/, (r) => spell(r));
/** The seven triads of a key (degree 1 first). */
export const diatonic = (tonic: string, minor = false) =>
  (minor ? Key.minorKey(tonic).natural.triads : Key.majorKey(tonic).triads).map(tidy);
/** Chords for scale degrees (1–7) in a major key: [1,5,6,4] in G -> G D Em C. */
export const progression = (tonic: string, degrees: number[]) => degrees.map((d) => diatonic(tonic)[d - 1]);

// ---------- bass ----------
export const BASS_OPEN = [28, 33, 38, 43]; // E A D G
export const BASS_FRETS = 7;
export type BassNote = { string: number; fret: number; midi: number; note: string; tone: number };
/** Every chord tone on a 4-string bass up to fret 7, lowest string first. tone 0 is the root. */
export function bassMap(chord: string): BassNote[] {
  const notes = chordNotes(chord);
  return BASS_OPEN.flatMap((open, string) =>
    Array.from({ length: BASS_FRETS + 1 }, (_, fret) => {
      const tone = notes.findIndex((n) => Note.chroma(n) === (open + fret) % 12);
      return { string, fret, midi: open + fret, note: notes[tone], tone };
    }).filter((p) => p.tone >= 0));
}
/** Where a bassist plays the chord: its lowest root. */
export const bassRoot = (chord: string) => bassMap(chord).find((p) => p.tone === 0)!;

// ---------- capo ----------
/** Key you hear when playing `shape` chords with a capo on fret `capo`. */
export const capoKey = (shape: string, capo: number) => up(shape, capo);
/** Open shapes (C G D A E) that reach `key` with a capo up to fret 7. */
export const capoOptions = (key: string) =>
  ["C", "G", "D", "A", "E"].map((shape) => ({ shape, capo: semis(shape, key) })).filter((o) => o.capo <= 7).sort((a, b) => a.capo - b.capo);
