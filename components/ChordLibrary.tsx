"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CHORD_ROOTS, COMMON_SUFFIXES, DB_SUFFIXES, chordName, dbGuitar, isSlashSuffix, pianoInversions, suggest, type GuitarVoicing } from "@/lib/voicing";
import { useBandContext } from "@/lib/storage";
import { BandContextPicker } from "./ChordSheet";
import { GuitarDiagram, PianoDiagram } from "./Diagrams";

type Instrument = "guitar" | "piano";

const OTHER_SUFFIXES = DB_SUFFIXES.filter((s) => !COMMON_SUFFIXES.includes(s) && !isSlashSuffix(s));
const SLASH_SUFFIXES = DB_SUFFIXES.filter(isSlashSuffix);
const label = (s: string) => (s === "major" ? "Mayor" : s === "minor" ? "Minor" : s.replace(/b(?=\d)/g, "♭").replace(/#(?=\d)/g, "♯"));

/** "Am7" -> { root: "A", suffix: "m7" }, using chords-db suffix names ("major", "minor", "m/B"…). */
function parse(c: string | null) {
  const root = CHORD_ROOTS.find((r) => c?.startsWith(r) && !CHORD_ROOTS.some((r2) => r2.length > r.length && c.startsWith(r2))) ?? "C";
  const rest = c?.slice(root.length) ?? "";
  const suffix = DB_SUFFIXES.find((s) => chordName(root, s) === root + rest) ?? "major";
  return { root, suffix };
}

export function ChordLibrary() {
  const params = useSearchParams();
  const [instrument, setInstrument] = useState<Instrument>(params.get("i") === "piano" ? "piano" : "guitar");
  const [{ root, suffix }, setChord] = useState(() => parse(params.get("c")));
  const [ctx, setCtx] = useBandContext();
  const chord = chordName(root, suffix);

  // keep the URL shareable without re-rendering the route
  const sync = (i: Instrument, c: string) => history.replaceState(null, "", `/learn/chords?i=${i}&c=${encodeURIComponent(c)}`);
  const pick = (next: Partial<{ root: string; suffix: string }>) => {
    const n = { root, suffix, ...next };
    setChord(n);
    sync(instrument, chordName(n.root, n.suffix));
  };
  const pickInstrument = (i: Instrument) => {
    setInstrument(i);
    setCtx({ ...ctx, instrument: i });
    sync(i, chord);
  };

  const all = dbGuitar(root, suffix);
  const s = suggest(chord, { ...ctx, instrument }, all);
  const inversions = pianoInversions(chord).filter((v) => v.right.length);

  return (
    <div>
      <header className="-mx-4 -mt-16 flex flex-col gap-5 bg-gradient-to-b from-[#1e5a38] to-panel px-4 pb-6 pt-24 sm:-mx-6 sm:flex-row sm:items-end sm:gap-6 sm:px-6">
        <span className="grid size-36 shrink-0 place-items-center rounded-md bg-gradient-to-br from-[#1ed760] to-[#0e6b30] font-black tracking-[-0.03em] text-black shadow-2xl shadow-black/50 sm:size-[200px]">
          <span className={chord.length > 4 ? "text-3xl sm:text-4xl" : chord.length > 2 ? "text-4xl sm:text-5xl" : "text-6xl sm:text-7xl"}>{chord}</span>
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold"><Link href="/learn" className="hover:underline">Echord Learn</Link> · {instrument === "guitar" ? "Gitar" : "Piano"}</p>
          <h1 className="headline mt-2 text-[clamp(36px,6vw,88px)]">Chord Library</h1>
          <div className="mt-5 inline-flex h-10 rounded-full bg-black/30 p-1 text-sm font-bold">
            {(["guitar", "piano"] as const).map((i) => (
              <button
                key={i}
                onClick={() => pickInstrument(i)}
                aria-pressed={instrument === i}
                className={`rounded-full px-5 transition ${instrument === i ? "bg-ink text-app" : "text-muted hover:text-ink"}`}
              >
                {i === "guitar" ? "Gitar" : "Piano"}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* chord picker */}
      <div className="mb-8 mt-6 space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Nada dasar">
          {CHORD_ROOTS.map((r) => (
            <button
              key={r}
              onClick={() => pick({ root: r })}
              aria-pressed={root === r}
              className={`grid h-11 min-w-11 place-items-center rounded-full px-3 text-base font-bold transition ${
                root === r ? "bg-brand text-on-brand" : "bg-surface-2 hover:bg-[#333]"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
        <SuffixChips suffixes={COMMON_SUFFIXES} value={suffix} onPick={(x) => pick({ suffix: x })} />
        <details className="group" open={OTHER_SUFFIXES.includes(suffix) || SLASH_SUFFIXES.includes(suffix)}>
          <summary className="inline-flex h-10 cursor-pointer list-none items-center gap-2 rounded-full px-1 text-sm font-medium text-muted hover:text-ink">
            <span className="transition group-open:rotate-90">›</span> Lebih banyak ({OTHER_SUFFIXES.length + SLASH_SUFFIXES.length} jenis, termasuk slash chord)
          </summary>
          <div className="mt-2 space-y-3">
            <SuffixChips suffixes={OTHER_SUFFIXES} value={suffix} onPick={(x) => pick({ suffix: x })} />
            <p className="text-xs font-bold uppercase tracking-widest text-muted">Slash / bass</p>
            <SuffixChips suffixes={SLASH_SUFFIXES} value={suffix} onPick={(x) => pick({ suffix: x })} prefix={root} />
          </div>
        </details>
      </div>

      {/* band-aware suggestion */}
      <section className="mb-10 rounded-lg bg-card p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold tracking-[-0.02em]">Saran untuk bandmu</h2>
          <BandContextPicker ctx={{ ...ctx, instrument }} onChange={setCtx} compact />
        </div>
        <p className="mb-5 max-w-3xl text-[15px] leading-relaxed text-muted">{s.tip}</p>
        {instrument === "guitar" ? (
          <VoicingGrid voicings={s.guitar.slice(0, 6)} highlight />
        ) : (
          s.piano?.right.length ? (
            <div className="max-w-md rounded-md bg-black/30 p-5">
              <PianoDiagram left={s.piano.left} right={s.piano.right} />
              <Hands left={s.piano.left} right={s.piano.right} />
            </div>
          ) : (
            <p className="text-muted">Voicing piano untuk {chord} belum tersedia.</p>
          )
        )}
      </section>

      {/* everything */}
      <section>
        <h2 className="mb-4 text-2xl font-bold tracking-[-0.02em]">
          {instrument === "guitar" ? `Semua posisi ${chord} (${all.length})` : `Inversi ${chord}`}
        </h2>
        {instrument === "guitar" ? (
          <VoicingGrid voicings={all} />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {!inversions.length && <li className="text-muted">Voicing piano untuk {chord} belum tersedia.</li>}
            {inversions.map((v) => (
              <li key={v.label} className="rounded-lg bg-card p-5">
                <p className="mb-3 font-bold">{v.label}</p>
                <PianoDiagram left={v.left} right={v.right} />
                <Hands left={v.left} right={v.right} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function VoicingGrid({ voicings, highlight }: { voicings: GuitarVoicing[]; highlight?: boolean }) {
  if (!voicings.length) return <p className="text-muted">Belum ada diagram untuk chord ini.</p>;
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {voicings.map((v, i) => (
        <li key={v.frets.join() + v.baseFret + i} className={`flex flex-col items-center rounded-lg p-4 transition ${highlight ? "bg-black/30" : "bg-card hover:bg-card-hover"}`}>
          <GuitarDiagram v={v} size={1.1} notes />
          <p className="mt-1 text-center text-sm font-medium">
            {v.tag ?? (v.baseFret > 1 ? `Fret ${v.baseFret}` : "Posisi terbuka")}
            {v.capo && <span className="ml-1.5 rounded-full bg-white/10 px-1.5 py-0.5 text-[11px] font-bold uppercase">barre</span>}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Hands({ left, right }: { left: string[]; right: string[] }) {
  return (
    <p className="mt-3 text-sm text-muted">
      <span className="text-hot">■</span> Kiri: <b className="text-ink">{left.join(" ")}</b> · <span className="text-brand">■</span> Kanan:{" "}
      <b className="text-ink">{right.join(" ")}</b>
    </p>
  );
}

function SuffixChips({ suffixes, value, onPick, prefix = "" }: { suffixes: string[]; value: string; onPick: (s: string) => void; prefix?: string }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Jenis chord">
      {suffixes.map((s) => (
        <button
          key={s}
          onClick={() => onPick(s)}
          aria-pressed={value === s}
          className={`h-9 rounded-full px-4 text-sm font-semibold transition ${value === s ? "bg-ink text-app" : "bg-surface-2 hover:bg-[#333]"}`}
        >
          {prefix ? chordName(prefix, s) : label(s)}
        </button>
      ))}
    </div>
  );
}
