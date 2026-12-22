import { test } from "node:test";
import assert from "node:assert/strict";
import { accidentals, bassMap, bassRoot, capoKey, capoOptions, choice, diatonic, invertInterval, intervalBySemis, progression, up, chordDegrees, chordNotes, relativeMinor, rising, scaleNotes, semis, stepPattern } from "./theory";
import { guitarVoicings, voicingMidis } from "./voicing";

test("major and minor scales follow their step patterns", () => {
  assert.deepEqual(scaleNotes("D"), ["D", "E", "F#", "G", "A", "B", "C#"]);
  assert.equal(stepPattern(scaleNotes("Eb")).join(""), "WWHWWWH");
  assert.equal(stepPattern(scaleNotes("A", "minor")).join(""), "WHWWHWW");
});

test("keys: accidentals and relative minors", () => {
  assert.equal(accidentals("G"), 1);
  assert.equal(accidentals("Bb"), -2);
  assert.equal(relativeMinor("C"), "A");
  assert.equal(relativeMinor("D"), "B");
});

test("half steps wrap round the octave", () => {
  assert.equal(semis("E", "F"), 1);
  assert.equal(semis("B", "C"), 1);
  assert.equal(semis("A", "C"), 3);
});

test("chords: tones and degree labels", () => {
  assert.deepEqual(chordNotes("Cm"), ["C", "Eb", "G"]);
  assert.deepEqual(chordDegrees("Cm"), ["1", "♭3", "5"]);
  assert.deepEqual(chordDegrees("C7"), ["1", "3", "5", "♭7"]);
  assert.deepEqual(chordDegrees("Cadd9"), ["1", "3", "5", "9"]);
  assert.deepEqual(chordDegrees("Bdim"), ["1", "♭3", "♭5"]);
});

test("rising notes climb past the octave", () => {
  assert.deepEqual(rising(["A", "C", "E"]), [69, 72, 76]);
  assert.deepEqual(rising(["C", "E", "G", "D"]), [60, 64, 67, 74]);
});

test("a choice holds the answer once among unique options", () => {
  for (let i = 0; i < 20; i++) {
    const q = choice("?", "C", ["D", "D", "E", "C", "F", "G"]);
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.equal(q.options.filter((o) => o === "C").length, 1);
  }
});

test("every lesson quiz asks answerable questions", async () => {
  const { allLessons } = await import("./learn");
  for (const { id, lesson } of allLessons)
    for (let run = 0; run < 40; run++)
      for (const q of lesson.quiz()) {
        assert.ok(q.options.includes(q.answer), `${id}: "${q.prompt}" lacks its answer`);
        assert.equal(new Set(q.options).size, q.options.length, `${id}: "${q.prompt}" repeats an option`);
        assert.ok(q.options.length >= 3, `${id}: "${q.prompt}" has only ${q.options.length} options`);
        assert.ok(q.answer && !q.answer.includes("undefined"), `${id}: "${q.prompt}" has a broken answer`);
      }
});

test("intervals invert to 12 half steps", () => {
  assert.equal(invertInterval(intervalBySemis(4)).short, "m6");
  assert.equal(invertInterval(intervalBySemis(7)).short, "P4");
  assert.equal(up("A", 3), "C");
  assert.equal(up("E", -1), "Eb");
});

test("chords in a key", () => {
  assert.deepEqual(diatonic("D"), ["D", "Em", "F#m", "G", "A", "Bm", "C#dim"]);
  assert.deepEqual(diatonic("A", true), ["Am", "Bdim", "C", "Dm", "Em", "F", "G"]);
  assert.deepEqual(diatonic("F"), ["F", "Gm", "Am", "Bb", "C", "Dm", "Edim"]);
  assert.deepEqual(progression("G", [1, 5, 6, 4]), ["G", "D", "Em", "C"]);
});

test("capo maths", () => {
  assert.equal(capoKey("G", 2), "A");
  assert.equal(capoKey("C", 5), "F");
  assert.deepEqual(capoOptions("Bb").map((o) => `${o.shape}${o.capo}`), ["A1", "G3", "E6"]);
});

test("example-song patterns match ChordPro text", async () => {
  const { CHORD, progressionRes, sequenceRe } = await import("./examples");
  const text = "Keti[G]ka Jalan Kulalu[D/F#]i\nBerpu[Em]tar Di Padang Gu[C]run [Cmaj7] [Dsus] [Bbm7]";
  const g = progressionRes([1, 5, 6, 4]).find(([k]) => k === "G")![1];
  assert.match(text, new RegExp(g));
  assert.doesNotMatch(text, new RegExp(sequenceRe(["G", "Em", "D"])));
  assert.doesNotMatch("[Em7] x [C]", new RegExp(sequenceRe(["Em", "C"])));
  assert.match(text, new RegExp(CHORD.slash));
  assert.match(text, new RegExp(CHORD.maj7));
  assert.match(text, new RegExp(CHORD.sus4));
  assert.match(text, new RegExp(CHORD.m7));
  assert.doesNotMatch(text, new RegExp(CHORD.dom7));
});

test("learn progress from two browsers adds up", async () => {
  const { mergeProgress } = await import("./storage");
  const m = mergeProgress({ done: ["a/1", "b/2"], last: "b/2", best: { "a/1": 2, "b/2": 4 } }, { done: ["a/1", "c/3"], last: "c/3", best: { "a/1": 4 } });
  assert.deepEqual(m.done.sort(), ["a/1", "b/2", "c/3"]);
  assert.equal(m.last, "b/2");
  assert.deepEqual(m.best, { "a/1": 4, "b/2": 4 });
  assert.deepEqual(mergeProgress({ done: [] }, { done: ["x"], last: "x" }).last, "x");
});

test("artist names match Deezer's", async () => {
  const { primaryArtist, sameName } = await import("./artists");
  assert.ok(sameName("Hillsong UNITED", "Hillsong United"));
  assert.ok(sameName("Beyoncé", "Beyonce"));
  assert.ok(!sameName("Hillsong", "Hillsong Worship"));
  assert.equal(primaryArtist("Gloria Trio, feat. Rick"), "Gloria Trio");
  assert.equal(primaryArtist("Gloria Trio & Trio Yobel"), "Gloria Trio");
  assert.equal(primaryArtist("LOJ Worship X HSM Worship"), "LOJ Worship");
  assert.equal(primaryArtist("Planetshakers"), "Planetshakers");
});

test("bass: the root sits where bassists play it, and the map holds only chord tones", () => {
  const at = (c: string) => { const p = bassRoot(c); return ["EADG"[p.string], p.fret, p.midi]; };
  assert.deepEqual(at("E"), ["E", 0, 28]);
  assert.deepEqual(at("G"), ["E", 3, 31]);
  assert.deepEqual(at("C"), ["A", 3, 36]);
  assert.deepEqual(at("F#m"), ["E", 2, 30]);
  assert.deepEqual(at("Bb"), ["E", 6, 34]);
  assert.deepEqual([...new Set(bassMap("Am").map((p) => p.note))].sort(), ["A", "C", "E"]);
});

test("every chord the lessons draw has a guitar shape made of its own notes", () => {
  const chords = new Set([
    ...["C", "D", "E", "F", "G", "A", "Bb"].flatMap((k) => diatonic(k)),
    ...["A", "E", "B", "D", "G", "C"].flatMap((k) => diatonic(k, true)),
    ...["C", "D", "E", "F", "G", "A", "B", "Bb", "Eb"].flatMap((r) => ["", "m", "dim", "aug", "maj7", "7", "m7", "sus2", "sus4", "add9"].map((q) => r + q)),
  ]);
  for (const c of chords) {
    const v = guitarVoicings(c)[0];
    assert.ok(v, c);
    const ok = new Set(chordNotes(c).map((n) => semis("C", n)));
    assert.ok(voicingMidis(v).every((m) => ok.has(m % 12)), c);
    assert.ok(bassRoot(c), c);
  }
});
