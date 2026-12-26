"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, ViewTransition } from "react";
import { detectKey, lyricsOnly, lyricsText, parseSections, transposeKey, transposeSections, type Section } from "@/lib/chordpro";
import type { Song, Version } from "@/lib/db";
import { useRouter } from "next/navigation";
import { makePrimary } from "./actions";
import { sourceName } from "@/lib/sources";
import { useMe } from "@/lib/me";
import { useBandContext, useLocal } from "@/lib/storage";
import { ChordSheet } from "@/components/ChordSheet";
import { FontControl, NumbersControl, TransposeControl } from "@/components/Controls";
import { PlayButton } from "@/components/player/PlayButton";
import { AddToSetlist } from "@/components/AddToSetlist";
import { ChordShapes } from "@/components/ChordShapes";
import { SheetColorButton } from "@/components/SheetColors";
import { usePlayer } from "@/components/player/PlayerProvider";
import { CheckCircleIcon, ChordIcon, CloseIcon, CopyIcon, NoteIcon, SlidersIcon } from "@/components/icons";
import { Popover } from "@/components/Popover";
import { artistHref } from "@/components/library";

export function SongView({ song: base, versions = [] }: { song: Song; versions?: Version[] }) {
  // several sources for this song: the picked one's chords drive the whole page (and what goes into a setlist)
  const [vi, setVi] = useState(0);
  const v = versions[vi];
  const song: Song = v ? { ...base, content: v.content, original_key: v.original_key, bpm: v.bpm, source_url: v.source_url } : base;
  const router = useRouter();
  const me = useMe(); // changing the library's default source: super admin only
  const [swapping, setSwapping] = useState(false);
  const [swapError, setSwapError] = useState("");
  const pickVersion = (i: number) => {
    setVi(i);
    setTranspose(0); // each source has its own key
  };
  const primary = async () => {
    if (!v || vi === 0) return;
    setSwapping(true);
    setSwapError("");
    const r = await makePrimary(base.id, v.id);
    setSwapping(false);
    if (r.error) return setSwapError(r.error);
    setVi(0);
    router.refresh();
  };
  const [transpose, setTranspose] = useState(0);
  const [font, setFont] = useLocal("echord:font", 19);
  const [numbers, setNumbers] = useLocal("echord:numbers", false);
  const [ctx] = useBandContext();
  const target = song.original_key ? transposeKey(song.original_key, transpose) : undefined;
  const sections = useMemo(() => transposeSections(parseSections(song.content), transpose, target), [song.content, transpose, target]);
  const [wordsOnly, setWordsOnly] = useState(false);
  const words = useMemo(() => lyricsOnly(sections), [sections]);
  const playable = !!(song.preview_url || song.deezer_id);
  // picking a song starts its preview in the player bar
  const { cue } = usePlayer();
  // opened from the player's chord button (#chords): the main panel scrolls, not the window, so do it here
  useEffect(() => {
    if (location.hash === "#chords") document.getElementById("chords")?.scrollIntoView();
  }, [song.id]);
  useEffect(() => {
    if (playable) cue({ id: song.id, slug: song.slug, title: song.title, artist: song.artist, artwork_url: song.artwork_url });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per song; cue ignores the song already loaded
  }, [song.id, playable]);
  const meta = [song.album, song.release_year, target && `Kunci ${target}`, song.bpm && `${song.bpm} BPM`].filter(Boolean);

  const wordsToggle = (
    <button type="button" onClick={() => setWordsOnly(!wordsOnly)} aria-pressed={wordsOnly} title={wordsOnly ? "Tampilkan chord lagi" : "Sembunyikan chord"} className="h-10 shrink-0 whitespace-nowrap rounded-full bg-surface-2 px-4 text-sm font-bold text-muted transition hover:text-ink aria-pressed:bg-ink aria-pressed:text-app">
      Lirik saja
    </button>
  );
  const copyWords = <CopyLyrics text={`${song.title}${song.artist ? `\n${song.artist}` : ""}\n\n${lyricsText(sections)}`} />;

  const view = (
    <>
      <NumbersControl value={numbers} onChange={setNumbers} />
      {words.length > 0 && <>{wordsToggle}{copyWords}</>}
      <FontControl value={font} onChange={setFont} />
      <SheetColorButton className="bg-surface-2" />
      {song.apple_url && (
        <a href={song.apple_url} target="_blank" rel="noopener noreferrer" className="ml-auto shrink-0 text-sm font-bold text-muted hover:text-ink hover:underline">
          Apple Music ↗
        </a>
      )}
    </>
  );

  return (
    <article>
      {/* header: the cover, blurred, is the backdrop */}
      <header className="relative -mx-4 -mt-16 overflow-clip px-4 pb-6 pt-24 sm:-mx-6 sm:px-6">
        {song.artwork_url && (
          <Image src={song.artwork_url} alt="" fill sizes="100vw" aria-hidden className="scale-125 object-cover opacity-60 blur-3xl saturate-150" />
        )}
        <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/30 to-panel" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:gap-6">
          {song.artwork_url ? (
            <ViewTransition name={`cover-${song.id}`} share="morph" default="none">
              <Image src={song.artwork_url} alt={`Cover ${song.album ?? song.title}`} width={232} height={232} priority className="size-44 shrink-0 rounded-md object-cover shadow-2xl shadow-black/60 sm:size-[232px]" />
            </ViewTransition>
          ) : (
            <span className="grid size-44 shrink-0 place-items-center rounded-md bg-gradient-to-br from-[#3a3a3a] to-[#1a1a1a] text-6xl font-black text-muted shadow-2xl shadow-black/60 sm:size-[232px]">
              {song.original_key || <NoteIcon className="size-16" />}
            </span>
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold">Lagu</p>
            <h1 className="headline mt-2 text-[clamp(36px,6vw,88px)]">{song.title}</h1>
            <p className="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-ink/90">
              {song.artist ? (
                <Link href={artistHref(song.artist)} className="font-bold text-ink hover:underline">{song.artist}</Link>
              ) : (
                <span className="font-bold">Tanpa nama penyanyi</span>
              )}
              {meta.map((m) => (
                <span key={String(m)} className="before:mr-1.5 before:content-['•']">{m}</span>
              ))}
            </p>
          </div>
        </div>
      </header>

      {/* actions. Phones: play, add and key in one row; the view settings sit behind one button */}
      <div className="sticky top-16 z-20 -mx-4 flex items-center gap-2 bg-panel/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:gap-4 sm:overflow-x-auto sm:px-6 sm:py-4">
        {playable && <PlayButton track={song} size="lg" />}
        <AddToSetlist song={song} transpose={transpose} size="lg" />
        <span className="mx-1 hidden h-8 w-px shrink-0 bg-line sm:block" aria-hidden />
        <span className="max-sm:ml-auto"><TransposeControl value={transpose} onChange={setTranspose} originalKey={song.original_key} /></span>
        <span className="hidden sm:contents">{view}</span>
        <Popover label="Pengaturan tampilan" buttonClass="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-muted transition hover:text-ink data-[open]:text-ink sm:hidden" button={<SlidersIcon className="size-5" />} panelClass="w-[min(20rem,calc(100vw-16px))] p-4">
          {() => (
            <div className="grid gap-4 text-sm">
              <Row label="Chord"><NumbersControl value={numbers} onChange={setNumbers} /></Row>
              <Row label="Ukuran teks"><FontControl value={font} onChange={setFont} /></Row>
              <Row label="Warna teks"><SheetColorButton className="bg-surface-2" /></Row>
              {words.length > 0 && <Row label="Lirik"><span className="flex gap-2">{wordsToggle}{copyWords}</span></Row>}
              {song.apple_url && (
                <a href={song.apple_url} target="_blank" rel="noopener noreferrer" className="border-t border-line pt-3 font-bold text-muted hover:text-ink">Dengarkan di Apple Music ↗</a>
              )}
            </div>
          )}
        </Popover>
      </div>

      {versions.length > 1 && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm" role="group" aria-label="Sumber chord">
          <span className="font-semibold text-muted">Sumber chord:</span>
          {versions.map((x, i) => (
            <button key={x.id} type="button" onClick={() => pickVersion(i)} aria-pressed={vi === i} className="chip">
              {sourceName(x.source_url ?? null)}
              {i === 0 && <span className="ml-1 text-[11px] font-semibold opacity-70">utama</span>}
            </button>
          ))}
          {vi > 0 && me?.role === "superadmin" && (
            <button type="button" onClick={primary} disabled={swapping} className="btn h-8 px-3 text-xs sm:h-8" title="Versi ini yang tampil pertama dan dipakai di setlist">
              {swapping ? "Menyimpan…" : "Jadikan utama"}
            </button>
          )}
          {v?.source_url && (
            <a href={v.source_url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-muted hover:text-ink hover:underline">
              buka sumber ↗
            </a>
          )}
          {swapError && <span className="text-xs text-hot" role="alert">{swapError}</span>}
        </div>
      )}

      <div className="mt-4 grid gap-10 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          {/* below xl the shapes rail is hidden: the same panel opens from here as a sheet */}
          <ShapesSheet sections={sections} label={ctx.instrument === "piano" ? "Piano" : ctx.guitarType === "electric" ? "Gitar elektrik" : "Gitar akustik"} />
          <div id="chords" className="scroll-mt-40" />
          <ChordSheet sections={wordsOnly && words.length ? words : sections} fontSize={font} numberKey={numbers ? target || detectKey(sections) : undefined} />
        </div>
        <aside className="hidden xl:block" aria-label="Bentuk chord"><ChordShapes sections={sections} className="sticky top-40 max-h-[calc(100svh-16rem)]" /></aside>
      </div>
    </article>
  );
}


function CopyLyrics({ text }: { text: string }) {
  const [state, setState] = useState<"" | "ok" | "fail">("");
  const copy = async () => {
    setState(await navigator.clipboard.writeText(text).then(() => "ok" as const, () => "fail" as const));
    setTimeout(() => setState(""), 2000);
  };
  return (
    <button type="button" onClick={copy} aria-live="polite" className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-surface-2 px-4 text-sm font-bold text-muted transition hover:text-ink">
      {state === "ok" ? <CheckCircleIcon className="size-4" /> : <CopyIcon className="size-4" />}
      {state === "ok" ? "Tersalin" : state === "fail" ? "Gagal menyalin" : "Salin lirik"}
    </button>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="font-semibold">{label}</span>
      {children}
    </div>
  );
}

/** "Bentuk chord" for phones and tablets: every chord of the song with its suggested shape, in a bottom sheet. */
function ShapesSheet({ sections, label }: { sections: Section[]; label: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <div className="mb-6 xl:hidden">
      <button type="button" onClick={() => ref.current?.showModal()} className="btn h-10 gap-2 bg-surface-2 px-4 text-sm sm:h-10">
        <ChordIcon className="size-4" /> Lihat bentuk chord
        <span className="font-medium text-muted">· {label}</span>
      </button>
      <dialog
        ref={ref}
        aria-label="Bentuk chord"
        onClick={(e) => e.target === ref.current && ref.current.close()}
        className="m-auto w-full max-w-md bg-transparent p-0 text-ink backdrop:bg-black/60 max-sm:mb-0 max-sm:max-w-none"
      >
        <div className="relative">
          <button type="button" onClick={() => ref.current?.close()} aria-label="Tutup" className="btn-icon absolute right-2 top-2 z-10 text-muted hover:text-ink">
            <CloseIcon className="size-5" />
          </button>
          <ChordShapes sections={sections} className="max-h-[80svh] rounded-b-none pb-6 sm:rounded-b-lg" />
        </div>
      </dialog>
    </div>
  );
}
