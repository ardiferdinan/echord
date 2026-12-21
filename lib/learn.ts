// Echord Learn: units and lessons. Names in English, the teaching in Indonesian, written for modern band and
// worship players. Topics follow musictheory.net's lessons (CC BY 4.0), minus the classical ones (staff and
// clefs, Neapolitan chords, classical analyses); the text and pictures here are our own.
import {
  CHROMATIC, CIRCLE, accidentals, choice, chordNotes, enharmonic, pick, relativeMinor, rising, scaleNotes, shuffle, type Question,
} from "./theory";
import type { Drum } from "./sound";
import type { InstrumentId } from "./anatomy";
import { CHORD, type SongQuery } from "./examples";
import { bandSkills, chordsInKey, instruments, intervals, progressions, rhythm } from "./lessons-more";

/** Interactive picture shown with a step. */
export type Widget =
  | { type: "keyboard"; notes: string[]; labels?: string[]; octave?: number }
  | { type: "scale"; tonic: string; scale: "major" | "minor"; tonics?: string[]; degrees?: boolean }
  | { type: "circle" }
  | { type: "builder"; root?: string; qualities: string[]; roots?: boolean }
  | { type: "inversions"; chord: string }
  | { type: "rhythm"; meter: "4/4" | "3/4" | "6/8"; sub?: 1 | 2 | 4; rows: { label: string; voice: Drum; pattern: string }[]; editable?: boolean; bpm?: number; click?: boolean }
  | { type: "durations"; set: "basic" | "dotted" }
  | { type: "interval"; only?: string[]; start?: string; invert?: boolean }
  | { type: "diatonic"; tonic?: string; minor?: boolean; labels?: "roman" | "number" }
  | { type: "progression"; tonic?: string; options: { label: string; degrees: number[]; note?: string }[] }
  | { type: "voicing"; chord: string }
  | { type: "capo" }
  | { type: "transpose"; chords: string[]; from: string }
  | { type: "sheet" }
  | { type: "anatomy"; instrument: InstrumentId; focus?: string };

/** `songs`: catalog songs that use what the step teaches, shown under it as examples. */
export type Step = { title: string; body: string[]; widget?: Widget; songs?: SongQuery };
export type Lesson = { id: string; title: string; blurb: string; steps: Step[]; quiz: () => Question[] };
export type Art = "scales" | "chords" | "rhythm" | "intervals" | "keys" | "progressions" | "modern" | "instruments";
export type Unit = { id: string; title: string; blurb: string; color: string; art: Art; lessons: Lesson[] };

const sharpsFlats = (k: string) => {
  const a = accidentals(k);
  return a === 0 ? "Tanpa kres/mol" : a > 0 ? `${a} kres (#)` : `${-a} mol (b)`;
};
const MAJORS = ["C", "G", "D", "A", "E", "F", "Bb", "Eb"];
const ORD = ["", "pertama", "kedua", "ketiga", "keempat", "kelima", "keenam", "ketujuh"];

const scales: Unit = {
  id: "scales-keys",
  title: "Scales & Keys",
  blurb: "Dari 12 nada sampai kunci lagu: dasar untuk transpose, melodi dan chord angka.",
  color: "#1f8a5b",
  art: "scales",
  lessons: [
    {
      id: "half-whole-steps",
      title: "Half & Whole Steps",
      blurb: "12 nada, jarak setengah dan satu nada, kres dan mol.",
      steps: [
        {
          title: "12 nada, lalu berulang",
          body: [
            "Musik modern memakai **12 nada** yang terus berulang: C, C#, D, D#, E, F, F#, G, G#, A, A#, B, lalu kembali ke C, satu oktaf lebih tinggi.",
            "Di piano, 12 nada itu adalah 7 tuts putih dan 5 tuts hitam. Di gitar, setiap fret adalah satu nada berikutnya.",
          ],
          widget: { type: "keyboard", notes: ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"], labels: ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] },
        },
        {
          title: "Half step = 1 fret",
          body: [
            "Jarak antara dua nada yang bersebelahan disebut **half step** (setengah nada). Di gitar itu **1 fret**, di piano tuts tepat di sebelahnya, termasuk tuts hitam.",
            "E ke F dan B ke C tidak punya tuts hitam di antaranya. Jaraknya hanya half step.",
          ],
          widget: { type: "keyboard", notes: ["E", "F", "B", "C"], labels: ["E", "F", "B", "C"] },
        },
        {
          title: "Whole step = 2 fret",
          body: ["**Whole step** (satu nada penuh) sama dengan dua half step, atau **2 fret**. Contohnya C ke D, D ke E, F ke G.", "Ketuk tuts untuk mendengar jaraknya."],
          widget: { type: "keyboard", notes: ["C", "D", "F", "G"], labels: ["C", "D", "F", "G"] },
        },
        {
          title: "Kres (#) dan mol (b)",
          body: [
            "**#** (kres) menaikkan nada setengah. **b** (mol) menurunkannya setengah.",
            "Tuts hitam antara C dan D bisa disebut **C#** atau **Db**. Bunyinya sama, hanya namanya beda. Karena itu lembar chord kadang menulis A# dan kadang Bb untuk chord yang sama.",
          ],
          widget: { type: "keyboard", notes: ["C#", "Eb", "F#", "Ab", "Bb"], labels: ["C#/Db", "D#/Eb", "F#/Gb", "G#/Ab", "A#/Bb"] },
        },
      ],
      quiz: () => {
        const qs: Question[] = [];
        for (let i = 0; i < 2; i++) {
          const a = pick(CHROMATIC);
          const d = pick([1, 2, 3]);
          const b = CHROMATIC[(CHROMATIC.indexOf(a) + d) % 12];
          const ans = d === 1 ? "Half step (1 fret)" : d === 2 ? "Whole step (2 fret)" : "Lebih dari itu";
          qs.push(choice(`Jarak dari ${a} naik ke ${b}?`, ans, ["Half step (1 fret)", "Whole step (2 fret)", "Lebih dari itu"], { notes: rising([a, b]) }));
        }
        const e = pick(["E", "B"]);
        qs.push(choice(`Nada setengah di atas ${e}?`, e === "E" ? "F" : "C", e === "E" ? ["E#", "F#", "D#"] : ["B#", "C#", "A#"]));
        const black = pick(["C#", "Eb", "F#", "Ab", "Bb"]);
        qs.push(choice(`Nama lain dari ${black}?`, enharmonic(black), shuffle(CHROMATIC).filter((x) => x !== black).slice(0, 5)));
        return shuffle(qs);
      },
    },
    {
      id: "major-scale",
      title: "The Major Scale",
      blurb: "Pola W W H W W W H, dari nada mana pun.",
      steps: [
        {
          title: "Pola W W H W W W H",
          body: [
            "Tangga nada mayor adalah 7 nada dengan pola jarak **W W H W W W H** (whole, whole, half, whole, whole, whole, half).",
            "Mulai dari nada apa pun, ikuti pola ini, dan kamu dapat tangga nada mayor. Ketuk ▶ untuk mendengarnya.",
          ],
          widget: { type: "scale", tonic: "C", scale: "major" },
        },
        {
          title: "Do re mi fa sol la si do",
          body: ["Kamu sudah hafal bunyinya: **do re mi fa sol la si do**. Tangga nada C mayor adalah semua tuts putih dari C sampai C."],
          widget: { type: "scale", tonic: "C", scale: "major", degrees: true },
        },
        {
          title: "Pindah nada dasar",
          songs: { label: "Lagu di kunci G", keys: ["G"] },
          body: [
            "Ganti nada dasarnya. Polanya tetap sama, tapi muncul kres atau mol supaya jaraknya pas.",
            "G mayor butuh F#, D mayor butuh F# dan C#. Itulah tanda kres dan mol sebuah kunci.",
          ],
          widget: { type: "scale", tonic: "G", scale: "major", tonics: MAJORS },
        },
        {
          title: "Kenapa penting",
          body: [
            "Hampir semua lagu pop dan worship memakai nada dari satu tangga nada mayor. Lagu di kunci G mengambil melodi dan chord-nya dari **G A B C D E F#**.",
            "Begitu kamu tahu tangga nadanya, kamu tahu nada mana yang aman untuk improvisasi, isian, atau harmoni vokal.",
          ],
        },
      ],
      quiz: () => {
        const qs: Question[] = [];
        for (let i = 0; i < 2; i++) {
          const k = pick(MAJORS);
          const d = pick([2, 3, 4, 5, 6, 7]);
          const notes = scaleNotes(k);
          qs.push(choice(`Nada ${ORD[d]} di tangga nada ${k} mayor?`, notes[d - 1], [...CHROMATIC, ...notes]));
        }
        const k = pick(MAJORS.filter((x) => x !== "C"));
        qs.push(choice(`Tangga nada ${k} mayor punya…`, sharpsFlats(k), ["Tanpa kres/mol", "1 kres (#)", "2 kres (#)", "3 kres (#)", "1 mol (b)", "2 mol (b)", "3 mol (b)"]));
        qs.push(choice("Pola jarak tangga nada mayor?", "W W H W W W H", ["W H W W H W W", "W W W H W W H", "H W W W H W W"]));
        return shuffle(qs);
      },
    },
    {
      id: "minor-scale",
      title: "The Minor Scale",
      blurb: "Pola W H W W H W W dan minor relatif.",
      steps: [
        {
          title: "Pola W H W W H W W",
          body: ["Tangga nada minor (natural minor) memakai pola **W H W W H W W**. Hasilnya terdengar lebih gelap atau sendu."],
          widget: { type: "scale", tonic: "A", scale: "minor" },
        },
        {
          title: "Minor relatif: satu keluarga",
          body: [
            "Setiap kunci mayor punya **minor relatif** dengan nada yang sama persis. C mayor dan A minor sama-sama memakai tuts putih saja.",
            "Cara cepat mencarinya: turun **3 half step** dari nada dasar mayor. C ke A, G ke E, D ke B.",
          ],
          widget: { type: "scale", tonic: "E", scale: "minor", tonics: ["A", "E", "B", "D", "G", "C", "F#"] },
        },
        {
          title: "Di lembar chord",
          songs: { label: "Lagu di kunci minor", minor: true },
          body: [
            "Kunci minor ditulis dengan **m**: Am, Em, Bm. Lagu di kunci Am biasanya dimulai dan berakhir di chord Am.",
            "Di lagu minor sering muncul chord **E** (bukan Em) sebelum kembali ke Am. Itu datang dari minor harmonik, yang menaikkan nada ketujuh. Kita bahas di unit Progressions.",
          ],
        },
      ],
      quiz: () => {
        const qs: Question[] = [];
        for (let i = 0; i < 2; i++) {
          const k = pick(["C", "G", "D", "A", "F", "Bb"]);
          qs.push(choice(`Minor relatif dari ${k} mayor?`, `${relativeMinor(k)}m`, CHROMATIC.map((x) => `${x}m`)));
        }
        const k = pick(["A", "E", "B", "D", "G"]);
        qs.push(choice(`Nada ketiga di tangga nada ${k} minor?`, scaleNotes(k, "minor")[2], [...CHROMATIC, ...scaleNotes(k)]));
        qs.push(choice("Pola jarak tangga nada minor?", "W H W W H W W", ["W W H W W W H", "W H W H W H W", "H W W H W W W"]));
        return shuffle(qs);
      },
    },
    {
      id: "scale-degrees",
      title: "Scale Degrees",
      blurb: "Nomor 1–7: dasar chord angka dan not angka.",
      steps: [
        {
          title: "Nomor untuk setiap nada",
          body: ["Daripada menyebut nama nada, musisi memberi **nomor 1 sampai 7** pada nada tangga nada. Di kunci C: C = 1, D = 2, E = 3, sampai B = 7."],
          widget: { type: "scale", tonic: "C", scale: "major", degrees: true },
        },
        {
          title: "Nomornya ikut pindah kunci",
          body: [
            "Kalau lagu dipindah ke kunci D, nadanya berubah (D E F# G A B C#), tapi nomornya tetap 1 sampai 7.",
            "Inilah dasar **chord angka** (tombol 123) di Echord: progresi 1-5-6-4 sama di kunci apa pun.",
          ],
          widget: { type: "scale", tonic: "D", scale: "major", degrees: true, tonics: MAJORS },
        },
        {
          title: "Not angka",
          body: ["Not angka di buku lagu memakai nomor yang sama: **1 = do** = nada dasar kunci lagu.", "Titik di bawah angka berarti satu oktaf lebih rendah, titik di atas berarti lebih tinggi."],
        },
      ],
      quiz: () => {
        const qs: Question[] = [];
        for (let i = 0; i < 2; i++) {
          const k = pick(MAJORS);
          const d = pick([2, 3, 4, 5, 6, 7]);
          qs.push(choice(`Di kunci ${k}, nada ${scaleNotes(k)[d - 1]} adalah nomor…`, String(d), ["1", "2", "3", "4", "5", "6", "7"]));
        }
        const k = pick(MAJORS);
        qs.push(choice(`Nomor 5 di kunci ${k}?`, scaleNotes(k)[4], [...CHROMATIC, ...scaleNotes(k)]));
        qs.push(choice("Di not angka, 1 adalah…", "Nada dasar kunci lagu (do)", ["Selalu nada C", "Nada tertinggi", "Chord pertama lagu"]));
        return shuffle(qs);
      },
    },
    {
      id: "keys-circle",
      title: "Keys & the Circle of Fifths",
      blurb: "Kunci lagu, kres dan mol, dan peta 12 kunci.",
      steps: [
        {
          title: "Kunci lagu",
          songs: { label: "Lagu di kunci D", keys: ["D"] },
          body: [
            "**Kunci** (key) lagu adalah tangga nada yang jadi rumah lagu itu. Lagu di kunci G biasanya dimulai dan berakhir di chord G, dan memakai nada G mayor.",
            "Di Echord, kunci ditulis di setiap lagu (misalnya **Kunci D**), dan transpose mengubahnya.",
          ],
          widget: { type: "scale", tonic: "G", scale: "major" },
        },
        {
          title: "Lingkaran kuint",
          body: [
            "Susun 12 kunci dengan jarak 5 nada (C, G, D, A, …). Setiap langkah searah jarum jam menambah **satu kres**. Berlawanan arah menambah **satu mol**.",
            "Ketuk kunci mana saja di lingkaran.",
          ],
          widget: { type: "circle" },
        },
        {
          title: "Tetangga di lingkaran",
          body: [
            "Kunci yang bersebelahan hanya berbeda satu nada, jadi terdengar dekat. Chord dari kunci sebelah sering dipinjam dalam lagu.",
            "Lingkaran bagian dalam adalah minor relatif dari setiap kunci.",
          ],
          widget: { type: "circle" },
        },
      ],
      quiz: () => {
        const qs: Question[] = [];
        const k = pick(CIRCLE.slice(1, 6));
        qs.push(choice(`Berapa kres di kunci ${k}?`, String(accidentals(k)), ["1", "2", "3", "4", "5"]));
        const f = pick(["F", "Bb", "Eb", "Ab"]);
        qs.push(choice(`Kunci dengan ${-accidentals(f)} mol?`, f, ["F", "Bb", "Eb", "Ab", "Db"]));
        const c = Math.floor(Math.random() * 11);
        qs.push(choice(`Satu langkah searah jarum jam dari ${CIRCLE[c]}?`, CIRCLE[c + 1], CIRCLE));
        const r = pick(["C", "G", "D", "F"]);
        qs.push(choice(`Di lingkaran bagian dalam, pasangan ${r} adalah…`, `${relativeMinor(r)}m`, CHROMATIC.map((x) => `${x}m`)));
        return shuffle(qs);
      },
    },
  ],
};

const TRIADS = ["", "m", "dim", "aug"];
const ROOTS = ["C", "D", "E", "F", "G", "A", "Bb", "Eb"];
/** "Which notes are in X?" with chords of the same root as wrong answers. */
const notesOf = (root: string, q: string, others: string[]) =>
  choice(`Nada apa saja di chord ${root}${q}?`, chordNotes(root + q).join(" "), others.map((o) => chordNotes(root + o).join(" ")), { notes: rising(chordNotes(root + q)) });
const whichChord = (root: string, q: string, others: string[]) =>
  choice(`Chord apa ini: ${chordNotes(root + q).join(" ")}?`, root + q, [...others.map((o) => root + o), ...CHROMATIC.map((x) => x + q)], { notes: rising(chordNotes(root + q)) });

const chords: Unit = {
  id: "chords",
  title: "Chords",
  blurb: "Membangun chord dari nol: triad, chord 7, slash chord, sus dan add.",
  color: "#7c4dbd",
  art: "chords",
  lessons: [
    {
      id: "triads",
      title: "Major & Minor Triads",
      blurb: "Nada 1, 3 dan 5. Satu nada yang membedakan mayor dan minor.",
      steps: [
        {
          title: "Chord adalah tumpukan nada",
          body: ["Chord adalah **3 nada atau lebih** yang dibunyikan bersama. Chord paling dasar, **triad**, memakai nada 1, 3 dan 5 dari sebuah tangga nada."],
          widget: { type: "builder", root: "C", qualities: [""] },
        },
        {
          title: "Mayor: 4 + 3",
          body: ["Chord **mayor**: dari nada dasar naik **4 half step**, lalu naik **3 half step** lagi. C mayor = C E G. Bunyinya cerah."],
          widget: { type: "builder", root: "G", qualities: [""], roots: true },
        },
        {
          title: "Minor: 3 + 4",
          body: ["Chord **minor** menurunkan nada tengahnya setengah: **3 + 4** half step. C minor = C Eb G, ditulis **Cm**. Bunyinya lebih sendu."],
          widget: { type: "builder", root: "C", qualities: ["", "m"] },
        },
        {
          title: "Coba sendiri",
          body: ["Pilih nada dasar mana saja dan bandingkan mayor dengan minor. Hanya satu nada yang berubah, tapi rasanya beda sekali."],
          widget: { type: "builder", root: "A", qualities: ["", "m"], roots: true },
        },
      ],
      quiz: () =>
        shuffle([
          notesOf(pick(ROOTS), "", ["m", "dim", "aug"]),
          notesOf(pick(ROOTS), "m", ["", "dim", "aug"]),
          whichChord(pick(["A", "D", "E"]), "m", [""]),
          choice("Rumus chord mayor (half step)?", "4 + 3", ["3 + 4", "3 + 3", "4 + 4"]),
        ]),
    },
    {
      id: "dim-aug",
      title: "Diminished & Augmented",
      blurb: "Dua triad lain yang memberi rasa tegang.",
      steps: [
        {
          title: "Diminished: 3 + 3",
          songs: { label: "Lagu dengan chord dim", content: CHORD.dim },
          body: ["**Diminished (dim)** adalah dua ters minor: 3 + 3 half step. Bdim = B D F.", "Bunyinya tegang dan sering dipakai sebagai chord jembatan (passing chord), misalnya C – C#dim – Dm."],
          widget: { type: "builder", root: "B", qualities: ["dim"], roots: true },
        },
        {
          title: "Augmented: 4 + 4",
          songs: { label: "Lagu dengan chord aug", content: CHORD.aug },
          body: ["**Augmented (aug, +)** adalah dua ters mayor: 4 + 4. Caug = C E G#.", "Terdengar mengambang, dan biasanya muncul sesaat sebelum pindah ke chord berikutnya."],
          widget: { type: "builder", root: "C", qualities: ["aug"], roots: true },
        },
        {
          title: "Empat jenis triad",
          body: ["Mayor, minor, diminished, augmented. Bandingkan keempatnya dari nada dasar yang sama."],
          widget: { type: "builder", root: "C", qualities: TRIADS, roots: true },
        },
      ],
      quiz: () =>
        shuffle([
          notesOf(pick(["C", "D", "G"]), "dim", ["", "m", "aug"]),
          notesOf(pick(["C", "F", "G"]), "aug", ["", "m", "dim"]),
          choice("Rumus diminished (half step)?", "3 + 3", ["4 + 3", "3 + 4", "4 + 4"]),
          choice("Chord yang terdengar mengambang?", "Augmented", ["Mayor", "Minor", "Diminished"]),
        ]),
    },
    {
      id: "seventh-chords",
      title: "Seventh Chords",
      blurb: "maj7, 7 dan m7: warna khas pop dan worship.",
      steps: [
        {
          title: "Tambah nada ketujuh",
          body: ["Tumpuk satu ters lagi di atas triad dan kamu dapat **chord 7** dengan 4 nada. Tiga yang paling sering dipakai: **maj7**, **7** dan **m7**."],
          widget: { type: "builder", root: "C", qualities: ["maj7", "7", "m7"], roots: true },
        },
        {
          title: "maj7",
          songs: { label: "Lagu dengan chord maj7", content: CHORD.maj7 },
          body: ["**Cmaj7** = C E G B. Lembut dan terasa mewah, khas lagu yang tenang. Di gitar sering dimainkan sebagai pengganti chord mayor biasa."],
          widget: { type: "builder", root: "F", qualities: ["maj7", ""] },
        },
        {
          title: "7 (dominan)",
          songs: { label: "Lagu dengan chord 7 dominan", content: CHORD.dom7 },
          body: ["**C7** = C E G Bb. Nada ketujuhnya diturunkan setengah.", "Chord ini terdengar ingin pulang, dan biasanya disusul chord yang lima nada di bawahnya: C7 ke F, G7 ke C, D7 ke G."],
          widget: { type: "builder", root: "G", qualities: ["7", ""] },
        },
        {
          title: "m7",
          songs: { label: "Lagu dengan chord m7", content: CHORD.m7 },
          body: ["**Am7** = A C E G. Minor yang lebih lembut. Am7, Em7 dan Bm7 sering menggantikan Am, Em dan Bm biasa."],
          widget: { type: "builder", root: "A", qualities: ["m7", "m"], roots: true },
        },
      ],
      quiz: () =>
        shuffle([
          notesOf(pick(["C", "F", "G"]), "maj7", ["7", "m7", ""]),
          notesOf(pick(["G", "D", "A"]), "7", ["maj7", "m7", "m"]),
          whichChord(pick(["A", "E", "D"]), "m7", ["m", "7", "maj7"]),
          choice("G7 paling sering disusul chord…", "C", ["D", "Em", "G"]),
        ]),
    },
    {
      id: "inversions-slash",
      title: "Inversions & Slash Chords",
      blurb: "C/E, D/F#: membaca dan memakai slash chord.",
      steps: [
        {
          title: "Bass boleh berganti",
          body: ["Chord C tetap C walau urutan nadanya diubah. Kalau nada paling rendah bukan C, itu disebut **inversi**."],
          widget: { type: "inversions", chord: "C" },
        },
        {
          title: "Slash chord",
          body: [
            "Di lembar chord, inversi ditulis dengan garis miring: **C/E** artinya chord C dengan bass E.",
            "Nada di belakang garis adalah nada yang dimainkan bassist atau tangan kiri piano.",
          ],
          widget: { type: "inversions", chord: "G" },
        },
        {
          title: "Kenapa dipakai",
          songs: { label: "Lagu dengan D – D/F# – G", content: "\\[D\\][^\\[]*\\[D/F#\\][^\\[]*\\[G\\]" },
          body: [
            "Slash chord membuat bass berjalan mulus. **C – G/B – Am**: bass-nya turun C, B, A.",
            "Pola yang sangat sering muncul di lagu worship: **D – D/F# – G**. Bass naik D, F#, G.",
          ],
          widget: { type: "inversions", chord: "D" },
        },
      ],
      quiz: () => {
        const [r, b] = pick([["G", "B"], ["C", "E"], ["D", "F#"], ["A", "C#"], ["F", "A"]]);
        return shuffle([
          choice(`Nada bass dari ${r}/${b}?`, b, [r, ...chordNotes(r), ...CHROMATIC]),
          choice(`${r}/${b} adalah chord…`, `${r} dengan bass ${b}`, [`${b} dengan bass ${r}`, `${r} dan ${b} bergantian`, `${b}m`]),
          choice("Inversi pertama chord Am, nada terendahnya?", "C", ["A", "E", "G"]),
          choice("Bass berjalan C, B, A cocok dengan…", "C – G/B – Am", ["C – G – Am", "C – Em – Am", "C – G/D – Am"]),
        ]);
      },
    },
    {
      id: "sus-add",
      title: "Sus & Add Chords",
      blurb: "sus2, sus4 dan add9: warna gitar akustik dan keys.",
      steps: [
        {
          title: "sus4",
          songs: { label: "Lagu dengan chord sus4", content: CHORD.sus4 },
          body: ["**sus** berarti *suspended*: nada ketiga diganti. **Csus4** = C F G, nada 3 diganti 4.", "Terdengar menggantung, lalu biasanya kembali ke C."],
          widget: { type: "builder", root: "C", qualities: ["sus4", ""], roots: true },
        },
        {
          title: "sus2",
          songs: { label: "Lagu dengan chord sus2", content: CHORD.sus2 },
          body: ["**Csus2** = C D G, nada 3 diganti 2. Terang dan terbuka, sangat umum di gitar akustik dan pad keys worship."],
          widget: { type: "builder", root: "D", qualities: ["sus2", ""], roots: true },
        },
        {
          title: "add9",
          songs: { label: "Lagu dengan chord add9", content: CHORD.add9 },
          body: ["**Cadd9** = C E G + D. Bedanya dengan sus2: nada ketiga **tetap ada**, lalu nada 9 (nada 2 satu oktaf di atas) ditambahkan."],
          widget: { type: "builder", root: "C", qualities: ["add9", "sus2"], roots: true },
        },
      ],
      quiz: () =>
        shuffle([
          notesOf(pick(["C", "D", "G"]), "sus4", ["sus2", "", "add9"]),
          notesOf(pick(["C", "D", "A"]), "sus2", ["sus4", "", "m"]),
          choice("Beda add9 dengan sus2?", "add9 tetap punya nada ketiga", ["sus2 punya 4 nada", "add9 tanpa nada kelima", "Tidak ada bedanya"]),
          choice("Csus4 biasanya kembali ke…", "C", ["F", "G", "Am"]),
        ]),
    },
  ],
};

/** In learning order. */
export const UNITS: Unit[] = [instruments, rhythm, scales, intervals, chords, chordsInKey, progressions, bandSkills];

export const lessonId = (u: Unit, l: Lesson) => `${u.id}/${l.id}`;
export const allLessons = UNITS.flatMap((u) => u.lessons.map((l) => ({ unit: u, lesson: l, id: lessonId(u, l) })));
export const findLesson = (unit: string, lesson: string) => allLessons.find((x) => x.unit.id === unit && x.lesson.id === lesson);
