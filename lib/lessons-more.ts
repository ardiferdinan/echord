// Echord Learn, part 2: instrument anatomy, rhythm, intervals, chords in a key, progressions and band skills.
// Same rules as lib/learn.ts: English names, Indonesian teaching, our own text and pictures.
import type { Lesson, Unit } from "./learn";
import { INSTRUMENTS, type InstrumentId } from "./anatomy";
import { CHORD } from "./examples";
import {
  CHROMATIC, INTERVALS, NASHVILLE, capoKey, capoOptions, choice, diatonic, invertInterval, pick, progression, rising, shuffle, up, type Question,
} from "./theory";

const MAJ = ["C", "D", "E", "F", "G", "A", "Bb"];
const twice = (f: () => Question) => [f(), f()];

/** Anatomy quiz: "which part does this?" with the instrument's other parts as wrong answers. */
function partsQuiz(id: InstrumentId, n = 3): Question[] {
  const parts = INSTRUMENTS[id].parts;
  return shuffle(parts)
    .slice(0, n)
    .map((p) => choice(`${INSTRUMENTS[id].name}: bagian mana yang "${p.quiz.toLowerCase()}"?`, p.name, parts.map((x) => x.name)));
}

const anatomyLesson = (id: InstrumentId, title: string, blurb: string, steps: Lesson["steps"], extra: () => Question[] = () => []): Lesson => ({
  id,
  title,
  blurb,
  steps,
  quiz: () => {
    const e = extra();
    return shuffle([...partsQuiz(id, 4 - e.length), ...e]);
  },
});

export const instruments: Unit = {
  id: "instruments",
  title: "Instrument Anatomy",
  blurb: "Kenali bagian-bagian alat musik band: gitar akustik dan listrik, bass, drum dan keyboard.",
  color: "#c2410c",
  art: "instruments",
  lessons: [
    anatomyLesson("acoustic", "Acoustic Guitar", "Headstock sampai bridge, dan kenapa gitar akustik bisa berbunyi keras.", [
      {
        title: "Kenali gitar akustik",
        body: ["Ketuk nomor di gambar (atau tombol di bawahnya) untuk melihat nama dan fungsi setiap bagian.", "Coba ketuk **Senar** untuk mendengar stem standar."],
        widget: { type: "anatomy", instrument: "acoustic" },
      },
      {
        title: "Dari senar ke suara",
        body: [
          "Senar bergetar di antara **nut** dan **saddle**. Getaran itu diteruskan **bridge** ke papan atas, lalu badan berongga memperkerasnya. Suara keluar lewat **soundhole**.",
          "Karena itu gitar akustik bisa terdengar tanpa listrik. Untuk panggung, banyak akustik punya pickup di dalam (gitar elektrik-akustik) yang dicolok ke mixer.",
        ],
        widget: { type: "anatomy", instrument: "acoustic", focus: "soundhole" },
      },
      {
        title: "Stem standar: E A D G B E",
        body: [
          "Dari senar paling tebal (atas, saat dipegang) ke paling tipis: **E A D G B E**. Jembatan keledai: *Elang Ada Di Gunung Bukit Emas*.",
          "Putar **tuner** untuk menyetel. Kencangkan = nada naik, kendurkan = nada turun.",
        ],
        widget: { type: "anatomy", instrument: "acoustic", focus: "strings" },
      },
    ], () => [choice("Stem standar gitar dari senar tertebal?", "E A D G B E", ["E B G D A E", "E A D G", "D A D G B E"])]),
    anatomyLesson("electric", "Electric Guitar", "Pickup, selector, knob dan whammy: alat ganti warna suara.", [
      {
        title: "Kenali gitar listrik",
        body: ["Bentuk dasarnya sama dengan akustik (neck, fret, tuner, nut), tapi badannya padat. Suaranya dibuat oleh **pickup** dan **ampli**."],
        widget: { type: "anatomy", instrument: "electric" },
      },
      {
        title: "Pickup dan selector",
        body: [
          "**Pickup** adalah magnet berlilit kawat. Senar logam yang bergetar di atasnya menghasilkan sinyal listrik kecil.",
          "**Pickup selector** memilih pickup mana yang aktif. Posisi neck: hangat dan bulat, cocok untuk melodi lembut atau ambient. Posisi bridge: tajam dan jelas, cocok untuk riff dan solo.",
        ],
        widget: { type: "anatomy", instrument: "electric", focus: "selector" },
      },
      {
        title: "Rantai sinyal",
        body: [
          "Gitar → kabel ke **output jack** → pedal efek (overdrive, delay, reverb) → ampli atau langsung ke mixer.",
          "Di band worship, gitar listrik sering bermain swell dengan volume knob dan delay panjang, bukan genjrengan penuh.",
        ],
        widget: { type: "anatomy", instrument: "electric", focus: "jack" },
      },
    ]),
    anatomyLesson("bass", "Bass Guitar", "4 atau 5 senar, nada rendah, dan tugas bass di band.", [
      {
        title: "Kenali gitar bass",
        body: ["Bass mirip gitar listrik, tapi neck-nya lebih panjang dan senarnya lebih tebal. Pilih **4 senar** atau **5 senar** untuk melihat bedanya."],
        widget: { type: "anatomy", instrument: "bass", focus: "strings" },
      },
      {
        title: "4 senar atau 5 senar",
        body: [
          "Bass 4 senar distem **E A D G**, sama dengan 4 senar terbawah gitar tetapi satu oktaf lebih rendah.",
          "Bass 5 senar menambah senar **B rendah**. Berguna untuk lagu di kunci D, Eb atau C, yang nada dasarnya bisa dimainkan lebih rendah dari E.",
        ],
        widget: { type: "anatomy", instrument: "bass", focus: "strings" },
      },
      {
        title: "Tugas bass di band",
        body: [
          "Bass menjembatani drum dan harmoni. Biasanya bass memainkan **nada dasar** chord (atau nada setelah garis miring di slash chord, misalnya F# di D/F#) dan mengunci ritmenya dengan kick drum.",
          "Karena bass sudah memegang nada rendah, keyboard dan gitar sebaiknya tidak ikut bermain terlalu rendah. Lihat pelajaran Voicing Chords.",
        ],
      },
    ], () => [
      choice("Stem bass 4 senar?", "E A D G", ["E A D G B E", "B E A D", "G D A E B"]),
      choice("Senar tambahan di bass 5 senar?", "B rendah", ["C tinggi", "E tinggi", "A rendah"]),
    ]),
    anatomyLesson("drums", "Drum Kit", "Kick, snare, hi-hat, tom dan simbal, lalu beat pertamamu.", [
      {
        title: "Kenali drum set",
        body: ["Ketuk drum dan simbal di gambar untuk mendengar bunyinya. Gambarnya dilihat dari kursi drummer: hi-hat di kiri, floor tom di kanan."],
        widget: { type: "anatomy", instrument: "drums", focus: "kick" },
      },
      {
        title: "Beat dasar",
        body: [
          "Hampir semua lagu pop dan worship memakai pola ini: **kick** di 1 dan 3, **snare** di 2 dan 4, **hi-hat** di setiap setengah ketukan.",
          "Putar polanya, lalu ubah. Coba tambah kick di \"&\" ketukan 3.",
        ],
        widget: {
          type: "rhythm",
          meter: "4/4",
          sub: 2,
          editable: true,
          click: false,
          bpm: 90,
          rows: [
            { label: "Hi-hat", voice: "hat", pattern: "xxxxxxxx" },
            { label: "Snare", voice: "snare", pattern: "..x...x." },
            { label: "Kick", voice: "kick", pattern: "x...x..." },
          ],
        },
      },
      {
        title: "Fill dan crash",
        body: ["Sebelum masuk bagian baru, drummer biasanya memainkan **fill** di tom, lalu memukul **crash** bersama kick di ketukan 1 bagian berikutnya."],
        widget: {
          type: "rhythm",
          meter: "4/4",
          sub: 4,
          click: false,
          bpm: 90,
          rows: [
            { label: "Crash", voice: "crash", pattern: "x..............." },
            { label: "Snare", voice: "snare", pattern: "........xxxx...." },
            { label: "Tom", voice: "tom", pattern: "............xx.." },
            { label: "Floor", voice: "floor", pattern: "..............xx" },
            { label: "Kick", voice: "kick", pattern: "x..............." },
          ],
        },
      },
    ], () => [choice("Snare biasanya dipukul di ketukan…", "2 dan 4", ["1 dan 3", "Hanya 1", "Setiap setengah ketukan"])]),
    anatomyLesson("keys", "Keys & Synth", "Tuts, oktaf, middle C, wheel dan pedal sustain.", [
      {
        title: "Kenali keyboard",
        body: ["Keyboard panggung menggabungkan piano dan synth: banyak pilihan suara, roda untuk ekspresi dan pedal sustain."],
        widget: { type: "anatomy", instrument: "keys", focus: "octave" },
      },
      {
        title: "Menemukan C",
        body: ["Tuts hitam berkelompok **dua** dan **tiga**. Tuts putih tepat di kiri kelompok dua adalah **C**. Dari situ: C D E F G A B, lalu C lagi."],
        widget: { type: "keyboard", notes: ["C", "D", "E", "F", "G", "A", "B"] },
      },
      {
        title: "Pedal sustain",
        body: ["**Pedal sustain** membuat nada tetap berbunyi setelah tuts dilepas. Angkat lalu injak lagi setiap ganti chord, supaya chord lama tidak bercampur dengan chord baru."],
        widget: { type: "anatomy", instrument: "keys", focus: "sustain" },
      },
    ], () => [choice("Tuts putih tepat di kiri kelompok dua tuts hitam?", "C", ["F", "D", "B"])]),
  ],
};

// ---------- rhythm ----------
const beat4 = (voice: "clap" | "kick" = "clap", pattern = "xxxx") => ({ label: voice === "clap" ? "Tepuk" : "Kick", voice, pattern });

export const rhythm: Unit = {
  id: "rhythm",
  title: "Rhythm",
  blurb: "Ketukan, panjang not, birama 4/4, 3/4 dan 6/8, tanpa harus membaca paranada.",
  color: "#d6336c",
  art: "rhythm",
  lessons: [
    {
      id: "beats-tempo",
      title: "Beats & Tempo",
      blurb: "Ketukan, BPM, dan menghitung 1 2 3 4.",
      steps: [
        {
          title: "Ketukan adalah denyut lagu",
          body: ["**Ketukan** (beat) adalah denyut tetap yang kamu ikuti saat mengangguk atau bertepuk. Semua pemain band berpegang pada denyut yang sama."],
          widget: { type: "rhythm", meter: "4/4", rows: [beat4()] },
        },
        {
          title: "Tempo dalam BPM",
          songs: { label: "Lagu pelan (di bawah 75 BPM)", bpm: [40, 75] },
          body: ["**Tempo** adalah kecepatan ketukan, diukur dalam **BPM** (beats per minute). 60 BPM = satu ketukan per detik. Lagu ballad sekitar 60–75, lagu pujian cepat 120 ke atas.", "Ganti tempo dan rasakan bedanya."],
          widget: { type: "rhythm", meter: "4/4", rows: [beat4()], bpm: 60 },
        },
        {
          title: "Menghitung birama",
          body: ["Ketukan dikelompokkan, biasanya per empat: **1 2 3 4, 1 2 3 4**. Satu kelompok disebut **birama** (bar). Ketukan 1 terasa paling kuat.", "Metronom berbunyi lebih tinggi di ketukan 1."],
          widget: { type: "rhythm", meter: "4/4", rows: [{ label: "Kick", voice: "kick", pattern: "x..." }, beat4()] },
        },
      ],
      quiz: () =>
        shuffle([
          choice("60 BPM berarti…", "1 ketukan per detik", ["60 birama per menit", "2 ketukan per detik", "60 detik per lagu"]),
          choice("Ketukan yang paling kuat dalam birama?", "Ketukan 1", ["Ketukan 2", "Ketukan 4", "Semua sama"]),
          choice("Lagu ballad pelan biasanya bertempo…", "60–75 BPM", ["130–150 BPM", "200 BPM", "10 BPM"]),
          choice("Satu kelompok ketukan (1 2 3 4) disebut…", "Birama (bar)", ["Tempo", "Interval", "Oktaf"]),
        ]),
    },
    {
      id: "note-lengths",
      title: "Note Lengths",
      blurb: "Whole, half, quarter, eighth, sixteenth, dan hitungan 1 & 2 &.",
      steps: [
        {
          title: "Panjang not",
          body: ["Setiap jenis not menunjukkan **berapa ketukan** sebuah nada ditahan. Ketuk baris mana saja untuk mendengar nadanya sambil metronom menghitung 4 ketukan."],
          widget: { type: "durations", set: "basic" },
        },
        {
          title: "Membagi ketukan: 1 & 2 &",
          body: ["Not seperdelapan (eighth) membagi satu ketukan jadi dua. Hitung **1 & 2 & 3 & 4 &**. Hi-hat drummer dan genjrengan gitar sering bermain di sini."],
          widget: { type: "rhythm", meter: "4/4", sub: 2, rows: [{ label: "Tepuk", voice: "clap", pattern: "xxxxxxxx" }] },
        },
        {
          title: "1 e & a",
          body: ["Not seperenam belas (sixteenth) membagi ketukan jadi empat: **1 e & a 2 e & a**. Cocok untuk strumming yang lebih rapat dan groove funk.", "Ketuk kotak untuk membuat pola tepukanmu sendiri."],
          widget: { type: "rhythm", meter: "4/4", sub: 4, editable: true, rows: [{ label: "Tepuk", voice: "clap", pattern: "x.x.x.xxx.x.x.xx" }] },
        },
      ],
      quiz: () =>
        shuffle([
          choice("Berapa ketukan not half (setengah)?", "2", ["1", "4", "½"]),
          choice("Berapa ketukan not whole (penuh)?", "4", ["1", "2", "3"]),
          choice("Not eighth membagi satu ketukan menjadi…", "2", ["4", "3", "8"]),
          choice("Cara menghitung not sixteenth?", "1 e & a", ["1 & 2 &", "1 2 3 4", "1 la li"]),
        ]),
    },
    {
      id: "time-signatures",
      title: "Time Signatures",
      blurb: "4/4, 3/4 dan 6/8: rasa yang berbeda.",
      steps: [
        {
          title: "4/4: paling umum",
          body: ["Angka atas = **berapa ketukan** dalam satu birama. 4/4 berarti 4 ketukan. Sebagian besar lagu pop dan worship memakai 4/4."],
          widget: { type: "rhythm", meter: "4/4", rows: [{ label: "Kick", voice: "kick", pattern: "x.x." }, { label: "Snare", voice: "snare", pattern: ".x.x" }] },
        },
        {
          title: "3/4: berayun",
          body: ["**3/4** punya 3 ketukan: **1 2 3, 1 2 3**. Rasanya berayun seperti dansa waltz. Banyak himne lama ditulis dalam 3/4."],
          widget: { type: "rhythm", meter: "3/4", rows: [{ label: "Kick", voice: "kick", pattern: "x.." }, { label: "Hi-hat", voice: "hat", pattern: ".xx" }] },
        },
        {
          title: "6/8: dua ayunan",
          body: ["**6/8** punya 6 ketukan kecil yang dikelompokkan dua: **1 2 3 4 5 6**, dengan tekanan di 1 dan 4. Rasanya seperti dua ayunan besar, sering dipakai di ballad dan lagu penyembahan yang mengalun."],
          widget: { type: "rhythm", meter: "6/8", bpm: 120, rows: [{ label: "Hi-hat", voice: "hat", pattern: "xxxxxx" }, { label: "Snare", voice: "snare", pattern: "...x.." }, { label: "Kick", voice: "kick", pattern: "x....." }] },
        },
      ],
      quiz: () =>
        shuffle([
          choice("Berapa ketukan per birama di 3/4?", "3", ["4", "6", "2"]),
          choice("Tekanan kuat di birama 6/8 jatuh di ketukan…", "1 dan 4", ["1 dan 3", "2 dan 4", "Hanya 6"]),
          choice("Birama yang paling sering dipakai lagu pop?", "4/4", ["3/4", "6/8", "5/4"]),
          choice("Angka atas pada 3/4 menunjukkan…", "Jumlah ketukan per birama", ["Tempo lagu", "Jumlah birama", "Kunci lagu"]),
        ]),
    },
    {
      id: "dots-ties",
      title: "Dots, Ties & Syncopation",
      blurb: "Titik, sambung, dan ketukan yang \"didorong\".",
      steps: [
        {
          title: "Titik = tambah setengah",
          body: ["**Titik** di belakang not menambah setengah dari panjangnya. Half (2) bertitik = 3 ketukan. Quarter (1) bertitik = 1½ ketukan.", "**Garis sambung** (tie) menyatukan dua not menjadi satu nada panjang."],
          widget: { type: "durations", set: "dotted" },
        },
        {
          title: "Sinkopasi: memukul di \"&\"",
          body: [
            "**Sinkopasi** adalah aksen yang jatuh di luar ketukan, misalnya di \"&\". Di lembar chord sering disebut **push**: chord berganti setengah ketukan lebih awal.",
            "Dengar bedanya: pola ini menekan **1, &2 dan &3**, bukan 1 2 3 4.",
          ],
          widget: { type: "rhythm", meter: "4/4", sub: 2, rows: [{ label: "Band", voice: "snare", pattern: "x..x.x.." }, { label: "Kick", voice: "kick", pattern: "x..x.x.." }] },
        },
      ],
      quiz: () =>
        shuffle([
          choice("Half bertitik bernilai…", "3 ketukan", ["2½ ketukan", "4 ketukan", "1½ ketukan"]),
          choice("Quarter bertitik bernilai…", "1½ ketukan", ["2 ketukan", "1¼ ketukan", "3 ketukan"]),
          choice("Garis sambung (tie) berfungsi…", "Menyatukan dua not jadi satu nada panjang", ["Membuat nada lebih keras", "Mengulang birama", "Menaikkan nada"]),
          choice("Sinkopasi adalah aksen yang jatuh…", "Di luar ketukan, misalnya di \"&\"", ["Selalu di ketukan 1", "Di akhir lagu", "Di ketukan yang paling kuat"]),
        ]),
    },
  ],
};

// ---------- intervals ----------
const ivQuiz = () => {
  const r = pick(MAJ.slice(0, 6));
  const iv = pick(INTERVALS.slice(0, 11));
  return choice(`Interval dari ${r} naik ke ${up(r, iv.semis)}?`, iv.short, INTERVALS.map((i) => i.short), { notes: rising([r, up(r, iv.semis)]) });
};

export const intervals: Unit = {
  id: "intervals",
  title: "Intervals",
  blurb: "Jarak antar nada di fret dan tuts: telinga musisi dimulai dari sini.",
  color: "#e8590c",
  art: "intervals",
  lessons: [
    {
      id: "counting-intervals",
      title: "Counting Intervals",
      blurb: "Menghitung jarak: 2nd, 3rd, 5th, oktaf.",
      steps: [
        {
          title: "Interval = jarak dua nada",
          body: ["**Interval** adalah jarak antara dua nada. Angkanya didapat dengan menghitung nama nada, termasuk nada awal: C ke E = **C D E** = 3, jadi disebut **3rd** (ters)."],
          widget: { type: "interval", only: ["M2", "M3", "P4", "P5", "P8"], start: "M3" },
        },
        {
          title: "Di gitar: hitung fret",
          body: ["Cara paling cepat di gitar: hitung **fret** di senar yang sama. Setiap fret = 1 half step. Major 3rd = 4 fret, perfect 5th = 7 fret, oktaf = 12 fret."],
          widget: { type: "interval", only: ["M2", "M3", "P4", "P5", "P8"], start: "P5" },
        },
        {
          title: "Power chord = 5th",
          songs: { label: "Lagu dengan power chord", content: CHORD.power },
          body: ["**Power chord** (C5, G5) yang dipakai gitar listrik hanyalah nada dasar + **perfect 5th**. Tanpa ters, jadi tidak mayor dan tidak minor."],
          widget: { type: "interval", only: ["P5", "P8"], start: "P5" },
        },
      ],
      quiz: () =>
        shuffle([
          ...twice(() => {
            const r = pick(["C", "D", "F", "G"]);
            const k = pick([2, 3, 5]);
            const letters = "CDEFGAB";
            const target = letters[(letters.indexOf(r) + k - 1) % 7];
            return choice(`${r} ke ${target} (naik) adalah interval…`, `${k === 2 ? "2nd" : k === 3 ? "3rd" : "5th"}`, ["2nd", "3rd", "4th", "5th", "6th"]);
          }),
          choice("Perfect 5th sama dengan berapa fret?", "7", ["5", "4", "12"]),
          choice("Power chord terdiri dari…", "Nada dasar + 5th", ["Nada dasar + 3rd", "Tiga nada mayor", "Nada dasar + 4th"]),
        ]),
    },
    {
      id: "major-minor-perfect",
      title: "Major, Minor & Perfect",
      blurb: "12 interval, dari m2 sampai oktaf.",
      steps: [
        {
          title: "Kualitas interval",
          body: [
            "Interval 2, 3, 6 dan 7 bisa **major** (M) atau **minor** (m). Minor = satu half step lebih kecil. Interval 4, 5 dan oktaf disebut **perfect** (P).",
            "Pilih interval mana saja, dengarkan, dan perhatikan jumlah half step-nya.",
          ],
          widget: { type: "interval", start: "m3" },
        },
        {
          title: "M3 vs m3 = mayor vs minor",
          body: ["Beda chord mayor dan minor ada di sini: chord mayor dimulai dengan **M3** (4 half step), chord minor dengan **m3** (3 half step)."],
          widget: { type: "interval", only: ["m3", "M3"], start: "M3" },
        },
        {
          title: "Tritone",
          body: ["**Tritone** (6 half step) tepat di tengah oktaf dan terdengar paling tegang. Tritone ada di dalam chord 7 dominan, itulah kenapa G7 ingin pulang ke C."],
          widget: { type: "interval", only: ["P4", "TT", "P5"], start: "TT" },
        },
      ],
      quiz: () =>
        shuffle([
          ivQuiz(),
          ivQuiz(),
          choice("Berapa half step major 3rd?", "4", ["3", "5", "2"]),
          choice("Chord minor dimulai dengan interval…", "m3", ["M3", "P4", "M2"]),
        ]),
    },
    {
      id: "interval-inversion",
      title: "Interval Inversion",
      blurb: "Balik interval: 5th jadi 4th, M3 jadi m6.",
      steps: [
        {
          title: "Membalik interval",
          body: ["Pindahkan nada bawah satu oktaf ke atas, dan intervalnya **terbalik**. C naik ke G = P5. G naik ke C = **P4**.", "Tekan **Balik** untuk melihatnya."],
          widget: { type: "interval", invert: true, start: "P5" },
        },
        {
          title: "Aturan 9 dan 12",
          body: [
            "Angka interval dan kebalikannya selalu berjumlah **9** (5th ↔ 4th, 3rd ↔ 6th). Half step-nya selalu berjumlah **12**.",
            "Major jadi minor, minor jadi major, perfect tetap perfect.",
          ],
          widget: { type: "interval", invert: true, start: "M3" },
        },
        {
          title: "Kenapa berguna",
          body: ["Inilah sebabnya C/G dan C/E tetap terdengar C. Pemain bass dan penyanyi harmoni sering memilih nada yang sama tetapi di oktaf lain, supaya tidak bertabrakan."],
        },
      ],
      quiz: () =>
        shuffle([
          ...twice(() => {
            const iv = pick(INTERVALS.slice(0, 11));
            return choice(`Kebalikan dari ${iv.short}?`, invertInterval(iv).short, INTERVALS.map((i) => i.short));
          }),
          choice("Angka interval dan kebalikannya selalu berjumlah…", "9", ["8", "12", "7"]),
          choice("Kebalikan interval perfect selalu…", "Perfect", ["Major", "Minor", "Tritone"]),
        ]),
    },
  ],
};

// ---------- chords in a key ----------
export const chordsInKey: Unit = {
  id: "chords-in-a-key",
  title: "Chords in a Key",
  blurb: "Tujuh chord dalam satu kunci, chord angka dan voicing.",
  color: "#1971c2",
  art: "keys",
  lessons: [
    {
      id: "diatonic-chords",
      title: "Diatonic Chords",
      blurb: "Tujuh chord dari satu tangga nada.",
      steps: [
        {
          title: "Chord dari tangga nada",
          body: ["Bangun triad di atas setiap nada tangga nada mayor, hanya memakai nada dari tangga nada itu. Hasilnya **7 chord** yang \"cocok\" dengan kunci tersebut: chord **diatonik**.", "Ketuk setiap chord untuk mendengarnya."],
          widget: { type: "diatonic" },
        },
        {
          title: "Pola: M m m M M m dim",
          songs: { label: "Lagu dengan 1 4 5 6m dalam satu progresi", progression: [1, 4, 5, 6] },
          body: [
            "Di kunci mayor mana pun polanya sama: **1 mayor, 2 minor, 3 minor, 4 mayor, 5 mayor, 6 minor, 7 diminished**.",
            "Di kunci G: G, Am, Bm, C, D, Em, F#dim. Ganti kunci dan lihat polanya tetap.",
          ],
          widget: { type: "diatonic", tonic: "G" },
        },
        {
          title: "Angka Romawi",
          body: ["Teori klasik menulis chord dengan angka Romawi: huruf besar untuk mayor (**I IV V**), huruf kecil untuk minor (**ii iii vi**), dan ° untuk diminished (**vii°**)."],
          widget: { type: "diatonic", tonic: "D", labels: "roman" },
        },
      ],
      quiz: () =>
        shuffle([
          ...twice(() => {
            const k = pick(MAJ);
            const d = pick([2, 3, 4, 5, 6]);
            return choice(`Chord ke-${d} di kunci ${k}?`, diatonic(k)[d - 1], [...diatonic(k), ...CHROMATIC.map((x) => x + (d === 4 || d === 5 ? "m" : ""))]);
          }),
          choice("Chord ke-6 di kunci mayor selalu…", "Minor", ["Mayor", "Diminished", "Augmented"]),
          choice("Chord ke-4 dan ke-5 di kunci mayor…", "Mayor", ["Minor", "Diminished", "Sus"]),
        ]),
    },
    {
      id: "nashville-numbers",
      title: "Nashville Numbers",
      blurb: "Chord angka: bahasa bersama band.",
      steps: [
        {
          title: "Chord sebagai angka",
          body: [
            "Musisi studio dan band gereja sering menulis chord sebagai angka: **1 2m 3m 4 5 6m 7dim**. Ini disebut Nashville Number System.",
            "Tombol **123** di halaman lagu Echord menampilkan chord dengan cara ini.",
          ],
          widget: { type: "diatonic", labels: "number" },
        },
        {
          title: "Satu chart, semua kunci",
          songs: { label: "Lagu dengan 1 5 6m 4", progression: [1, 5, 6, 4] },
          body: ["Kelebihannya: lembar angka tidak berubah saat pemimpin pujian minta ganti kunci. **1 5 6m 4** tetap 1 5 6m 4, di kunci G maupun Bb."],
          widget: { type: "progression", options: [{ label: "1 5 6m 4", degrees: [1, 5, 6, 4] }] },
        },
        {
          title: "Slash dalam angka",
          body: ["Slash chord juga bisa ditulis sebagai angka: **1/3** artinya chord 1 dengan bass nada ke-3. Di kunci D: D/F#. Di kunci G: G/B."],
        },
      ],
      quiz: () =>
        shuffle([
          ...twice(() => {
            const k = pick(MAJ);
            const d = pick([1, 2, 4, 5, 6]);
            return choice(`Di kunci ${k}, chord ${diatonic(k)[d - 1]} adalah angka…`, NASHVILLE[d - 1], NASHVILLE);
          }),
          choice("Di kunci D, 1/3 adalah…", "D/F#", ["D/A", "F#m", "D/E"]),
          choice("Tombol di Echord yang menampilkan chord angka?", "123", ["Abc", "Aa", "A+"]),
        ]),
    },
    {
      id: "minor-keys",
      title: "Chords in Minor Keys",
      blurb: "Kunci minor, chord yang sama, rumah yang berbeda.",
      steps: [
        {
          title: "Minor relatif, chord sama",
          songs: { label: "Lagu di kunci minor", minor: true },
          body: ["Kunci A minor memakai nada yang sama dengan C mayor, jadi chord-nya juga sama: **Am Bdim C Dm Em F G**. Bedanya hanya rumahnya: lagu berpusat di Am."],
          widget: { type: "diatonic", minor: true },
        },
        {
          title: "Chord 5 yang dipinjam",
          body: ["Di lagu minor sering muncul chord 5 versi **mayor** (E atau E7 di kunci Am), padahal seharusnya Em. Nada G# di dalamnya menarik kuat kembali ke A. Ini dipinjam dari tangga nada minor harmonik."],
          widget: { type: "voicing", chord: "E7" },
        },
      ],
      quiz: () =>
        shuffle([
          choice("Chord pertama (i) di kunci E minor?", "Em", ["E", "G", "Bm"]),
          choice("Kunci A minor memakai chord yang sama dengan kunci…", "C mayor", ["A mayor", "G mayor", "E mayor"]),
          choice("Chord 5 yang sering dipinjam di kunci Am?", "E", ["Em", "Edim", "Eb"]),
          choice("Chord ke-3 (III) di kunci D minor?", diatonic("D", true)[2], [...diatonic("D", true), "Fm", "F#m"]),
        ]),
    },
    {
      id: "voicing-chords",
      title: "Voicing Chords",
      blurb: "Menyusun nada chord supaya band tidak bertabrakan.",
      steps: [
        {
          title: "Voicing = susunan nada",
          body: ["**Voicing** adalah cara menyusun nada sebuah chord: nada mana di bawah, mana di atas, mana yang digandakan. C E G dan E G C sama-sama C, tapi warnanya beda."],
          widget: { type: "inversions", chord: "C" },
        },
        {
          title: "Bermain bersama bass",
          body: [
            "Saat main sendiri, tangan kiri piano mengisi nada rendah. Saat ada **bassist**, nada rendah sudah terisi. Kalau keyboard ikut main rendah, suaranya jadi keruh.",
            "Bandingkan kedua situasi. Fitur **Bentuk chord** di halaman lagu Echord memberi saran voicing sesuai bandmu.",
          ],
          widget: { type: "voicing", chord: "G" },
        },
        {
          title: "Gitar: pilih posisi",
          body: ["Dua gitaris sebaiknya tidak memainkan bentuk yang sama. Satu genjreng chord terbuka, yang lain bermain lebih tinggi di neck dengan capo atau bentuk kecil di senar atas."],
        },
      ],
      quiz: () =>
        shuffle([
          choice("Voicing adalah…", "Susunan nada dalam chord", ["Jenis chord", "Tempo lagu", "Nama nada dasar"]),
          choice("Saat ada bassist, tangan kiri keyboard sebaiknya…", "Tidak main terlalu rendah", ["Main oktaf paling bawah", "Diam total selamanya", "Main nada yang sama dengan bass"]),
          choice("E G C adalah voicing dari chord…", "C", ["Em", "G", "Am"]),
        ]),
    },
  ],
};

// ---------- progressions ----------
const COMMON = [
  { label: "1 5 6m 4", degrees: [1, 5, 6, 4], note: "Progresi paling populer di pop dan worship modern." },
  { label: "1 4 5", degrees: [1, 4, 5], note: "Tiga chord mayor: dasar lagu rakyat, rock dan himne." },
  { label: "6m 4 1 5", degrees: [6, 4, 1, 5], note: "Sama dengan 1 5 6m 4, dimulai dari 6m: terasa lebih sendu." },
  { label: "1 6m 4 5", degrees: [1, 6, 4, 5], note: "Progresi klasik era 50-an, masih sering dipakai di ballad." },
  { label: "2m 5 1", degrees: [2, 5, 1], note: "Progresi utama jazz, sering muncul di akhir bagian lagu." },
];

const ROYAL_ROAD = { label: "4 5 3m 6m", degrees: [4, 5, 3, 6], note: "Tegang di 5, lalu mendarat di 3m dan 6m, bukan di 1." };
const CANON = { label: "1 5 6m 3m 4 1 4 5", degrees: [1, 5, 6, 3, 4, 1, 4, 5], note: "Chord terakhir (5) menarik kembali ke 1, jadi polanya bisa diulang terus." };

export const progressions: Unit = {
  id: "progressions",
  title: "Progressions",
  blurb: "1-5-6-4, 2-5-1, kadens: pola yang dipakai ribuan lagu.",
  color: "#b8860b",
  art: "progressions",
  lessons: [
    {
      id: "common-progressions",
      title: "Common Progressions",
      blurb: "Pola chord yang dipakai ribuan lagu.",
      steps: [
        {
          title: "Pola yang berulang",
          songs: { label: "Lagu dengan 1 5 6m 4", progression: [1, 5, 6, 4] },
          body: ["Ribuan lagu memakai pola chord yang sama, hanya di kunci yang berbeda. Kalau kamu hafal polanya dalam angka, kamu bisa mengiringi banyak lagu dengan cepat.", "Pilih progresi dan putar."],
          widget: { type: "progression", options: COMMON },
        },
        {
          title: "Ganti kunci",
          songs: { label: "Lagu dengan 6m 4 1 5", progression: [6, 4, 1, 5] },
          body: ["Pilih kunci lain. Chord-nya berubah, tapi angka dan rasanya tetap. Inilah kenapa chord angka (123) sangat praktis."],
          widget: { type: "progression", tonic: "D", options: COMMON.slice(0, 1) },
        },
      ],
      quiz: () =>
        shuffle([
          ...twice(() => {
            const k = pick(["C", "D", "G", "A"]);
            const p = pick(COMMON);
            const ans = progression(k, p.degrees).join(" – ");
            const wrong = COMMON.filter((x) => x.label !== p.label).map((x) => progression(k, x.degrees).join(" – "));
            return choice(`Progresi ${p.label} di kunci ${k}?`, ans, wrong);
          }),
          choice("Progresi 1 5 6m 4 di kunci C?", "C – G – Am – F", ["C – F – G – Am", "C – Am – F – G", "C – G – F – Am"]),
          choice("Progresi utama jazz?", "2m 5 1", ["1 4 5", "1 5 6m 4", "6m 4 1 5"]),
        ]),
    },
    {
      id: "famous-progressions",
      title: "Famous Progressions",
      blurb: "Royal Road dan Canon in D.",
      steps: [
        {
          title: "Royal Road: 4 5 3m 6m",
          songs: { label: "Lagu dengan Royal Road (4 5 3m 6m)", progression: [4, 5, 3, 6] },
          body: ["**Royal Road** (ōdō shinkō, \"jalan raja\") ada di sangat banyak lagu J-pop dan anime. Di kunci C: **F – G – Em – Am**.", "Progresi ini mulai dari 4, bukan dari 1. Setelah 5 kita menunggu 1, tapi yang datang 3m lalu 6m, jadi rasanya haru dan terus ingin lanjut."],
          widget: { type: "progression", tonic: "C", options: [ROYAL_ROAD] },
        },
        {
          title: "Canon in D: 1 5 6m 3m 4 1 4 5",
          songs: { label: "Lagu dengan pola Canon", progression: CANON.degrees },
          body: ["Delapan chord dari **Canon in D** karya Pachelbel: **D – A – Bm – F#m – G – D – G – A**. Lebih dari 300 tahun kemudian, polanya masih dipakai di lagu pop dan rohani.", "Coba juga dengan slash chord: **D – A/C# – Bm – F#m/A – G – D/F# – G – A**. Bass-nya turun selangkah demi selangkah (D C# B A G F#), lalu naik lagi ke A."],
          widget: { type: "progression", tonic: "D", options: [CANON] },
        },
      ],
      quiz: () => {
        const k = pick(["C", "D", "G", "A"]);
        const line = (degrees: number[], key = k) => progression(key, degrees).join(" – ");
        return shuffle([
          choice(`Royal Road di kunci ${k}?`, line(ROYAL_ROAD.degrees), [line([4, 5, 1, 6]), line([1, 5, 6, 4]), line([6, 4, 1, 5])]),
          choice("Royal Road dimulai dari chord…", "4", ["1", "5", "6m"]),
          choice(`Empat chord pertama Canon di kunci ${k}?`, line([1, 5, 6, 3]), [line([1, 5, 6, 4]), line([1, 6, 4, 5]), line([4, 5, 3, 6])]),
          choice("Pada D – A/C# – Bm – F#m/A, bass-nya bergerak…", "Turun selangkah demi selangkah", ["Tetap di D", "Naik selangkah demi selangkah", "Melompat naik satu oktaf"]),
        ]);
      },
    },
    {
      id: "cadences",
      title: "Cadences",
      blurb: "Cara sebuah bagian lagu berakhir.",
      steps: [
        {
          title: "Kadens: tanda baca musik",
          body: ["**Kadens** adalah dua chord di akhir sebuah frase. Seperti tanda baca: ada yang terasa titik (selesai), koma (lanjut), atau tanda tanya (kejutan)."],
          widget: {
            type: "progression",
            tonic: "C",
            options: [
              { label: "Authentic 5 → 1", degrees: [5, 1], note: "Paling tuntas, seperti titik. Penutup lagu yang khas." },
              { label: "Plagal 4 → 1", degrees: [4, 1], note: "Lembut, dikenal sebagai kadens \"Amin\"." },
              { label: "Half → 5", degrees: [1, 5], note: "Berhenti di 5, seperti koma: lagu belum selesai." },
              { label: "Deceptive 5 → 6m", degrees: [5, 6], note: "Kita menunggu 1, ternyata 6m datang. Sering dipakai sebelum mengulang reff." },
            ],
          },
        },
        {
          title: "Dengarkan di lagu",
          songs: { label: "Lagu dengan 4 5 1", progression: [4, 5, 1] },
          body: ["Perhatikan akhir verse dan reff lagu favoritmu. Verse sering berhenti di **5** (half cadence) supaya terasa ingin masuk reff, dan reff terakhir ditutup dengan **5 → 1**."],
        },
      ],
      quiz: () =>
        shuffle([
          choice("Kadens yang paling tuntas?", "5 → 1", ["1 → 5", "5 → 6m", "1 → 4"]),
          choice("Kadens \"Amin\" adalah…", "4 → 1", ["5 → 1", "2 → 5", "6 → 1"]),
          choice("Frase yang berhenti di chord 5 terasa…", "Belum selesai", ["Tuntas", "Sedih", "Lebih cepat"]),
          choice("Deceptive cadence: 5 lalu…", "6m", ["1", "4", "2m"]),
        ]),
    },
    {
      id: "circle-progressions",
      title: "Circle Progressions",
      blurb: "Akar chord turun kuint: 6m 2m 5 1.",
      steps: [
        {
          title: "Turun satu kuint",
          songs: { label: "Lagu dengan 6m 2m 5 1", progression: [6, 2, 5, 1] },
          body: ["Progresi yang akarnya terus turun 5 nada (naik 4) terdengar sangat kuat: **6m → 2m → 5 → 1**. Di kunci C: Am, Dm, G, C. Ini mengikuti lingkaran kuint berlawanan arah jarum jam."],
          widget: { type: "progression", tonic: "C", options: [{ label: "6m 2m 5 1", degrees: [6, 2, 5, 1] }, { label: "3m 6m 2m 5 1", degrees: [3, 6, 2, 5, 1] }] },
        },
        {
          title: "Lihat di lingkaran",
          body: ["Temukan C, G, D, A di lingkaran. Progresi A → D → G → C bergerak berlawanan arah jarum jam, selangkah demi selangkah menuju rumah."],
          widget: { type: "circle" },
        },
      ],
      quiz: () =>
        shuffle([
          choice("Progresi 6m 2m 5 1 di kunci C?", "Am – Dm – G – C", ["Am – F – G – C", "Em – Am – Dm – G", "C – Am – Dm – G"]),
          choice("Pada circle progression, akar chord bergerak…", "Turun 5 nada (naik 4)", ["Naik 1 nada", "Tetap di tempat", "Turun setengah nada"]),
          choice(`Progresi 6m 2m 5 1 di kunci G?`, progression("G", [6, 2, 5, 1]).join(" – "), [progression("G", [6, 4, 5, 1]).join(" – "), progression("D", [6, 2, 5, 1]).join(" – "), progression("C", [6, 2, 5, 1]).join(" – ")]),
        ]),
    },
  ],
};

// ---------- band skills ----------
const SONG = ["G", "D/F#", "Em", "C"];

export const bandSkills: Unit = {
  id: "band-skills",
  title: "Band Skills",
  blurb: "Transpose, capo, dan membaca lembar chord Echord.",
  color: "#0c8599",
  art: "modern",
  lessons: [
    {
      id: "transpose",
      title: "Transpose",
      blurb: "Pindah kunci untuk penyanyi.",
      steps: [
        {
          title: "Geser semua chord",
          body: ["**Transpose** memindahkan lagu ke kunci lain dengan menggeser **semua** chord sejauh yang sama. Naik 2 half step: G jadi A, D/F# jadi E/G#, Em jadi F#m.", "Tekan + dan −."],
          widget: { type: "transpose", chords: SONG, from: "G" },
        },
        {
          title: "Kenapa ganti kunci",
          songs: { label: "Lagu asli di kunci B", keys: ["B"] },
          body: [
            "Alasan paling umum: **jangkauan suara penyanyi**. Lagu asli di kunci B mungkin terlalu tinggi untuk jemaat, jadi diturunkan ke G atau A.",
            "Di halaman lagu Echord, tombol **− kunci +** melakukannya untukmu, dan setlist mengingat kunci pilihanmu.",
          ],
          widget: { type: "transpose", chords: ["B", "F#", "G#m", "E"], from: "B" },
        },
      ],
      quiz: () =>
        shuffle([
          ...twice(() => {
            const c = pick(["G", "D", "Em", "C", "Am", "F"]);
            const n = pick([1, 2, 3, -2]);
            const [, root, rest] = c.match(/^([A-G][#b]?)(.*)$/)!;
            return choice(`${c} di-transpose ${n > 0 ? "naik" : "turun"} ${Math.abs(n)} half step?`, up(root, n) + rest, CHROMATIC.map((x) => x + rest));
          }),
          choice("Transpose berarti menggeser…", "Semua chord sejauh yang sama", ["Hanya chord pertama", "Tempo lagu", "Liriknya"]),
          choice("Alasan paling umum transpose?", "Jangkauan suara penyanyi", ["Supaya lebih cepat", "Ganti lirik", "Ganti birama"]),
        ]),
    },
    {
      id: "capo",
      title: "Capo",
      blurb: "Bentuk chord gampang, kunci apa saja.",
      steps: [
        {
          title: "Capo = nut yang dipindah",
          body: ["**Capo** dijepit di fret tertentu dan menaikkan semua senar. Kamu tetap memainkan bentuk chord yang sama, tapi bunyinya naik setengah nada per fret.", "Bentuk G + capo 2 = terdengar **A**."],
          widget: { type: "capo" },
        },
        {
          title: "Lagu di kunci sulit",
          songs: { label: "Lagu di kunci Bb dan Eb, cocok pakai capo", keys: ["Bb", "Eb"] },
          body: ["Lagu di kunci Bb atau Eb banyak barre-nya. Dengan capo, kamu bisa memakai bentuk terbuka: **Bb = bentuk G + capo 3** atau **bentuk A + capo 1**.", "Pilih kunci lagu di kotak bawah untuk melihat pilihannya."],
          widget: { type: "capo" },
        },
      ],
      quiz: () => {
        const qs: Question[] = [];
        for (let i = 0; i < 2; i++) {
          const s = pick(["C", "G", "D", "A", "E"]);
          const c = pick([1, 2, 3, 4, 5]);
          qs.push(choice(`Bentuk ${s} dengan capo ${c} terdengar di kunci…`, capoKey(s, c), CHROMATIC));
        }
        const k = pick(["Bb", "Eb", "F", "Ab"]);
        const o = capoOptions(k)[0];
        qs.push(choice(`Lagu di kunci ${k}, memakai bentuk ${o.shape}. Capo di fret…`, String(o.capo), ["1", "2", "3", "4", "5", "6"]));
        qs.push(choice("Setiap fret capo menaikkan nada…", "Setengah nada", ["Satu nada penuh", "Satu oktaf", "Tidak mengubah nada"]));
        return shuffle(qs);
      },
    },
    {
      id: "chord-sheet",
      title: "Reading a Chord Sheet",
      blurb: "Label bagian, posisi chord, Abc/123.",
      steps: [
        {
          title: "Chord di atas lirik",
          songs: { label: "Lagu dengan banyak slash chord", content: CHORD.slash },
          body: [
            "Di lembar chord, chord ditulis **tepat di atas suku kata** tempat chord itu berganti. Label seperti **VERSE** dan **CHORUS** menunjukkan bagian lagu.",
            "Coba ubah ke **123** dan geser kuncinya, seperti di halaman lagu Echord.",
          ],
          widget: { type: "sheet" },
        },
        {
          title: "Fitur Echord untuk band",
          body: [
            "**Abc / 123**: chord huruf atau angka. **− kunci +**: transpose. **Lihat bentuk chord**: diagram gitar dan piano sesuai bandmu. **Setlist**: kunci dan urutan lagu untuk ibadah, bisa dibagikan ke anggota band.",
            "Gunakan mode **Stage** saat tampil: huruf besar, layar tetap menyala.",
          ],
        },
      ],
      quiz: () =>
        shuffle([
          choice("Chord di lembar chord ditulis…", "Di atas suku kata tempat chord berganti", ["Di akhir baris", "Di bawah lirik", "Hanya di awal lagu"]),
          choice("Di kunci G, chord D/F# dalam angka adalah…", "5/7", ["5/3", "4/7", "2/5"]),
          choice("Fitur Echord untuk tampil di panggung?", "Stage", ["Setlist", "Search", "Learn"]),
        ]),
    },
  ],
};

