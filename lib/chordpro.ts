// Mini ChordPro: {start_of_<type>: Label} ... {end_of_<type>}, chords inline as [G].
// Line model: text + chords placed at character positions.

export type ChordAt = { at: number; name: string };
/** repeat: play this line n times ("(2x)" at the end of the line); melody: a number-notation line for a melody ({melody: 3 5 6 | 1' 7 6}) */
export type Line = { text: string; chords: ChordAt[]; repeat?: number; melody?: boolean };

// "(2x)", "(x3)", "2x", "x2", "×2" at the end of a line = repeat it
const REPEAT = /\s*\(?\s*(?:[x×]\s*([2-9])|([2-9])\s*[x×])\s*\)?\s*$/i;
export type SectionType = "verse" | "chorus" | "prechorus" | "bridge" | "part";
/** collapsed: shown as the part tag + [...] only (a setlist flow entry marked "s3*"). */
export type Section = {
  id: string; label: string; type: SectionType; lines: Line[]; collapsed?: boolean;
  heading?: string; // medley: a song title row between songs ("Kumenang · Kunci D"), no lines
  key?: string; // medley: the key of the song this part belongs to (for chord numbers)
  repeat?: number; // played n times in a row: written once with an "nX" badge
};

// a setlist flow is a list of section ids; a trailing * marks that occurrence collapsed
export const flowId = (entry: string) => entry.replace(/\*$/, "");
export const flowCollapsed = (entry: string) => entry.endsWith("*");

// ---------- chord names & transpose ----------
const SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const PC: Record<string, number> = {};
SHARP.forEach((n, i) => (PC[n] = i));
FLAT.forEach((n, i) => (PC[n] = i));
Object.assign(PC, { Cb: 11, Fb: 4, "E#": 5, "B#": 0 });

export const CHORD_RE =
  /^([A-G][#b]?)((?:maj|min|m|M|dim|aug|sus|add|°|ø|\+|-|\d|b|#|\(|\))*)(?:\/([A-G][#b]?)(m?))?$/; // the bass may be written "F#m" (D/F#m): kept as typed
export const isChord = (s: string) => CHORD_RE.test(s);

const FLAT_KEYS = new Set(["F", "Bb", "Eb", "Ab", "Db", "Gb", "Dm", "Gm", "Cm", "Fm", "Bbm", "Ebm"]);

function shiftNote(n: string, semis: number, flats: boolean) {
  const pc = PC[n];
  if (pc === undefined) return n;
  return (flats ? FLAT : SHARP)[(((pc + semis) % 12) + 12) % 12];
}

export function transposeKey(key: string, semis: number) {
  const m = key.match(/^([A-G][#b]?)(m?)$/);
  if (!m) return key;
  // keys spelled the way musicians write them: Bb not A#, F# not Gb
  const pc = (((PC[m[1]] + semis) % 12) + 12) % 12;
  const root = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"][pc];
  return root + m[2];
}

export function transposeChord(chord: string, semis: number, targetKey?: string) {
  if (!semis) return chord;
  const m = chord.match(CHORD_RE);
  if (!m) return chord;
  const flats = targetKey ? FLAT_KEYS.has(targetKey) : m[1].includes("b");
  const root = shiftNote(m[1], semis, flats);
  return root + m[2] + (m[3] ? "/" + shiftNote(m[3], semis, flats) + m[4] : "");
}

// ---------- section labels ----------
const HEADER_RE =
  /^\s*[\[(]?\s*(intro|verse|bait|ayat|stanza|reff?|refrain|chorus|pre[- ]?chorus|pre[- ]?reff?|bridge|jembatan|int\.?|interlude|instrumental|musik|coda|outro|ending|tag)\s*(\d*)\s*[\])]?\s*(?:[:.\-]\s*|\s+|$)(.*)$/i;

// a whole line in square brackets is a section name, whatever it says ("[ Verse [English] ]" too: one level of nesting)
const BRACKET_TAG = /^\s*\[\s*((?:[^\][]|\[[^\][]*\]){1,60}?)\s*\]\s*$/;
// plain-text lyrics never hold chords in brackets (those come from chord lines): "[English]" -> "(English)",
// so the stored ChordPro does not read it back as a chord
const noBrackets = (t: string) => t.replace(/\[([^\][]*)\]/g, "($1)").replace(/\[/g, "(").replace(/\]/g, ")");

export function typeOfLabel(label: string): SectionType {
  const l = label.toLowerCase();
  if (/pre[- ]?(chorus|reff?)/.test(l)) return "prechorus";
  if (/reff?|refrain|chorus/.test(l)) return "chorus";
  if (/bridge|jembatan/.test(l)) return "bridge";
  if (/verse|bait|ayat|stanza/.test(l)) return "verse";
  return "part";
}

/** The parts offered when adding one to a song. */
export const PART_KINDS = ["Intro", "Verse", "Pre-Chorus", "Chorus", "Bridge", "Interlude", "Outro"] as const;
/** Name for a new part: numbered on from the song's own ("Verse 1", "Verse 2" -> "Verse 3"), a chorus called what this song calls it (Reff). */
export function newPartLabel(kind: (typeof PART_KINDS)[number], sections: { label: string }[]) {
  const labels = sections.map((s) => s.label.trim());
  const name = (kind === "Chorus" && labels.map((l) => l.match(/^(chorus|reff?|refrain)\b/i)?.[1]).find(Boolean)) || kind;
  const used = labels.flatMap((l) => (l.toLowerCase().startsWith(name.toLowerCase()) ? [Number(l.slice(name.length).match(/^\s*(\d+)/)?.[1] ?? 1)] : []));
  return used.length ? `${name} ${Math.max(...used) + 1}` : name;
}

function prettyLabel(word: string, num: string) {
  const w = word.toLowerCase().replace(/\.$/, "");
  const name =
    w === "int" ? "Interlude" : w === "ref" ? "Reff" : w.replace(/^pre[- ]?/, "Pre-").replace(/^./, (c) => c.toUpperCase());
  return name.replace(/-(.)/, (_, c) => "-" + c.toUpperCase()) + (num ? " " + num : "");
}

// ---------- parse / serialize ChordPro ----------
function parseLine(raw: string): Line {
  const chords: ChordAt[] = [];
  let text = "";
  const re = /\[([^\]]*)\]/g;
  let last = 0;
  let m;
  while ((m = re.exec(raw))) {
    text += raw.slice(last, m.index);
    if (m[1].trim()) chords.push({ at: text.length, name: m[1].trim() });
    last = re.lastIndex;
  }
  text += raw.slice(last);
  text = text.replace(/\s+$/, "");
  const rep = text.match(REPEAT);
  // a repeat mark needs something before it: a lyric or chords (a line that is only "2x" stays text)
  if (rep && (rep.index! > 0 || chords.length)) {
    return { text: text.slice(0, rep.index), chords, repeat: Number(rep[1] ?? rep[2]) }; // chords keep their places
  }
  return { text, chords };
}

export function parseSections(content: string): Section[] {
  const sections: Section[] = [];
  let cur: Section | null = null;
  const open = (label: string, type?: SectionType) => {
    cur = { id: "s" + sections.length, label, type: type ?? typeOfLabel(label), lines: [] };
    sections.push(cur);
  };
  for (const raw of content.replace(/\r/g, "").split("\n")) {
    const dir = raw.trim().match(/^\{\s*([\w-]+)\s*(?::\s*(.*?))?\s*\}$/);
    if (dir) {
      const [, name, val = ""] = dir;
      const so = name.match(/^(?:start_of_|so)(\w+)$/);
      if (so) {
        const t = ({ c: "chorus", v: "verse", b: "bridge" } as Record<string, string>)[so[1]] ?? so[1];
        open(val || t[0].toUpperCase() + t.slice(1), typeOfLabel(val || t));
      } else if (/^(end_of_|eo)/.test(name)) cur = null;
      else if (/^(melody|not|m)$/i.test(name)) {
        if (!cur) open("Lagu", "part");
        const rep = val.match(REPEAT);
        cur!.lines.push({ text: rep ? val.slice(0, rep.index) : val, chords: [], melody: true, ...(rep ? { repeat: Number(rep[1] ?? rep[2]) } : {}) });
      }
      continue; // other directives (title, key, comment...) are ignored here
    }
    if (!cur) {
      if (!raw.trim()) continue;
      open("Lagu", "part");
    }
    cur!.lines.push(parseLine(raw));
  }
  for (const s of sections) while (s.lines.length && !s.lines.at(-1)!.text && !s.lines.at(-1)!.chords.length) s.lines.pop();
  return sections;
}

export function lineToChordPro(l: Line): string {
  const rep = l.repeat && l.repeat > 1 ? ` (${l.repeat}x)` : "";
  if (l.melody) return `{melody: ${l.text}${rep}}`;
  let out = "";
  let pos = 0;
  for (const c of [...l.chords].sort((a, b) => a.at - b.at)) {
    const at = Math.max(pos, c.at);
    out += l.text.slice(pos, at).padEnd(at - pos, " ") + `[${c.name}]`;
    pos = at;
  }
  return out + l.text.slice(pos) + rep;
}

const DIRECTIVE: Record<SectionType, string> = {
  verse: "verse", chorus: "chorus", bridge: "bridge", prechorus: "verse", part: "part",
};

export function serialize(sections: Section[]) {
  return sections
    .map((s) => {
      const d = DIRECTIVE[s.type];
      return `{start_of_${d}: ${s.label}}\n${s.lines.map(lineToChordPro).join("\n")}\n{end_of_${d}}`;
    })
    .join("\n\n");
}

export function transposeSections(sections: Section[], semis: number, targetKey?: string): Section[] {
  if (!semis) return sections;
  return sections.map((s) => ({
    ...s,
    lines: s.lines.map((l) => ({ ...l, chords: l.chords.map((c) => ({ ...c, name: transposeChord(c.name, semis, targetKey) })) })),
  }));
}

export function detectKey(sections: Section[]) {
  for (const s of sections)
    for (const l of s.lines)
      for (const c of l.chords) {
        const m = c.name.match(CHORD_RE);
        if (m) return m[1] + (/^m(?!aj)/.test(m[2]) ? "m" : "");
      }
  return "";
}

// ---------- number system (Nashville / "chord angka") ----------
const DEGREE = ["1", "b2", "2", "b3", "3", "4", "b5", "5", "b6", "6", "b7", "7"];

/** Chord as a scale degree of the key: in C, G -> 5, Em -> 3m, Am7 -> 6m7, G/B -> 5/7, Bb -> b7. Minor keys count from their own tonic (Am: Am -> 1m, C -> b3). */
export function toNumber(chord: string, key: string) {
  const m = chord.match(CHORD_RE), k = key.match(/^([A-G][#b]?)/);
  if (!m || !k || PC[m[1]] === undefined || PC[k[1]] === undefined) return chord;
  const deg = (n: string) => DEGREE[(PC[n] - PC[k[1]] + 12) % 12];
  return deg(m[1]) + m[2] + (m[3] && PC[m[3]] !== undefined ? "/" + deg(m[3]) : "");
}

export function uniqueChords(sections: Section[]) {
  return [...new Set(sections.flatMap((s) => s.lines.flatMap((l) => l.chords.map((c) => c.name))))];
}

// ---------- import: "chords over words" plain text -> ChordPro ----------
const CHORD_LINE_NOISE = /^(\||\/|[-–—]+|x\d+|\d+x|\(|\)|\.+|•;?|%|:|;)$/i;

/** A chord as written in a chord line: "Emaj7." / "Ab///" (rhythm dots and slashes), "E(C#m)" (an alternative in brackets). */
function chordWord(raw: string) {
  let t = raw.replace(/^:+/, "").replace(/[.\/•,;:]+$/, ""); // repeat signs "||: G" / "D:||" and "A:"
  if (!t.includes("(") || t.startsWith("(")) t = t.replace(/^\(+|\)+$/g, ""); // "(Am", "G)", "(Am)"
  // other spellings: "F#o" = F#dim, "BbMaj7", "Cma7", "E/A♭"
  t = t.replace(/♭/g, "b").replace(/♯/g, "#").replace(/^([A-G][#b]?)o(?=7?(\/|$))/, "$1dim").replace(/(?<=[A-G#bm])(maj?|dim)(?=\d|\/|$)/i, (m) => (/^d/i.test(m) ? "dim" : "maj"));
  if (isChord(t)) return t;
  const alt = t.match(/^(.+?)\(([^)]+)\)$/); // E(C#m): play E (C#m is the alternative)
  return alt && isChord(alt[1]) && isChord(alt[2]) ? alt[1] : null;
}

function chordTokensRaw(line: string) {
  const out: ChordAt[] = [];
  const re = /\S+/g;
  let m;
  while ((m = re.exec(line))) {
    // bar lines glue chords together: "C|Gm", "F|F|Bb|", "Dadd9...|Esus2..."
    let at = m.index;
    for (const part of m[0].split("|")) {
      const start = at;
      at += part.length + 1;
      if (!part || CHORD_LINE_NOISE.test(part) || /^[.\/•%:;\-–—()]+$/.test(part)) continue;
      const name = chordWord(part);
      const pair = name ? [] : part.split("-"); // "D-Bm": two chords in one beat
      if (pair.length > 1 && pair.every(isChord)) {
        let p = start;
        for (const c of pair) {
          out.push({ at: p, name: c });
          p += c.length + 1;
        }
        continue;
      }
      const last = out.at(-1);
      if (!name && last && /^\/[A-G][#b]?$/.test(part)) {
        out.push({ at: start, name: last.name.replace(/\/.*$/, "") + part }); // "Am  /G": the same chord over a moving bass
        continue;
      }
      if (!name) {
        // "EmAm", "G/FC/E": two chords typed without a space ("FF" is a riff, not two chords)
        const head = (i: number) => chordWord(part.slice(0, i).replace(/[-(]+$/, ""));
        const cut = [...part].findIndex((c, i) => i > 1 && /[A-G]/.test(c) && head(i) && chordWord(part.slice(i)) && head(i) !== chordWord(part.slice(i)));
        if (cut > 0) {
          out.push({ at: start, name: head(cut)! }, { at: start + cut, name: chordWord(part.slice(cut))! });
          continue;
        }
      }
      if (!name) return null;
      out.push({ at: start + (part.length - part.replace(/^\(+/, "").length), name });
    }
  }
  return out.length ? out : null;
}

/** A row of number notation: "33 32 53 2321 / 33 32 56 . (67i765)P", i = high 1; a "=> Sax" note or "Gitar" in front may stay. */
function isMelodyRow(l: string) {
  const t = l.replace(/\s*(<-+|-+>|=+>).*$/, "").replace(/^\s*\(?(gitar|guitar|gtr|piano|bass|melodi|melody|sax|brass|all|tutti)\)?\s*[:=>]*/i, "").replace(/(^|\s)(?:[2-9]x|x[2-9])(?=\s|$)/gi, " ");
  const digits = t.match(/[0-7]/g)?.length ?? 0; // few notes need rests around them: "0  0  .  .  .  ."
  return (digits >= 3 || (digits > 0 && t.trim().split(/\s+/).length >= 5)) && /^(?:[\s0-7i.,'’`´•·/|\\()\[\]:;\-–—_~=<>*^+#b{}]|\)P)+$/.test(t) && !/[A-Za-z]{2}/.test(t.replace(/i/g, ""));
}
const RULE_ROW = /^\s*(?:[-–—_=]\s*){3,}$/; // "- - - - - -": a line drawn between passages
const isRule = (l: string) => /^\s*(?:[-–—_=]\s*){3,}>?\s*$/.test(l.replace(REPEAT, "")); // also "---" and "- - - ->x2": never a lyric that takes chords

/** Only the words: no chords, number rows or chord-only parts, and words spread out to fit chords ("Ka -   sih - Mu") whole again. */
export function lyricsOnly(sections: Section[]): Section[] {
  const words = (t: string) =>
    t.replace(/(?<=\p{L}['’]?)(?:\s+[-–—]+\s*|[-–—]+\s+)(?=['’]?\p{Ll}|(?:Mu|Ku|Nya)(?!\p{L}))/gu, "") // a syllable break, not a dash
      .replace(/(?<=\p{L})\s+[-–—]+\s*$/u, "").replace(/\s+/g, " ").trim();
  return sections.flatMap((s) => {
    const lines = s.lines
      .filter((l) => !l.melody && (l.text.trim() || !l.chords.length))
      .map((l) => ({ ...l, text: words(l.text), chords: [] }))
      .filter((l, i, all) => l.text || (i > 0 && all[i - 1].text)); // one blank line between stanzas
    while (lines.length && !lines.at(-1)!.text) lines.pop();
    return lines.some((l) => /\p{L}/u.test(l.text)) ? [{ ...s, lines }] : [];
  });
}

/** Lyrics as plain text to paste in a chat or a slide. */
export const lyricsText = (sections: Section[]) =>
  lyricsOnly(sections).map((s) => [`[${s.label}]`, ...s.lines.map((l) => l.text + (l.repeat ? ` (${l.repeat}x)` : ""))].join("\n")).join("\n\n");

/** The lyrics as overlapping 12-letter pieces, for sameLyrics(). */
export function lyricPieces(content: string) {
  const t = lyricsOnly(parseSections(content)).flatMap((s) => s.lines.map((l) => l.text)).join("").toLowerCase().replace(/[^a-z]/g, "");
  return new Set(Array.from({ length: Math.max(0, t.length - 11) }, (_, i) => t.slice(i, i + 12)));
}

/** The same song typed by two sites? Most of the shorter lyric is in the other one (spacing and spelling drift aside). */
export function sameLyrics(a: Set<string>, b: Set<string>) {
  const [few, many] = a.size < b.size ? [a, b] : [b, a];
  if (few.size < 30) return false;
  let n = 0;
  for (const p of few) if (many.has(p)) n++;
  return n / few.size >= 0.6;
}

export type Imported = { title?: string; artist?: string; key: string; content: string };

export function importText(raw: string): Imported {
  // a chord line may end in a repeat mark: "| E  F#m  A  • | (4x)"
  const chordTokens = (l: string) => chordTokensRaw(l.replace(REPEAT, ""));
  const repeatOf = (l: string) => {
    const m = l.match(REPEAT);
    return m && m.index! > 0 && chordTokensRaw(l.slice(0, m.index)) ? Number(m[1] ?? m[2]) : undefined;
  };
  const lines = raw.replace(/[\r\u200b\ufeff]/g, "").replace(/\t/g, "    ").split("\n")
    .map((l) => (l.includes("_") && chordTokens(l.replace(/_/g, " ")) ? l.replace(/_/g, " ") : l)); // "__D____F#m__"
  let title: string | undefined, artist: string | undefined;

  // Already ChordPro? keep it.
  // ("[Chorus]" / "[Bridge]" are part tags, not chords: only a bracketed real chord means ChordPro)
  if (/\{\s*(start_of_|so[cvb]?\b)/.test(raw) || [...raw.matchAll(/\[([^\]\s]+)\]/g)].some((m) => isChord(m[1]))) {
    const t = raw.match(/\{\s*(?:title|t)\s*:\s*(.*?)\s*\}/)?.[1];
    const a = raw.match(/\{\s*(?:artist|subtitle|st)\s*:\s*(.*?)\s*\}/)?.[1];
    const sections = parseSections(raw);
    return { title: t, artist: a, key: detectKey(sections), content: serialize(sections) };
  }

  // First non-empty line "Title - Artist" (not a chord or header line).
  const first = lines.findIndex((l) => l.trim());
  if (first >= 0) {
    const l = lines[first].trim();
    const parts = l.split(/\s+[-–—|]\s+/);
    if (parts.length === 2 && !isMelodyRow(l) && !chordTokens(l) && !HEADER_RE.test(l)) {
      [title, artist] = parts;
      lines.splice(first, 1);
    }
  }

  const hasHeaders = lines.some((l) => (HEADER_RE.test(l) || BRACKET_TAG.test(l)) && !chordTokens(l));
  const sections: Section[] = [];
  let cur: Section | null = null;
  let verseN = 0;
  const open = (label: string) => {
    cur = { id: "s" + sections.length, label, type: typeOfLabel(label), lines: [] };
    sections.push(cur);
  };
  const push = (l: Line) => {
    if (!cur) open(!hasHeaders ? `Verse ${++verseN}` : l.text.trim() && !l.melody ? "Verse" : "Intro"); // before the first tag: sung lines are a verse
    cur!.lines.push(l);
  };

  // "(4x)", "}4x", "-->x8" at the end of a number row repeat it
  const melodyRow = (l: string) => {
    const rep = l.match(REPEAT);
    const text = rep && rep.index! > 0 && isMelodyRow(l.slice(0, rep.index)) ? l.slice(0, rep.index).replace(/\s*(?:-+>|\})\s*$/, "") : l;
    return isMelodyRow(text) ? { text: text.replace(/[{}]/g, "").trim(), repeat: text === l ? undefined : Number(rep![1] ?? rep![2]) } : null;
  };
  const indent = (l: string) => l.length - l.trimStart().length;

  for (let i = 0; i < lines.length; i++) {
    const line = RULE_ROW.test(lines[i]) ? "" : lines[i];
    const tag = !chordTokens(line) && line.match(BRACKET_TAG);
    if (tag) {
      open(noBrackets(tag[1]).replace(/\s+/g, " ")); // "[ Chorus (Overtone) ]", "[ Verse [English] ]": label as written
      continue;
    }
    const header = !chordTokens(line) && line.match(HEADER_RE);
    if (header) {
      open(prettyLabel(header[1], header[2]));
      const rest = header[3].trim();
      if (rest) {
        const ch = chordTokens(rest);
        push(ch ? { text: "", chords: ch.map((c, k) => ({ at: k, name: c.name })) } : { text: rest, chords: [] });
      }
      continue;
    }
    if (!line.trim()) {
      if (!hasHeaders && cur && (cur as Section).lines.length) cur = null; // blank line = new stanza
      else if (cur && (cur as Section).lines.length) push({ text: "", chords: [] });
      continue;
    }
    const ch = chordTokens(line);
    const mel = !ch && melodyRow(line);
    if (mel) {
      push({ text: mel.text, chords: [], melody: true, ...(mel.repeat ? { repeat: mel.repeat } : {}) });
      continue;
    }
    if (!ch) {
      push({ text: noBrackets(line.replace(/\s+$/, "")), chords: [] });
      continue;
    }
    const next = lines[i + 1];
    const nextMelody = next !== undefined && !chordTokens(next) && !!melodyRow(next);
    if (next !== undefined && next.trim() && !nextMelody && !isRule(next) && !chordTokens(next) && !(HEADER_RE.test(next) && !chordTokens(next))) {
      // merge chord line with lyric line below it, by column
      const lastAt = ch.at(-1)!.at;
      const text = noBrackets(next.replace(/\s+$/, ""));
      const rep = repeatOf(line);
      push({ text: lastAt > text.length ? text.padEnd(lastAt, " ") : text, chords: ch, ...(rep ? { repeat: rep } : {}) });
      i++;
    } else {
      const rep = repeatOf(line);
      // next to a number row the chords keep their columns, so each sits at its beat
      const beside = i > 0 && !chordTokens(lines[i - 1]) && melodyRow(lines[i - 1]) ? lines[i - 1] : nextMelody ? next : null;
      push({ text: "", chords: ch.map((c, k) => ({ at: beside === null ? k : Math.max(0, c.at - indent(beside)), name: c.name })), ...(rep ? { repeat: rep } : {}) });
    }
  }
  for (const s of sections) while (s.lines.length && !s.lines.at(-1)!.text && !s.lines.at(-1)!.chords.length) s.lines.pop();
  const clean = sections.filter((s) => s.lines.length);
  return { title, artist, key: detectKey(clean), content: serialize(clean) };
}

// Diatonic chords for a key, for chord autocomplete.
export function diatonic(key: string) {
  const m = key.match(/^([A-G][#b]?)(m?)$/);
  if (!m) return [];
  const minor = !!m[2];
  const steps = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  const quals = minor ? ["m", "dim", "", "m", "m", "", ""] : ["", "m", "m", "", "", "m", "dim"];
  const flats = FLAT_KEYS.has(key) || m[1].includes("b");
  return steps.map((s, i) => shiftNote(m[1], s, flats) + quals[i]);
}

// Syllables, Indonesian rules (good enough for English): one consonant between vowels starts the next
// syllable (ka-sih), of two the second does (ber-te-ri-ma); ng, ny, sy, kh count as one consonant
// (nya-nyi, me-ngang-kat); ai, au, oi, ei stay one vowel (pu-lau), other vowel pairs split (di-a).
const VOWEL = /[aeiouàáâäèéêëìíîïòóôöùúûü]/i;
const DIPHTHONG = /^(ai|au|oi|ei)$/i;
const DIGRAPH = /^(ng|ny|sy|kh)/i;
export function syllables(word: string): { at: number; s: string }[] {
  // vowel nuclei: [start, end), a run of vowels split where it is not a diphthong
  const nuclei: [number, number][] = [];
  for (let i = 0; i < word.length; ) {
    if (!VOWEL.test(word[i])) { i++; continue; }
    let j = i + 1;
    if (j < word.length && VOWEL.test(word[j]) && DIPHTHONG.test(word.slice(i, j + 1))) j++;
    nuclei.push([i, j]);
    i = j;
  }
  if (nuclei.length < 2) return [{ at: 0, s: word }];
  const starts = [0];
  for (let n = 1; n < nuclei.length; n++) {
    const from = nuclei[n - 1][1], to = nuclei[n][0];
    // consonant units between the two vowels (digraphs as one), skipping non-letters like ' or -
    const units: number[] = [];
    for (let i = from; i < to; ) {
      if (!/\p{L}/u.test(word[i])) { i++; continue; }
      units.push(i);
      i += DIGRAPH.test(word.slice(i, to)) ? 2 : 1;
    }
    starts.push(units.length === 0 ? to : units.length === 1 ? units[0] : units[1]);
  }
  return starts.map((at, k) => ({ at, s: word.slice(at, starts[k + 1]) }));
}

// ---------- chords-over-lyrics rows (the visual line editor) ----------
/** A line as two monospace rows: chord names placed over the character they sit on. */
export function toChordRow(l: Line): { chords: string; text: string } {
  let row = "";
  for (const c of [...l.chords].sort((a, b) => a.at - b.at)) {
    const at = Math.max(c.at, row.length ? row.length + 1 : 0); // keep a space between neighbours
    row = row.padEnd(at, " ") + c.name;
  }
  return { chords: row, text: l.text };
}

/** Back from two rows: every chord name in the top row sits on the character below its first letter. */
export function fromChordRow(chords: string, text: string): Line {
  const out: ChordAt[] = [];
  chords.replace(/\S+/g, (name, at: number) => {
    if (isChord(name)) out.push({ at, name });
    return name;
  });
  return { text: text.replace(/\s+$/, ""), chords: out };
}

export type LinePiece = { at: number; s: string };
/**
 * Click targets for a lyric line: each word as syllables, also cut wherever a chord sits mid-syllable
 * (chords typed in the two-row editor can land on any letter); chords over a space get their own slot,
 * chords past the end of the text come back separately.
 */
export function lineSlots(l: Line): { items: ({ word: LinePiece[] } | { space: number })[]; after: number[] } {
  const cuts = l.chords.map((c) => c.at).filter((at) => at < l.text.length);
  const items: ({ word: LinePiece[]; at: number } | { space: number; at: number })[] = [];
  for (const m of l.text.matchAll(/\S+/g)) {
    let pieces = syllables(m[0]).map((x) => ({ at: m.index! + x.at, s: x.s }));
    for (const p of cuts) {
      const i = pieces.findIndex((x) => x.at < p && p < x.at + x.s.length);
      if (i >= 0) pieces = [...pieces.slice(0, i), { at: pieces[i].at, s: pieces[i].s.slice(0, p - pieces[i].at) }, { at: p, s: pieces[i].s.slice(p - pieces[i].at) }, ...pieces.slice(i + 1)];
    }
    items.push({ word: pieces, at: m.index! });
  }
  for (const p of cuts) if (/\s/.test(l.text[p])) items.push({ space: p, at: p });
  items.sort((a, b) => a.at - b.at);
  return { items: items.map((x) => ("word" in x ? { word: x.word } : { space: x.space })), after: l.chords.map((c) => c.at).filter((at) => at >= l.text.length) };
}

// ---------- medley: which parts of a song to play ----------
export type Preset = "full" | "chorus" | "vpc";
export const PRESETS: { id: Preset; label: string }[] = [
  { id: "full", label: "Full" },
  { id: "chorus", label: "Chorus saja" },
  { id: "vpc", label: "Verse → Pre-Chorus → Chorus" },
];
/** Section ids for a preset: everything, the chorus(es), or the first verse + pre-chorus + chorus. */
export function presetOrder(sections: Section[], preset: Preset): string[] {
  const all = sections.map((s) => s.id);
  if (preset === "full") return all;
  if (preset === "chorus") {
    const ch = sections.filter((s) => s.type === "chorus");
    return ch.length ? [ch[0].id] : all;
  }
  const first = (t: SectionType) => sections.find((s) => s.type === t)?.id;
  const ids = [first("verse"), first("prechorus"), first("chorus")].filter((x): x is string => !!x);
  return ids.length ? ids : all;
}
/** Which preset an order is, if any ("custom" otherwise). */
export const presetOf = (sections: Section[], order: string[]): Preset | "custom" =>
  PRESETS.find((p) => presetOrder(sections, p.id).join() === order.join())?.id ?? "custom";

// ---------- hymns: later verses sung to the first verse's chords ----------
/** Each syllable of a line as [start, end) character positions; dashes and other non-letters are not syllables. */
function syllableSpans(text: string) {
  return [...text.matchAll(/\S+/g)]
    .filter((m) => /\p{L}/u.test(m[0]))
    .flatMap((m) => syllables(m[0]).map((x) => [m.index! + x.at, m.index! + x.at + x.s.length] as const));
}

/**
 * The chords of one line put on another line with the same tune: each chord goes to the syllable with
 * the same number; a chord in the gap after a syllable goes to the gap after the same syllable; a chord
 * past the end stays past the end. null when the lines differ by more than `slack` syllables.
 */
export function copyChordsBySyllable(from: Line, to: Line, slack = 1): Line | null {
  if (!from.chords.length) return to;
  const a = syllableSpans(from.text), b = syllableSpans(to.text);
  if (!a.length || !b.length || Math.abs(a.length - b.length) > slack) return null;
  // a syllable more or less sits somewhere mid-line: the first half counts from the start, the second
  // half from the end, so the closing chords stay on the closing syllables; never two on one syllable
  const target = (i: number) => Math.max(0, Math.min(b.length - 1, i < a.length / 2 ? i : i - (a.length - b.length)));
  let prev = -1, prevSrc = -1;
  const chords = from.chords.map((c) => {
    if (c.at >= from.text.length || c.at >= a.at(-1)![1]) return { ...c, at: Math.max(to.text.length, b.at(-1)![1]) + Math.max(0, c.at - Math.max(from.text.length, a.at(-1)![1])) };
    let i = 0;
    while (i + 1 < a.length && a[i + 1][0] <= c.at) i++; // last syllable starting at or before the chord
    let j = target(i);
    if (i > prevSrc && j <= prev && prev + 1 < b.length) j = prev + 1; // a later syllable keeps a later place
    prev = j;
    prevSrc = i;
    if (c.at < a[i][1]) return { ...c, at: b[j][0] }; // on the syllable
    const next = b[j + 1]?.[0] ?? Infinity; // in the gap after it
    return { ...c, at: Math.min(b[j][1] + 1, next - 1 >= b[j][1] ? next - 1 : b[j][1]) };
  });
  return { ...to, chords };
}

/**
 * Verses with lyrics but no chords get the chords of the nearest earlier verse that has them (same
 * number of lines, every line about the same length). Returns the sections and how many verses were filled.
 */
export function fillVerseChords(sections: Section[], slack = 1): { sections: Section[]; filled: number } {
  let filled = 0;
  const hasChords = (s: Section) => s.lines.some((l) => l.chords.length);
  const out = sections.map((s, i) => {
    if (s.type !== "verse" || hasChords(s) || !s.lines.some((l) => l.text.trim())) return s;
    const model = sections.slice(0, i).reverse().find((m) => m.type === "verse" && hasChords(m));
    const lyricLines = (x: Section) => x.lines.filter((l) => !l.melody && (l.text.trim() || l.chords.length));
    if (!model || lyricLines(model).length !== lyricLines(s).length) return s;
    const src = lyricLines(model);
    let k = 0;
    const lines = s.lines.map((l) => (l.melody || !(l.text.trim() || l.chords.length) ? l : copyChordsBySyllable(src[k++], l, slack)));
    if (lines.some((l) => l === null)) return s;
    filled++;
    return { ...s, lines: lines as Line[] };
  });
  return { sections: out, filled };
}
