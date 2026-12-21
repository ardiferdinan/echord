// Echord Learn: "songs that use this" for lesson steps, matched against the catalog's ChordPro text
// with Postgres regexes ([G], [D/F#] … as written in songs.content).
import { progression } from "./theory";

export type SongQuery = {
  label: string;
  keys?: string[]; // song key is one of these
  minor?: boolean; // song key is minor
  content?: string; // regex the chords must match, in any key
  progression?: number[]; // scale degrees in a row, in the song's own key
  bpm?: [number, number];
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\#/]/g, "\\$&");
/** "[C]" or "[C/E]" (any bass), not "[Cmaj7]". */
const chordRe = (c: string) => `\\[${esc(c)}(/[^\\]]*)?\\]`;
/** Chords in this order with only lyrics between them. */
export const sequenceRe = (chords: string[]) => chords.map(chordRe).join("[^\\[]*");

const KEYS = ["C", "D", "E", "F", "G", "A", "Bb", "Eb", "B"];
/** One (key, regex) pair per key: the progression spelled in that key. */
export const progressionRes = (degrees: number[]) => KEYS.map((k) => [k, sequenceRe(progression(k, degrees))] as const);

/** Chord-type patterns for lessons (any root). */
export const CHORD = {
  slash: "\\[[A-G][#b]?m?/[A-G]",
  maj7: "\\[[A-G][#b]?maj7\\]",
  dom7: "\\[[A-G][#b]?7\\]",
  m7: "\\[[A-G][#b]?m7\\]",
  sus2: "\\[[A-G][#b]?sus2\\]",
  sus4: "\\[[A-G][#b]?sus4?\\]",
  add9: "\\[[A-G][#b]?add9\\]",
  dim: "\\[[A-G][#b]?(dim|°)",
  aug: "\\[[A-G][#b]?(aug|\\+)\\]",
  power: "\\[[A-G][#b]?5\\]",
};
