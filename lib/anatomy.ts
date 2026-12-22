// Instrument anatomy for Echord Learn: the parts of each instrument, where they sit on its drawing
// (components/learn/Anatomy.tsx, same viewBox units; `to` is the spot a marker outside the drawing points at) and what they sound like when tapped.
import type { Drum } from "./sound";

export type Part = { id: string; name: string; desc: string; quiz: string; x: number; y: number; to?: [number, number]; notes?: number[]; drum?: Drum };
export type InstrumentId = "acoustic" | "electric" | "bass" | "drums" | "keys";
export type Instrument = { name: string; w: number; h: number; parts: Part[] };

const GUITAR_OPEN = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4

const headstock = (x: number, to: number): Part => ({ id: "headstock", name: "Headstock", desc: "Kepala gitar di ujung neck, tempat tuner dipasang.", quiz: "Ujung neck tempat tuner dipasang", x, y: 224, to: [to, 161] });
const tuners = (x: number, y: number, to: number): Part => ({ id: "tuners", name: "Tuner (dryer)", desc: "Pasak putar untuk mengencangkan atau mengendurkan senar. Makin kencang, nadanya makin tinggi. Ini yang diputar saat stem.", quiz: "Diputar untuk stem (menyetel nada senar)", x, y, to: [x, to] });
const nut = (x: number): Part => ({ id: "nut", name: "Nut", desc: "Bantalan kecil di ujung fretboard yang menahan senar di posisinya. Batas awal senar yang bergetar.", quiz: "Bantalan kecil penahan senar di ujung fretboard", x, y: 90, to: [x, 136] });
const frets = (x: number): Part => ({ id: "frets", name: "Fret", desc: "Batang logam melintang di fretboard. Menekan senar di belakang fret memendekkan senar: setiap fret = naik setengah nada.", quiz: "Batang logam: tiap satu naik setengah nada", x, y: 210, to: [x, 161] });
const fretboard = (x: number): Part => ({ id: "fretboard", name: "Neck & fretboard", desc: "Leher gitar. Permukaannya (fretboard) adalah tempat jari menekan senar. Titik penanda (inlay) di fret 3, 5, 7, 9 dan 12 membantu menemukan posisi.", quiz: "Tempat jari menekan senar, dengan titik penanda posisi", x, y: 90, to: [x, 150] });

export const INSTRUMENTS: Record<InstrumentId, Instrument> = {
  acoustic: {
    name: "Gitar akustik",
    w: 600,
    h: 300,
    parts: [
      headstock(580, 580),
      tuners(541, 72, 112),
      nut(491),
      fretboard(398.3),
      frets(432.6),
      { id: "soundhole", name: "Lubang suara (soundhole)", desc: "Getaran senar menggetarkan papan atas (top), lalu udara di dalam badan memperkeras suaranya dan keluar lewat lubang ini.", quiz: "Lubang tempat suara keluar dari badan gitar", x: 214, y: 18, to: [214, 136] },
      { id: "strings", name: "Senar", desc: "6 senar, dari yang paling tebal: E A D G B E (stem standar). Ketuk untuk mendengar keenamnya.", quiz: "Enam buah, distem E A D G B E", x: 330, y: 90, to: [330, 140], notes: GUITAR_OPEN },
      { id: "bridge", name: "Bridge", desc: "Dudukan senar yang dilem ke badan gitar. Meneruskan getaran senar ke badan.", quiz: "Dudukan senar di badan yang meneruskan getaran", x: 92, y: 284, to: [114, 184] },
      { id: "saddle", name: "Saddle", desc: "Bilah putih di atas bridge, titik akhir senar yang bergetar. Jarak nut ke saddle disebut scale length.", quiz: "Bilah putih di bridge, ujung akhir senar bergetar", x: 138, y: 284, to: [128, 168] },
      { id: "pickguard", name: "Pickguard", desc: "Pelindung agar papan atas tidak tergores pick saat genjrengan.", quiz: "Pelindung badan dari goresan pick", x: 228, y: 284, to: [228, 206] },
      { id: "body", name: "Badan (body)", desc: "Kotak kayu berongga yang menjadi ruang resonansi. Bagian bawahnya yang lebar disebut lower bout.", quiz: "Kotak kayu berongga, ruang resonansi", x: 60, y: 18, to: [66, 88] },
    ],
  },
  electric: {
    name: "Gitar listrik",
    w: 600,
    h: 300,
    parts: [
      headstock(572, 566),
      tuners(536, 74, 120),
      nut(492),
      frets(394),
      { id: "pickups", name: "Pickup", desc: "Magnet berlilit kawat yang mengubah getaran senar menjadi sinyal listrik. Pickup dekat neck terdengar hangat, dekat bridge lebih tajam.", quiz: "Mengubah getaran senar jadi sinyal listrik", x: 168, y: 18, to: [168, 128], notes: GUITAR_OPEN },
      { id: "selector", name: "Pickup selector", desc: "Saklar untuk memilih pickup mana yang aktif. Pindah posisi = warna suara berubah, misalnya neck untuk melodi lembut, bridge untuk riff.", quiz: "Saklar untuk memilih pickup yang aktif", x: 214, y: 284, to: [214, 198] },
      { id: "knobs", name: "Knob volume & tone", desc: "Volume mengatur keras-pelan sinyal gitar. Tone mengurangi frekuensi tinggi agar suara lebih gelap.", quiz: "Putaran pengatur keras-pelan dan terang-gelap", x: 147, y: 284, to: [147, 196] },
      { id: "bridge", name: "Bridge (tremolo)", desc: "Tempat senar dikaitkan. Pada bridge tremolo, saddle-nya bisa disetel untuk intonasi dan tinggi senar.", quiz: "Tempat senar dikaitkan di badan gitar listrik", x: 101, y: 18, to: [101, 130] },
      { id: "whammy", name: "Tremolo arm (whammy bar)", desc: "Tuas untuk menggoyang nada naik-turun dengan menggerakkan bridge.", quiz: "Tuas untuk menggoyang nada naik-turun", x: 26, y: 284, to: [44, 192] },
      { id: "jack", name: "Output jack", desc: "Colokan kabel ke amplifier atau efek. Tanpa ampli, gitar listrik hampir tidak terdengar.", quiz: "Colokan kabel ke ampli", x: 76, y: 284, to: [68, 224] },
      { id: "body", name: "Badan solid", desc: "Badan kayu padat, tanpa rongga. Suaranya datang dari pickup dan ampli, bukan dari badan.", quiz: "Badan kayu padat tanpa rongga", x: 44, y: 18, to: [58, 86] },
    ],
  },
  bass: {
    name: "Gitar bass",
    w: 600,
    h: 300,
    parts: [
      { ...headstock(576, 570), name: "Headstock" },
      { ...tuners(553, 68, 108), name: "Tuner", desc: "Tuner bass lebih besar karena senarnya jauh lebih tebal dan kencang." },
      nut(497),
      { ...frets(387.7), desc: "Sama seperti gitar: setiap fret naik setengah nada. Jarak antar fret bass lebih lebar karena scale-nya lebih panjang." },
      { id: "strings", name: "Senar", desc: "Bass 4 senar: E A D G, satu oktaf di bawah 4 senar terbawah gitar. Bass 5 senar menambah senar B rendah di bawah E, untuk nada yang lebih dalam.", quiz: "Distem E A D G, satu oktaf di bawah gitar", x: 320, y: 90, to: [320, 138] },
      { id: "pickups", name: "Pickup", desc: "Bass sering memakai dua jenis: pickup belah (split) dekat neck yang tebal, dan pickup lurus dekat bridge yang lebih tajam.", quiz: "Menangkap getaran senar bass jadi sinyal", x: 172, y: 18, to: [172, 134] },
      { id: "bridge", name: "Bridge", desc: "Pengait senar dengan saddle yang bisa disetel untuk intonasi.", quiz: "Pengait senar dengan saddle yang bisa disetel", x: 60, y: 18, to: [60, 130] },
      { id: "knobs", name: "Knob", desc: "Volume tiap pickup dan tone. Mencampur dua pickup mengubah karakter suara.", quiz: "Pengatur volume pickup dan tone bass", x: 145, y: 284, to: [145, 196] },
      { id: "jack", name: "Output jack", desc: "Colokan kabel ke ampli bass atau DI box di mixer.", quiz: "Colokan kabel ke ampli bass atau DI", x: 70, y: 284, to: [62, 218] },
    ],
  },
  drums: {
    name: "Drum set",
    w: 600,
    h: 360,
    parts: [
      { id: "kick", name: "Kick (bass drum)", desc: "Drum terbesar, dimainkan dengan pedal kaki kanan. Detak dasar lagu, biasanya di ketukan 1 dan 3.", quiz: "Drum terbesar, dimainkan dengan pedal", x: 232, y: 340, to: [258, 262], drum: "kick" },
      { id: "snare", name: "Snare", desc: "Drum dengan kawat (snare wire) di bawahnya, bunyinya \"tak\" tajam. Biasanya di ketukan 2 dan 4 (backbeat).", quiz: "Drum berkawat untuk backbeat di ketukan 2 dan 4", x: 112, y: 340, to: [136, 210], drum: "snare" },
      { id: "hihat", name: "Hi-hat", desc: "Dua simbal bertumpuk di atas stand berpedal. Tertutup terdengar \"cik\" pendek, terbuka lebih panjang. Menjaga ketukan kecil (subdivisi).", quiz: "Dua simbal bertumpuk dengan pedal", x: 24, y: 108, to: [38, 155], drum: "hat" },
      { id: "tom", name: "Tom", desc: "Drum yang dipasang di atas kick. Dipakai untuk isian (fill) sebelum masuk bagian lagu berikutnya.", quiz: "Drum di atas kick, untuk isian (fill)", x: 246, y: 20, to: [246, 108], drum: "tom" },
      { id: "floor", name: "Floor tom", desc: "Tom besar berkaki yang berdiri di lantai, nadanya paling rendah di antara tom.", quiz: "Tom besar berkaki di lantai", x: 530, y: 340, to: [468, 208], drum: "floor" },
      { id: "crash", name: "Crash", desc: "Simbal untuk aksen besar, sering dipukul bersama kick di awal bagian lagu (misalnya masuk reff).", quiz: "Simbal untuk aksen besar di awal bagian lagu", x: 118, y: 20, to: [118, 90], drum: "crash" },
      { id: "ride", name: "Ride", desc: "Simbal besar untuk menjaga ketukan, pengganti hi-hat di bagian yang lebih lebar atau megah.", quiz: "Simbal besar penjaga ketukan pengganti hi-hat", x: 500, y: 20, to: [500, 98], drum: "ride" },
    ],
  },
  keys: {
    name: "Keyboard & synth",
    w: 600,
    h: 300,
    parts: [
      { id: "white", name: "Tuts putih", desc: "Nada natural: C D E F G A B, berulang setiap oktaf.", quiz: "Nada natural C D E F G A B", x: 140, y: 280, to: [137, 204], notes: [60, 62, 64, 65, 67, 69, 71, 72] },
      { id: "black", name: "Tuts hitam", desc: "Nada kres dan mol (C#, D#, F#, G#, A#), dalam kelompok 2 dan 3. Kelompok inilah cara cepat menemukan C: tepat di kiri kelompok dua.", quiz: "Kres dan mol, berkelompok 2 dan 3", x: 100, y: 280, to: [103, 168], notes: [61, 63, 66, 68, 70] },
      { id: "octave", name: "Oktaf", desc: "12 tuts (7 putih + 5 hitam) dari C ke B. Nada C berikutnya adalah C yang sama, satu oktaf lebih tinggi.", quiz: "12 tuts dari C sampai B", x: 190, y: 280, to: [190, 224], notes: [48, 60] },
      { id: "middlec", name: "Middle C (C4)", desc: "C yang ada di tengah keyboard. Patokan umum: tangan kanan biasanya bermain di sekitar dan di atasnya.", quiz: "C di tengah keyboard, patokan tangan kanan", x: 250, y: 280, to: [250, 204], notes: [60] },
      { id: "pitch", name: "Pitch bend wheel", desc: "Roda untuk membengkokkan nada naik-turun, seperti bending di gitar. Kembali ke tengah saat dilepas.", quiz: "Roda untuk membengkokkan nada", x: 20, y: 280, to: [36, 196] },
      { id: "mod", name: "Modulation wheel", desc: "Roda untuk menambah efek getar (vibrato) atau mengubah warna suara pad dan synth.", quiz: "Roda penambah vibrato atau warna suara", x: 60, y: 280, to: [61, 182] },
      { id: "screen", name: "Layar & pilihan suara", desc: "Tempat memilih suara (patch): piano, electric piano, pad, organ, strings. Di band worship, pad dan piano paling sering dipakai.", quiz: "Tempat memilih suara seperti piano atau pad", x: 311, y: 20, to: [311, 74] },
      { id: "knobs", name: "Knob & slider", desc: "Mengatur volume, filter, efek (reverb, delay) dan transpose bawaan.", quiz: "Pengatur volume, filter dan efek", x: 478, y: 20, to: [478, 84] },
      { id: "sustain", name: "Pedal sustain", desc: "Diinjak agar nada tetap berbunyi walau tuts dilepas. Angkat pedal setiap ganti chord supaya suara tidak bercampur.", quiz: "Diinjak agar nada tetap berbunyi setelah tuts dilepas", x: 566, y: 268, to: [498, 268] },
    ],
  },
};

/** Bass strings, lowest first: E A D G, plus low B on a 5-string. */
export const bassStrings = (n: 4 | 5) => (n === 5 ? ["B", "E", "A", "D", "G"] : ["E", "A", "D", "G"]);
