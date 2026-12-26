import { test } from "node:test";
import assert from "node:assert/strict";
import { syllables, parseSections, serialize, transposeChord, fromChordRow, transposeKey, importText, diatonic, lineToChordPro, lyricsText, lyricPieces, sameLyrics } from "./chordpro";
import { suggest, guitarVoicings, DEFAULT_CONTEXT } from "./voicing";

const SONG = `{start_of_verse: Verse 1}
[G]Amazing [C]grace
{end_of_verse}

{start_of_chorus: Reff}
[D]la [G/B]la
{end_of_chorus}`;

test("number system", async () => {
  const { toNumber } = await import("./chordpro");
  const inC = ["C", "G", "Em", "Am7", "F/A", "G/B", "Bb", "D7", "Fmaj7", "Dsus4"].map((c) => toNumber(c, "C"));
  assert.deepEqual(inC, ["1", "5", "3m", "6m7", "4/6", "5/7", "b7", "27", "4maj7", "2sus4"]);
  assert.deepEqual(["Bb", "Eb/G", "F", "Gm"].map((c) => toNumber(c, "Bb")), ["1", "4/6", "5", "6m"]);
  assert.deepEqual(["Am", "C", "E7"].map((c) => toNumber(c, "Am")), ["1m", "b3", "57"]);
  assert.equal(toNumber("N.C.", "C"), "N.C.");
});

test("parse sections", () => {
  const s = parseSections(SONG);
  assert.equal(s.length, 2);
  assert.deepEqual([s[0].label, s[0].type, s[1].label, s[1].type], ["Verse 1", "verse", "Reff", "chorus"]);
  assert.deepEqual(s[0].lines[0], { text: "Amazing grace", chords: [{ at: 0, name: "G" }, { at: 8, name: "C" }] });
});

test("serialize round-trips", () => {
  assert.deepEqual(parseSections(serialize(parseSections(SONG))), parseSections(SONG));
  assert.equal(lineToChordPro({ text: "", chords: [{ at: 0, name: "G" }, { at: 1, name: "C" }] }), "[G] [C]");
});

test("transpose", () => {
  assert.equal(transposeChord("C", 2), "D");
  assert.equal(transposeChord("G/B", 2), "A/C#");
  assert.equal(transposeChord("Am7", 1, "Bb"), "Bbm7");
  assert.equal(transposeChord("F#m", -1), "Fm");
  assert.equal(transposeKey("G", 3), "Bb");
  assert.equal(transposeKey("Em", 2), "F#m");
  assert.deepEqual(diatonic("G"), ["G", "Am", "Bm", "C", "D", "Em", "F#dim"]);
});

test("import chords over words with headers", () => {
  const r = importText(`Amazing Grace - John Newton

Intro: G C G D

Verse 1
G       C       G
Amazing grace how sweet

Reff
D        G
How sweet the sound
Int.
G   C   D`);
  assert.equal(r.title, "Amazing Grace");
  assert.equal(r.artist, "John Newton");
  assert.equal(r.key, "G");
  const s = parseSections(r.content);
  assert.deepEqual(s.map((x) => x.label), ["Intro", "Verse 1", "Reff", "Interlude"]);
  assert.deepEqual(s[0].lines[0].chords.map((c) => c.name), ["G", "C", "G", "D"]);
  assert.deepEqual(s[1].lines[0], { text: "Amazing grace how sweet", chords: [{ at: 0, name: "G" }, { at: 8, name: "C" }, { at: 16, name: "G" }] });
  assert.equal(s[2].type, "chorus");
});

test("import plain lyrics: stanzas become verses", () => {
  const r = importText("Amazing grace\nhow sweet\n\nI once was lost");
  const s = parseSections(r.content);
  assert.equal(r.title, undefined);
  assert.deepEqual(s.map((x) => x.label), ["Verse 1", "Verse 2"]);
  assert.equal(s[0].lines[0].text, "Amazing grace");
});

test("ChordPro input is kept", () => {
  const r = importText(`{title: X}\n${SONG}`);
  assert.equal(r.title, "X");
  assert.equal(parseSections(r.content).length, 2);
});

test("voicing suggestions", () => {
  assert.ok(guitarVoicings("C").length > 1);
  assert.ok(guitarVoicings("F#m7").length > 0);
  assert.ok(guitarVoicings("G/B").length > 0);
  const solo = suggest("G", DEFAULT_CONTEXT);
  const band = suggest("G", { ...DEFAULT_CONTEXT, guitarType: "electric", hasPiano: true });
  assert.ok(band.guitar.length > 0);
  // full band electric: no voicing should ring the low E string
  assert.ok(band.guitar.every((v) => v.frets[0] === -1 || v.baseFret >= 5), JSON.stringify(band.guitar));
  assert.notEqual(solo.tip, band.tip);
  const piano = suggest("C", { ...DEFAULT_CONTEXT, instrument: "piano", hasGuitar: true });
  assert.deepEqual(piano.piano?.left, ["C2", "C3"]);
  assert.deepEqual(piano.piano?.right, ["G3", "C4", "E4"]);
  const solo7 = suggest("G7", { ...DEFAULT_CONTEXT, instrument: "piano" }).piano!;
  assert.deepEqual(solo7.left, ["G2", "D3"]); // below the right hand, no overlap
});

test("syllables", () => {
  const s = (w: string) => syllables(w).map((x) => x.s).join("-");
  assert.equal(s("berterima"), "ber-te-ri-ma");
  assert.equal(s("Bapa"), "Ba-pa");
  assert.equal(s("Amazing"), "A-ma-zing");
  assert.equal(s("KasihMu,"), "Ka-sih-Mu,");
  assert.equal(s("my"), "my");
  assert.deepEqual(syllables("saya").map((x) => x.at), [0, 2]);
  // Indonesian digraphs and vowel pairs
  assert.equal(s("Bernyanyilah,"), "Ber-nya-nyi-lah,");
  assert.equal(s("mengangkat"), "me-ngang-kat");
  assert.equal(s("syukur"), "syu-kur");
  assert.equal(s("pulau"), "pu-lau");
  assert.equal(s("Dia"), "Di-a");
  assert.deepEqual(syllables("selama-lamanya").map((x) => x.s), ["se", "la", "ma-", "la", "ma", "nya"]); // the dash stays with the syllable before it
  assert.equal(s("s'gala"), "s'ga-la");
  assert.equal(s("berserah"), "ber-se-rah");
});

test("shared setlist is sanitized", async () => {
  const { sanitize } = await import("./share");
  const evil = {
    id: "x", name: 42, updatedAt: 1, share: { id: "a", token: "secret" }, extra: "drop me",
    items: [{ id: "i", title: "T".repeat(500), transpose: 99, order: ["s0", 5], content: "c", evil: true }],
  } as never;
  const s = sanitize(evil) as Record<string, unknown> & { items: Record<string, unknown>[] };
  assert.equal(s.name, "Setlist");
  assert.equal("share" in s || "extra" in s, false); // token never stored publicly
  assert.equal((s.items[0].title as string).length, 200);
  assert.equal(s.items[0].transpose, 11);
  assert.deepEqual(s.items[0].order, ["s0", ""]);
  assert.equal("evil" in s.items[0], false);
  assert.throws(() => sanitize({ items: "nope" } as never));
  const { cover } = await import("./share");
  assert.equal(cover("https://is1-ssl.mzstatic.com/image/x.jpg"), "https://is1-ssl.mzstatic.com/image/x.jpg");
  assert.equal(cover("https://e-cdns-images.dzcdn.net/a.jpg"), "https://e-cdns-images.dzcdn.net/a.jpg");
  assert.equal(cover("https://evil.example/mzstatic.com.jpg"), null);
  assert.equal(cover("http://is1-ssl.mzstatic.com/x.jpg"), null);
  assert.equal(cover("javascript:alert(1)"), null);
  assert.equal(cover("/covers/hymne.jpg"), "/covers/hymne.jpg");
  assert.equal(cover("/covers/../secret.jpg"), null);
});

test("chord library: every root × quality has guitar voicings and piano inversions", async () => {
  const { pianoInversions, guitarVoicings, CHORD_ROOTS, CHORD_QUALITIES } = await import("./voicing");
  assert.deepEqual(pianoInversions("C").map((v) => v.right), [["C4", "E4", "G4"], ["E4", "G4", "C5"], ["G3", "C4", "E4"]]);
  assert.equal(pianoInversions("Cmaj7").length, 4);
  assert.deepEqual(pianoInversions("Bmaj7")[0].right, ["B3", "D#4", "F#4", "A#4"]); // sharps, not Eb/Gb/Bb
  assert.deepEqual(pianoInversions("Eb")[0].right, ["Eb4", "G4", "Bb4"]);
  const missing = CHORD_ROOTS.flatMap((r) => CHORD_QUALITIES.map((q) => r + q.s)).filter((c) => !guitarVoicings(c).length || pianoInversions(c).length < (c.endsWith("5") ? 2 : 3)); // power chord: 2 notes
  assert.deepEqual(missing, []);
});

test("piano inversions stay on the drawn keyboard (C2..B5)", async () => {
  const { Note } = await import("tonal");
  const { pianoInversions, CHORD_ROOTS, CHORD_QUALITIES } = await import("./voicing");
  for (const r of CHORD_ROOTS) for (const q of CHORD_QUALITIES)
    for (const v of pianoInversions(r + q.s)) for (const n of [...v.left, ...v.right]) {
      const m = Note.midi(n)!;
      assert.ok(m >= 36 && m <= 83, `${r + q.s} ${v.label}: ${n}`);
    }
});

test("chords-db: computed string notes match the db's own midi for every guitar position", async () => {
  const { Note } = await import("tonal");
  const { CHORD_ROOTS, DB_SUFFIXES, dbGuitar, voicingNotes, chordName, FRETS_ON_CHORD } = await import("./voicing");
  assert.equal(FRETS_ON_CHORD, 4);
  assert.equal(DB_SUFFIXES.length, 64); // 63 from chords-db + "5"
  let checked = 0;
  for (const r of CHORD_ROOTS)
    for (const sfx of DB_SUFFIXES)
      for (const v of dbGuitar(r, sfx)) {
        const fromDb = (v.midi ?? []).map((m) => Note.pitchClass(Note.fromMidiSharps(m)));
        assert.deepEqual(voicingNotes(v).filter(Boolean), fromDb, `${chordName(r, sfx)} ${v.frets}`);
        checked++;
      }
  assert.ok(checked > 2069, String(checked)); // db positions + movable/power/built slash shapes
  assert.equal(chordName("C", "major"), "C");
  assert.equal(chordName("A", "m/B"), "Am/B");
});

test("enrich: strict iTunes match", async () => {
  const { pickMatch, bigArtwork } = await import("./enrich");
  const r = (trackName: string, artistName: string, releaseDate = "2020", primaryGenreName = "Christian") => ({ trackName, artistName, releaseDate, primaryGenreName });
  const res = [r("Yesusku Kau Terindah (Live in Concert)", "Symphony Worship", "2024"), r("Yesusku Kau Terindah", "Symphony Worship", "2023"), r("Terindah", "True Worshippers")];
  assert.equal(pickMatch({ title: "Yesusku Kau Terindah", artist: "Symphony Worship" }, res)?.releaseDate, "2023");
  assert.equal(pickMatch({ title: "Yesusku Kau Terindah", artist: "NDC Worship" }, res), undefined);
  assert.equal(pickMatch({ title: "Above All", artist: "Michael W. Smith" }, [r("Above All", "Michael W Smith")])?.trackName, "Above All");
  assert.equal(pickMatch({ title: "Bapa Abraham", artist: null }, [r("Bapa Abraham", "Kids", "2010", "Children's Music")]), undefined);
  assert.ok(pickMatch({ title: "Ada Ampun Bapa Bagimu", artist: "Nikita" }, [r("Anak Bungsu (Ada Ampun Bapa Bagimu)", "Nikita")]));
  assert.equal(pickMatch({ title: "Live", artist: "Nikita" }, [r("Bapa (Live)", "Nikita")]), undefined);
  assert.ok(pickMatch({ title: "Ajaib AnugrahMu", artist: "Maria Shandi" }, [r("Ajaib AnugerahMu", "Maria Shandi")])); // spelling drift
  assert.equal(pickMatch({ title: "Kau Baik", artist: "NDC" }, [r("Kau Bapa", "NDC")]), undefined);
  assert.equal(pickMatch({ title: "Aku Cinta PadaMu", artist: "Cornelia Agatha" }, [r("Aku Cinta Padamu", "Agatha Suci")]), undefined);
  assert.ok(pickMatch({ title: "Kasih", artist: "Franky Sihombing" }, [r("Kasih", "Franky Sihombing & Friends")]));
  const yes = [["Jeffrey S Tjandra", "Jeffry S. Tjandra"], ["Sidney Mohede", "Sydney Mohede"], ["True Worshippers Kiddy", "TW Kiddy"], ["Brian & Jen Johnson", "Jenn Johnson"]];
  for (const [a, b] of yes) assert.ok(pickMatch({ title: "X Y", artist: a }, [r("X Y", b)]), `${a} = ${b}`);
  assert.ok(pickMatch({ title: "Mata Hatiku", artist: "Jason & Nikita" }, [r("Mata Hatiku (feat. Nikita Natasha)", "Jason Irwan")]));
  const no = [["Agnes Santoso", "Dwiki Santoso"], ["Hillsong Kids", "Vineyard Kids"], ["Sammy Simorangkir", "Sari Simorangkir"], ["Sound of Praise", "Praise Valley"], ["True Worshippers", "Eternal Worshippers"], ["Ps Leo David", "Leo Mikerichie"]];
  for (const [a, b] of no) assert.equal(pickMatch({ title: "X Y", artist: a }, [r("X Y", b)]), undefined, `${a} ≠ ${b}`);
  assert.equal(bigArtwork("https://x/a.jpg/100x100bb.jpg"), "https://x/a.jpg/600x600bb.jpg");
});

test("slash chords: common open shapes in any key, plus movable & power chords", async () => {
  const { guitarVoicings: g, dbGuitar } = await import("./voicing");
  const abs = (v: { frets: number[]; baseFret: number }) => v.frets.map((f) => (f <= 0 ? (f < 0 ? "x" : 0) : f + v.baseFret - 1)).join("");
  const shapes = (c: string) => g(c).map(abs);
  for (const [c, want] of [["D/F#", "2x0232"], ["G/B", "x20003"], ["C/G", "332010"], ["C/E", "032010"], ["Am/G", "302210"], ["Bb/D", "xx0331"], ["D7/F#", "2x0212"], ["Am7/G", "302010"]] as const)
    assert.ok(shapes(c).includes(want), `${c}: ${shapes(c).join(" ")}`);
  // fingering like the usual charts: thumb bass, index barre, one finger per fret
  const fing = (c: string, shape: string) => g(c).find((v) => abs(v) === shape)?.fingers?.join("");
  assert.equal(fing("D/F#", "2x0232"), "500132"); // T x 0 1 3 2
  assert.equal(fing("D/B", "x20232"), "010243");
  assert.equal(fing("A/C#", "x42220"), "031110");
  // every built slash voicing really has that bass as its lowest note
  for (const c of ["E/G#", "A/C#", "F/C", "Gmaj7/B", "Em/D", "Ab/Eb", "F#m/E"]) {
    const vs = g(c);
    assert.ok(vs.length, c);
    const bass = { "G#": 8, "C#": 1, C: 0, B: 11, D: 2, Eb: 3, E: 4 }[c.split("/")[1]]!;
    for (const v of vs) assert.equal(Math.min(...v.midi!) % 12, bass, `${c} ${abs(v)}`);
  }
  assert.ok(shapes("E5").includes("022xxx") && shapes("A5").includes("x022xx"), shapes("E5").join(" "));
  assert.ok(shapes("G5").includes("355xxx") && shapes("C5").includes("x355xx"), shapes("G5").join(" "));
  assert.ok(dbGuitar("A", "5").some((v) => v.tag?.includes("geser")));
  assert.ok(g("F").some((v) => abs(v) === "133211" && v.tag === "Bentuk E · geser"), g("F").map((v) => abs(v) + v.tag).join());
});

test("import: [ bracketed ] section names and • beat marks (PsalmNote)", () => {
  const { content } = importText("[ Intro ]\n| C  •  G/B  • |\n\n[ Chorus (Overtone) ]\nC        G\nHaleluya Tuhan\n\n[ Turnaround ]\n| F  •  G  • |");
  const s = parseSections(content);
  assert.deepEqual(s.map((x) => [x.label, x.type]), [["Intro", "part"], ["Chorus (Overtone)", "chorus"], ["Turnaround", "part"]]);
  assert.deepEqual(s[0].lines[0].chords.map((c) => c.name), ["C", "G/B"]);
  assert.equal(s[1].lines[0].text.trim(), "Haleluya Tuhan");
});

test("chord row round trip", async () => {
  const { toChordRow, fromChordRow } = await import("./chordpro");
  const line = { text: "Amazing grace how sweet", chords: [{ at: 0, name: "G" }, { at: 8, name: "C" }, { at: 9, name: "D/F#" }] };
  const rows = toChordRow(line);
  assert.equal(rows.chords, "G       C D/F#"); // the D/F# that collides moves one space right
  assert.deepEqual(fromChordRow("G       C", "Amazing grace  "), { text: "Amazing grace", chords: [{ at: 0, name: "G" }, { at: 8, name: "C" }] });
  assert.deepEqual(fromChordRow("G  xx  Am", "la"), { text: "la", chords: [{ at: 0, name: "G" }, { at: 7, name: "Am" }] }); // non-chords ignored
});

test("line slots cut at chords that sit mid-syllable or on a space", async () => {
  const { lineSlots, fromChordRow } = await import("./chordpro");
  const l = fromChordRow("G       D/F#         E", "Gunung-gunung yang tinggi.");
  const { items, after } = lineSlots(l);
  const starts = items.flatMap((x) => ("word" in x ? x.word.map((p) => p.at) : [x.space]));
  for (const c of l.chords) assert.ok(starts.includes(c.at), `chord ${c.name} at ${c.at} has a slot`);
  assert.equal(items.flatMap((x) => ("word" in x ? x.word.map((p) => p.s) : [])).join(""), "Gunung-gunungyangtinggi."); // nothing lost
  assert.deepEqual(after, []);
  assert.deepEqual(lineSlots(fromChordRow("C     G", "la")).after, [6]);
  assert.ok(lineSlots(fromChordRow("   C", "ku  cinta")).items.some((x) => "space" in x && x.space === 3));
});

test("medley presets", async () => {
  const { parseSections, presetOrder, presetOf } = await import("./chordpro");
  const s = parseSections("{start_of_verse: Verse 1}\na\n{end_of_verse}\n{start_of_verse: Pre-Chorus}\nb\n{end_of_verse}\n{start_of_chorus: Reff}\nc\n{end_of_chorus}\n{start_of_verse: Verse 2}\nd\n{end_of_verse}\n{start_of_bridge: Bridge}\ne\n{end_of_bridge}");
  assert.deepEqual(presetOrder(s, "chorus"), ["s2"]);
  assert.deepEqual(presetOrder(s, "vpc"), ["s0", "s1", "s2"]);
  assert.equal(presetOrder(s, "full").length, 5);
  assert.equal(presetOf(s, ["s2"]), "chorus");
  assert.equal(presetOf(s, ["s2", "s2"]), "custom");
});

test("sessions and passwords", async () => {
  process.env.SESSION_SECRET = "test-secret";
  const { sessionToken, sessionUser } = await import("./auth");
  const t = await sessionToken(7, 1000);
  assert.equal(await sessionUser(t, 2000), 7);
  assert.equal(await sessionUser(t.replace(/^7\./, "1."), 2000), null); // another user id with the same signature
  assert.equal(await sessionUser(t, 1000 + 31 * 864e5), null); // expired
  assert.equal(await sessionUser("garbage", 0), null);
  const { hashPassword, verifyPassword } = await import("./users");
  const h = await hashPassword("rahasia-123");
  assert.ok(await verifyPassword("rahasia-123", h));
  assert.equal(await verifyPassword("rahasia-124", h), false);
});

test("import: part tags like [Chorus] are not ChordPro; bars, rhythm dots and alternatives in chord lines", async () => {
  const { importText, parseSections } = await import("./chordpro");
  const raw = "[ Intro ]\n| F  •  •  • | C  •  •  • |\n\n[Chorus]\nE(C#m) A   B        E\nO..... O.. O kelimpahan datang\nEmaj7.      F#add2\nKau baik\n\n[Bridge]\nAb///|Db///|\n";
  const secs = parseSections(importText(raw).content);
  const chords = secs.flatMap((s) => s.lines.flatMap((l) => l.chords.map((c) => c.name)));
  const text = secs.flatMap((s) => s.lines.map((l) => l.text)).join(" ");
  assert.deepEqual(chords, ["F", "C", "E", "A", "B", "E", "Emaj7", "F#add2", "Ab", "Db"]);
  assert.ok(!/[|•]|Emaj7|E\(C#m\)/.test(text), "no chord left in the lyrics: " + text);
  assert.deepEqual(secs.map((s) => s.label), ["Intro", "Chorus", "Bridge"]);
});

test("import: nested part tags, repeat signs, bracketed notes in lyrics", async () => {
  const { importText, parseSections, isChord } = await import("./chordpro");
  const raw = "[ Verse [English] ]\nG       C\nAmazing grace\n\n[ Chorus ]\n||: Bb | Dm | F/C | Am:||\nD     G   D:||\nla la [Back to verse]\n";
  const secs = parseSections(importText(raw).content);
  assert.deepEqual(secs.map((s) => s.label), ["Verse (English)", "Chorus"]);
  const chords = secs.flatMap((s) => s.lines.flatMap((l) => l.chords.map((c) => c.name)));
  assert.ok(chords.every(isChord), "only real chords: " + chords.join(" "));
  assert.deepEqual(chords, ["G", "C", "Bb", "Dm", "F/C", "Am", "D", "G", "D"]);
  assert.ok(secs[1].lines.some((l) => l.text.includes("(Back to verse)")));
});

test("import: chord lines with semicolons and long dashes", async () => {
  const { importText, parseSections } = await import("./chordpro");
  const secs = parseSections(importText("[ Intro ]\n| D  •  •  •;|\n\n[ Verse ]\n                      C – D\nla la\n").content);
  assert.deepEqual(secs.flatMap((s) => s.lines.flatMap((l) => l.chords.map((c) => c.name))), ["D", "C", "D"]);
  assert.ok(!secs.some((s) => s.lines.some((l) => /[•;–]/.test(l.text))));
});

test("line repeats and melody (number notation) lines round-trip", async () => {
  const { parseSections, serialize, transposeSections } = await import("./chordpro");
  const src = "{start_of_part: Intro}\n[D] [A] [G] (2x)\n{melody: 3 5 6 | 1' 7 6 5 (3x)}\nKu ber[C]serah\n{end_of_part}";
  const [s] = parseSections(src);
  assert.equal(s.lines[0].repeat, 2);
  assert.deepEqual(s.lines[0].chords.map((c) => c.name), ["D", "A", "G"]);
  assert.deepEqual(s.lines[0].chords.map((c) => c.at), [0, 1, 2]); // the mark does not move the chords
  assert.deepEqual(parseSections(serialize([s]))[0].lines[0].chords.map((c) => c.at), [0, 1, 2]);
  assert.deepEqual({ ...s.lines[1] }, { text: "3 5 6 | 1' 7 6 5", chords: [], melody: true, repeat: 3 });
  assert.equal(s.lines[2].repeat, undefined);
  assert.equal(parseSections(serialize([s]))[0].lines.map((l) => JSON.stringify(l)).join(), s.lines.map((l) => JSON.stringify(l)).join()); // round trip
  const [t] = transposeSections([s], 2);
  assert.equal(t.lines[1].text, "3 5 6 | 1' 7 6 5"); // numbers are relative to the key: unchanged
  assert.equal(parseSections("{start_of_verse: V}\n2x\n{end_of_verse}")[0].lines[0].text, "2x"); // a bare "2x" line stays text
});

test("hymn verses take the first verse's chords, syllable by syllable", async () => {
  const { parseSections, fillVerseChords, copyChordsBySyllable } = await import("./chordpro");
  const src = "{start_of_verse: Verse 1}\n[D]Dunia gemar dan [D]soraklah!\nRa[G]ja[A]mu [Bm]lahirlah;\n{end_of_verse}\n\n{start_of_verse: Verse 2}\nDunia gemar dan nyanyilah!\nTuhanmu bertakhta;\n{end_of_verse}\n\n{start_of_chorus: Reff}\nHaleluya\n{end_of_chorus}";
  const { sections, filled } = fillVerseChords(parseSections(src));
  assert.equal(filled, 1);
  const v2 = sections[1].lines;
  assert.deepEqual(v2[0].chords.map((c) => [c.name, v2[0].text.slice(c.at, c.at + 4)]), [["D", "Duni"], ["D", "nyan"]]);
  assert.deepEqual(v2[1].chords.map((c) => [c.name, v2[1].text.slice(c.at, c.at + 3)]), [["G", "han"], ["A", "mu "], ["Bm", "ber"]]);
  assert.equal(sections[2].lines[0].chords.length, 0); // only verses
  // a chord in the pause between words stays in the pause; a dash is not a syllable
  const gap = copyChordsBySyllable(parseSections("{start_of_verse: V}\nsa[C]ma,[F]  ber[C]sama [C/G]nya - [G]nyi[C]lah.\n{end_of_verse}")[0].lines[0], { text: "sorak, bersoraklah terus.", chords: [] })!;
  assert.deepEqual(gap.chords.map((c) => [c.name, gap.text.slice(c.at, c.at + 3)]), [["C", "rak"], ["F", " be"], ["C", "sor"], ["C/G", "lah"], ["G", "ter"], ["C", "rus"]]);
  // a line with a different tune (many more syllables) is not forced
  assert.equal(copyChordsBySyllable(v2[0], { text: "satu dua tiga empat lima enam tujuh delapan sembilan", chords: [] }), null);
});

test("import: chord lines that end in a repeat mark", async () => {
  const { importText, parseSections } = await import("./chordpro");
  const [s] = parseSections(importText("[ Intro ]\n| E  F#m  A   • | (4x)\n| A  F#m  C#m B | (2x)\n").content);
  assert.deepEqual(s.lines.map((l) => [l.chords.map((c) => c.name).join(" "), l.text, l.repeat]), [["E F#m A", "", 4], ["A F#m C#m B", "", 2]]);
});

test("slash chord with a minor-looking bass is kept and transposes", () => {
  assert.deepEqual(fromChordRow("D/F#m", "Hearts").chords, [{ at: 0, name: "D/F#m" }]);
  assert.equal(transposeChord("D/F#m", 2), "E/G#m");
  assert.equal(transposeChord("D/F#", 2), "E/G#");
});

test("name of a new part follows the song's own parts", async () => {
  const { newPartLabel } = await import("./chordpro");
  const s = ["Verse 1", "Pre-Chorus", "Reff", "Verse 2"].map((label) => ({ label }));
  assert.equal(newPartLabel("Intro", s), "Intro");
  assert.equal(newPartLabel("Verse", s), "Verse 3");
  assert.equal(newPartLabel("Chorus", s), "Reff 2");
  assert.equal(newPartLabel("Pre-Chorus", s), "Pre-Chorus 2");
  assert.equal(newPartLabel("Chorus", [{ label: "Pre-Chorus" }]), "Chorus");
});

test("import: number notation rows become melody lines, their chords keep the beat", () => {
  const raw = "[ Intro ]\n  . 33 32 53 / .  .  .  .\n| D •  •  •  | •  •  •  • |\n  . 33 32 53 / .  .  .  .\n| Bm•  •  •  | •  •  •  • |\n- - - - - - - -\n  33 32 53 2321 / 33 32 56 . (67i765)P\n| Bm •  •  •    | G  •  •  •  |\n\n[ Bridge ]\n| D  •  •  •    | G  •  •  •  |\n  33 32 53 2321 / 33 32 53 2321  (4x)\n\n[ Verse ]\nG       C\n24/7 in 365\nD\n10,000 reasons\n\n[ Outro ]\n  0  0  .  .  .  .\n| G  •  D-Bm  A |";
  const [intro, bridge, verse, outro] = parseSections(importText(raw).content);
  assert.deepEqual(intro.lines.filter((l) => l.melody).map((l) => l.text), [". 33 32 53 / .  .  .  .", ". 33 32 53 / .  .  .  .", "33 32 53 2321 / 33 32 56 . (67i765)P"]);
  assert.deepEqual(intro.lines.at(-1)!.chords, [{ at: 0, name: "Bm" }, { at: 16, name: "G" }]);
  assert.deepEqual(intro.lines[3].chords, [{ at: 0, name: "Bm" }]);
  assert.ok(!intro.lines.some((l) => /[-|•]{1} [-|•]/.test(l.text)));
  assert.deepEqual([bridge.lines[1].melody, bridge.lines[1].repeat], [true, 4]);
  assert.deepEqual(verse.lines.map((l) => [l.text, !!l.melody]), [["24/7 in 365", false], ["10,000 reasons", false]]);
  assert.deepEqual([outro.lines[0].melody, outro.lines[1].chords.map((c) => c.name)], [true, ["G", "D", "Bm", "A"]]);
});

test("import: untagged lines before the first tag are a verse when sung, an intro when only chords", () => {
  const labels = (raw: string) => parseSections(importText(raw).content).map((s) => s.label);
  assert.deepEqual(labels("C        F\nTuhan, kudatang\n\nRefrain:\nF     G\nMurnikanku"), ["Verse", "Refrain"]);
  assert.deepEqual(labels("C  F  G\n\nReff\nF     G\nMurnikanku"), ["Intro", "Reff"]);
});

test("import: other chord spellings, a moving bass, glued chords and underscores for spaces", () => {
  const names = (row: string) => parseSections(importText(`${row}\nTuhan kudatang ke hadiratMu memuji`).content)[0].lines[0].chords.map((c) => c.name);
  assert.deepEqual(names("F#o  Go7/C#  BbMaj7  Cma7  E/A♭ Dm"), ["F#dim", "Gdim7/C#", "Bbmaj7", "Cmaj7", "E/Ab", "Dm"]);
  assert.deepEqual(names("Am   /G   D/F#  /E"), ["Am", "Am/G", "D/F#", "D/E"]);
  assert.deepEqual(names("F  EmAm  G/FC/E D-Bm C-D-E"), ["F", "Em", "Am", "G/F", "C/E", "D", "Bm", "C", "D", "E"]);
  assert.deepEqual(names("__D____F#m__G"), ["D", "F#m", "G"]);
});

test("lyrics only: words whole again, no chords, number rows or chord-only parts", () => {
  const text = lyricsText(parseSections("{start_of_part: Intro}\n[C] [G]\n{melody: 1 2 3}\n{end_of_part}\n{start_of_verse: Verse 1}\nKeajaiban [G]Ka  -     [D]sih - [E]Mu\nHale - lu-[C]ya   Bersama-sama\n[C] [G]\n\n\nYesus - Kau ajaib –\n\n{end_of_verse}"));
  assert.equal(text, "[Verse 1]\nKeajaiban KasihMu\nHalelu-ya Bersama-sama\n\nYesus - Kau ajaib");
});

test("same lyrics: split words and chords do not matter, another song with the same title does", () => {
  const p = (l: string) => lyricPieces(`{start_of_verse: Verse}\n${l}\n{end_of_verse}`);
  const a = p("[C]Ku bawa korban syukur ke dalam rumahMu Tuhan\nKu naikkan pujian bagi nama Yesus");
  assert.ok(sameLyrics(a, p("Ku ba - wa kor - ban [G]syukur\nke dalam rumah - Mu Tuhan\nKunaikkan pujian bagi nama Yesus")));
  assert.ok(!sameLyrics(a, p("Ku bawa hatiku yang hancur kepadaMu ya Bapa\nKu serahkan seluruh hidupku ke tanganMu")));
});
