"use client";
import Image from "next/image";
import Link from "next/link";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { fitColumns, fitSideways, LINES } from "@/lib/fit";
import { detectKey, transposeKey } from "@/lib/chordpro";
import { useLocal, useSetlists, type Setlist, type SetlistItem } from "@/lib/storage";
import { ChordSheet } from "@/components/ChordSheet";
import { arranged } from "@/components/SetlistEditor";
import { ChordShapes } from "@/components/ChordShapes";
import { SheetColorButton } from "@/components/SheetColors";
import { Popover } from "@/components/Popover";
import { ArrowRightIcon, ChevronIcon, SlidersIcon, ChordIcon, CloseIcon, ColumnsIcon, DotsIcon, MoonIcon, SunIcon, ExpandIcon, MinusIcon, NoteIcon, PauseIcon, PlayIcon, PlusIcon } from "@/components/icons";

type WebkitDoc = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
type WebkitEl = HTMLElement & { webkitRequestFullscreen?: () => void };
/** Full screen on and off; iPad browsers (all WebKit, Brave too) only have the webkit-prefixed API. false = not supported. */
function toggleFullscreen() {
  const d = document as WebkitDoc, el = document.documentElement as WebkitEl;
  if (d.fullscreenElement ?? d.webkitFullscreenElement) {
    if (d.exitFullscreen) d.exitFullscreen();
    else d.webkitExitFullscreen?.();
    return true;
  }
  if (el.requestFullscreen) el.requestFullscreen().catch(() => el.webkitRequestFullscreen?.());
  else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  else return false;
  return true;
}

/** Stage for a setlist saved in this browser. */
export function LocalStage({ id }: { id: string }) {
  const [setlists, setSetlists] = useSetlists();
  const setlist = setlists.find((s) => s.id === id);
  // a key change on stage is saved to the setlist (the editor and the PDF follow)
  const onTranspose = (itemId: string, p: KeyPatch) =>
    setSetlists((all) => all.map((s) => (s.id === id ? { ...s, items: s.items.map((it) => (it.id === itemId ? { ...it, ...p } : it)), updatedAt: Date.now() } : s)));
  return setlist ? <Stage setlist={setlist} backHref={`/setlists/${id}`} printHref={`/setlists/${id}/print`} editHref={(itemId) => `/setlists/${id}?edit=${itemId}`} onTranspose={onTranspose} /> : null;
}

/** A control in the phone sheet: a round button (filled when on) with its name under it. */
function Tile({ label, on, disabled, onClick, children }: { label: string; on?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} className="group grid justify-items-center gap-1 disabled:opacity-30">
      <span className="grid size-11 place-items-center rounded-full bg-ink/10 font-bold transition group-active:scale-90 group-aria-pressed:bg-ink group-aria-pressed:text-app">{children}</span>
      <span className="text-[11px] text-muted group-aria-pressed:text-ink">{label}</span>
    </button>
  );
}

/** A key change: a song's transpose, or a medley's songs each with their own. */
type KeyPatch = Partial<Pick<SetlistItem, "transpose" | "parts">>;

/** onTranspose: save key changes (own setlist); without it (shared link) they only last while the stage is open. */
export function Stage({ setlist, backHref, printHref, editHref, onTranspose }: { setlist: Setlist; backHref: string; printHref?: string; editHref?: (itemId: string) => string; onTranspose?: (itemId: string, p: KeyPatch) => void }) {
  const [i, setI] = useState(0);
  const [font, setFont] = useLocal("echord:stage-font", 24);
  const [numbers, setNumbers] = useLocal("echord:numbers", false); // same choice as the song page
  const [speed, setSpeed] = useLocal("echord:scroll-speed", 20); // px per second
  const [scrolling, setScrolling] = useState(false);
  const [shapes, setShapes] = useLocal("echord:stage-shapes", false); // chord shapes panel
  const [all, setAll] = useLocal("echord:stage-all", false);
  const [bare, setBare] = useLocal("echord:stage-bare", false);
  const [bars, setBars] = useLocal("echord:stage-bars", false); // chords only, as bars (| G | D |), no lyrics
  const [fab, setFab] = useState(true); // phones: the floating button steps aside while reading down the sheet
  const lastTop = useRef(0);
  const [bar, setBar] = useState(false); // phones: the control sheet, opened with the floating button
  const [light, setLight] = useLocal("echord:stage-light", false); // white page instead of black (bright rooms, daylight) // "show all": the whole song fitted on screen, no scrolling
  const fitBox = useRef<HTMLDivElement>(null);
  const [fsTip, setFsTip] = useState(false); // browser without the Fullscreen API (iPhone)
  const box = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState<Record<string, KeyPatch>>({}); // key changes on a shared setlist (not saved)
  const items = setlist.items.map((it) => ({ ...it, ...shift[it.id] }));
  const patchKey = (p: KeyPatch) => {
    if (!item) return;
    if (onTranspose) onTranspose(item.id, p);
    else setShift((m) => ({ ...m, [item.id]: { ...m[item.id], ...p } }));
  };
  // a medley moves every song by the same step, each keeps its own key
  const transpose = (t: number) =>
    item?.parts?.length ? patchKey({ parts: item.parts.map((x) => ({ ...x, transpose: x.transpose + t - item.transpose })) }) : patchKey({ transpose: t });
  const item = items[i];
  const next = items[i + 1];

  const go = (n: number) => {
    if (n < 0 || n >= items.length) return;
    setI(n);
    setScrolling(false);
    box.current?.scrollTo({ top: 0 });
  };


  // auto-scroll
  useEffect(() => {
    if (!scrolling) return;
    let raf = 0, last = performance.now(), acc = 0;
    const tick = (t: number) => {
      const el = box.current;
      if (!el) return;
      acc += ((t - last) / 1000) * speed;
      last = t;
      if (acc >= 1) {
        el.scrollTop += Math.floor(acc);
        acc -= Math.floor(acc);
      }
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) return setScrolling(false);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [scrolling, speed]);

  // keyboard & Bluetooth page-turner pedals (they send PageDown / arrows)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = box.current;
      if (!el || (e.target as HTMLElement).tagName === "INPUT") return;
      if (e.key === "ArrowRight") go(i + 1);
      else if (e.key === "ArrowLeft") go(i - 1);
      else if (e.key === " ") {
        e.preventDefault();
        if (!all) setScrolling((s) => !s);
      }
      else if (e.key === "PageDown" || e.key === "ArrowDown") {
        e.preventDefault();
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 4) go(i + 1);
        else el.scrollBy({ top: el.clientHeight * 0.8, behavior: "smooth" });
      } else if (e.key === "PageUp" || e.key === "ArrowUp") {
        e.preventDefault();
        if (el.scrollTop <= 0) go(i - 1);
        else el.scrollBy({ top: -el.clientHeight * 0.8, behavior: "smooth" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // every line on one row, in one text size (at most the A+ size); refit on resize.
  // show all: also fit the whole song into the space left on screen, in more columns
  useLayoutEffect(() => {
    const el = fitBox.current;
    if (!el) return;
    const sheet = el.firstElementChild as HTMLElement;
    const fit = () => {
      if (!all) {
        // a line too long even at 11px wraps, at the chosen size
        if (!fitColumns(el, sheet, { start: font, min: 11, maxCols: 1, whole: LINES }).fits) sheet.style.fontSize = `${font}px`;
        return;
      }
      el.style.overflowX = "hidden";
      // phones: always the whole song on one screen, however small the text gets
      const phone = Math.min(window.innerWidth, window.innerHeight) < 600;
      if (phone && fitColumns(el, sheet, { start: font, min: 4, maxCols: Math.max(2, Math.floor(el.clientWidth / 150)), whole: LINES }).fits) return;
      // about one column per 300px (2 to 4); a song too long even then keeps its extra columns to the right, scrollable sideways
      const o = { start: font, min: 10, maxCols: Math.min(4, Math.max(2, Math.floor(el.clientWidth / 300))) };
      if (fitColumns(el, sheet, { ...o, whole: LINES }).fits) return;
      // (12px at most there: the point is seeing much of the song at once)
      if (fitSideways(el, sheet, { ...o, start: Math.min(font, 12) }) || !fitColumns(el, sheet, o).fits) el.style.overflowX = "auto";
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => {
      ro.disconnect();
      // leave no fitted columns / font behind when "Semua" is switched off
      el.style.columnCount = el.style.overflowX = "";
      sheet.style.removeProperty("font-size");
    };
  }, [all, bare, bars, i, font, numbers, shapes, item?.id, item?.transpose, item?.content]);

  // swipe left/right
  const touch = useRef<{ x: number; y: number } | null>(null);

  const key = item?.originalKey ? transposeKey(item.originalKey, item.transpose) : null;
  // with the title hidden, a medley also drops its song-title rows (MEDLEY · Song · Kunci D)
  const sheet = item ? arranged(item).filter((x) => !(bare && x.heading)) : [];

  const keyControl = item && (
    <span className="inline-flex h-10 items-center gap-0.5 sm:ml-1 rounded-full bg-accent-soft p-1 text-accent" role="group" aria-label="Transpose">
      <button type="button" onClick={() => transpose(item.transpose - 1)} className="grid size-8 place-items-center rounded-full transition hover:bg-accent/15 active:scale-90" aria-label="Turun setengah nada" title="Turun setengah nada"><MinusIcon className="size-4" /></button>
      <button
        type="button"
        onClick={() => transpose(0)}
        disabled={item.transpose === 0}
        className="flex h-8 min-w-10 flex-1 items-center justify-center gap-1.5 rounded-full px-2 tabular-nums transition enabled:hover:bg-accent/15"
        title={item.transpose ? `Kembali ke kunci asli${item.originalKey ? ` (${item.originalKey})` : ""}` : "Kunci"}
        aria-live="polite"
      >
        <span className="text-[11px] font-semibold opacity-70">Kunci</span>
        {/* a medley: its songs' keys, once each (D → Eb), not D · D */}
        <span className="text-base font-black">{(item.parts?.length ? [...new Set(item.parts.map((x) => (x.originalKey ? transposeKey(x.originalKey, x.transpose) : "?")))].join(" → ") : key) ?? "–"}</span>
        {item.transpose !== 0 && <span className="text-[11px] font-bold opacity-70">{item.transpose > 0 ? "+" : ""}{item.transpose}</span>}
      </button>
      <button type="button" onClick={() => transpose(item.transpose + 1)} className="grid size-8 place-items-center rounded-full transition hover:bg-accent/15 active:scale-90" aria-label="Naik setengah nada" title="Naik setengah nada"><PlusIcon className="size-4" /></button>
    </span>
  );
  const toggleAll = () => {
    setScrolling(false);
    box.current?.scrollTo({ top: 0 });
    setAll(!all);
  };

  // phones (also on their side): every control in one sheet at the bottom, each with its name
  const panel = (
    <div role="dialog" aria-label="Kontrol stage" className="fixed inset-x-2 bottom-2 z-[60] rounded-2xl bg-card p-3 text-sm shadow-[0_10px_30px_rgb(0_0_0/0.55)] desk:hidden land:inset-x-auto land:right-2 land:w-[min(640px,calc(100vw-1rem))]">
      <div className="flex items-center gap-2 land:float-left land:w-[42%]">
        <Link href={backHref} className="flex h-10 shrink-0 items-center gap-1 rounded-full bg-ink/10 pl-2.5 pr-3.5 font-bold"><ChevronIcon className="size-4" />Keluar</Link>
        <p className="min-w-0 flex-1 truncate text-center font-bold"><span className="tabular-nums text-muted">{i + 1}/{items.length}</span> {item?.title}</p>
        <button type="button" onClick={() => setBar(false)} className="btn-icon size-10 bg-ink/10 land:hidden" aria-label="Tutup kontrol"><CloseIcon className="size-5" /></button>
      </div>
      <div className="mt-3 flex items-center gap-2 land:mt-0 land:pl-3">
        <button type="button" className="btn-icon size-10 bg-ink/10 text-ink" disabled={i === 0} onClick={() => go(i - 1)} aria-label="Lagu sebelumnya"><ChevronIcon className="size-5" /></button>
        <div className="flex min-w-0 flex-1 [&>span]:flex-1">{keyControl}</div>
        <button type="button" className="btn-icon size-10 bg-brand text-on-brand hover:text-on-brand" disabled={i >= items.length - 1} onClick={() => go(i + 1)} aria-label="Lagu berikutnya"><ChevronIcon dir="right" className="size-5" /></button>
        <button type="button" onClick={() => setBar(false)} className="btn-icon hidden size-10 bg-ink/10 land:grid" aria-label="Tutup kontrol"><CloseIcon className="size-5" /></button>
      </div>
      <div className="mt-3 grid clear-both grid-cols-4 gap-y-3 land:grid-cols-6 land:gap-y-2">
        <Tile label="Semua" on={all} onClick={() => { toggleAll(); setBar(false); }}><ColumnsIcon className="size-5" /></Tile>
        <Tile label="Auto-scroll" on={scrolling} disabled={all} onClick={() => { setScrolling(!scrolling); setBar(scrolling); }}>{scrolling ? <PauseIcon className="size-5" /> : <PlayIcon className="size-5" />}</Tile>
        <Tile label="Perkecil" disabled={all} onClick={() => setFont(Math.max(14, font - 2))}>A−</Tile>
        <Tile label="Perbesar" disabled={all} onClick={() => setFont(Math.min(48, font + 2))}>A+</Tile>
        <Tile label="Chord saja" on={bars} onClick={() => setBars(!bars)}><span className="text-xs">| G |</span></Tile>
        <Tile label="Chord angka" on={numbers} onClick={() => setNumbers(!numbers)}><span className="text-xs">123</span></Tile>
        <Tile label="Judul" on={!bare} onClick={() => setBare(!bare)}><NoteIcon className="size-5" /></Tile>
        <Tile label="Bentuk chord" on={shapes} onClick={() => setShapes(!shapes)}><ChordIcon className="size-5" /></Tile>
        <div className="grid justify-items-center gap-1"><SheetColorButton light={light} className="!size-11 bg-ink/10 !px-0" /><span className="text-[11px] text-muted">Warna</span></div>
        <Tile label="Latar putih" on={light} onClick={() => setLight(!light)}><SunIcon className="size-5" /></Tile>
        {printHref && <Link href={printHref} target="_blank" className="grid justify-items-center gap-1"><span className="grid size-11 place-items-center rounded-full bg-ink/10 text-xs font-bold">PDF</span><span className="text-[11px] text-muted">Cetak</span></Link>}
        <Tile label="Layar penuh" onClick={() => { if (!toggleFullscreen()) setFsTip(true); setBar(false); }}><ExpandIcon className="size-5" /></Tile>
      </div>
      {!all && (
        <label className="mt-3 flex items-center gap-3 text-xs text-muted land:mt-2">
          Kecepatan scroll
          <input type="range" min={5} max={80} value={speed} onChange={(e) => setSpeed(+e.target.value)} className="range flex-1" style={{ ["--fill" as string]: `${((speed - 5) / 75) * 100}%` }} />
        </label>
      )}
    </div>
  );

  // view settings, shown inline on wide screens and in the ⋯ menu on narrow ones
  const tools = (
    <>
      <button className="btn-icon" onClick={() => setLight(!light)} aria-pressed={light} aria-label={light ? "Latar hitam" : "Latar putih"} title={light ? "Latar hitam" : "Latar putih"}>
        {light ? <MoonIcon className="size-5" /> : <SunIcon className="size-5" />}
      </button>
      <button className="btn-icon" onClick={() => setFont(Math.max(14, font - 2))} aria-label="A− perkecil teks">A−</button>
      <button className="btn-icon" onClick={() => setFont(Math.min(48, font + 2))} aria-label="A+ perbesar teks">A+</button>
      <button className="grid h-11 shrink-0 place-items-center rounded-full px-3 font-bold transition hover:bg-white/10 aria-pressed:bg-ink aria-pressed:text-app sm:h-10" onClick={() => setNumbers(!numbers)} aria-pressed={numbers} title="Nama chord / chord angka">
        {numbers ? "123" : "Abc"}
      </button>
      <button className="grid h-11 shrink-0 place-items-center whitespace-nowrap rounded-full px-3 font-bold transition hover:bg-white/10 aria-pressed:bg-ink aria-pressed:text-app sm:h-10" onClick={() => setBars(!bars)} aria-pressed={bars} title={bars ? "Tampilkan lirik" : "Chord saja, per bar tanpa lirik"}>
        Chord saja
      </button>
      <button className="grid h-11 shrink-0 place-items-center rounded-full px-3 font-bold transition hover:bg-white/10 aria-pressed:bg-ink aria-pressed:text-app sm:h-10" onClick={() => setBare(!bare)} aria-pressed={!bare} title={bare ? "Tampilkan judul lagu" : "Sembunyikan judul lagu"}>
        Judul
      </button>
      <SheetColorButton light={light} />
      <button className="grid h-11 shrink-0 place-items-center rounded-full px-3 transition hover:bg-white/10 aria-pressed:bg-ink aria-pressed:text-app sm:h-10" onClick={() => setShapes(!shapes)} aria-pressed={shapes} aria-label="Bentuk chord" title="Bentuk chord">
        <ChordIcon className="size-5" />
      </button>
      {printHref && <Link href={printHref} target="_blank" className="grid h-11 shrink-0 place-items-center rounded-full px-3 font-bold transition hover:bg-white/10 sm:h-10" title="Cetak / simpan PDF">PDF</Link>}
    </>
  );

  return (
    <div className={`fixed inset-0 z-50 flex flex-col bg-panel text-ink ${light ? "stage-light" : ""}`}>
      {/* phones: one floating button opens the controls over the sheet, so the chords get the whole screen */}
      <button
        type="button"
        onClick={() => setBar(true)}
        aria-expanded={bar}
        aria-label="Buka kontrol"
        className={`fixed bottom-4 right-4 z-[55] grid size-12 place-items-center rounded-full bg-brand/90 text-on-brand shadow-lg shadow-black/40 backdrop-blur transition duration-300 active:scale-90 desk:hidden ${fab && !bar ? "" : "pointer-events-none translate-y-20 opacity-0"}`}
      >
        <SlidersIcon className="size-5" />
      </button>
      {bar && panel}
      {/* floating top pill: tablets and computers */}
      <div className="phone:hidden">
      <div className="stage-pill mx-3 mt-3 flex items-center gap-1 overflow-x-auto rounded-full bg-card p-1.5 pr-2 text-sm [scrollbar-width:none] sm:mx-6 sm:gap-1.5 [&>*]:shrink-0">
        <Link href={backHref} className="grid size-10 place-items-center rounded-full bg-black/40 text-muted hover:text-ink sm:size-10 [.stage-light_&]:bg-black/[0.07]" aria-label="Keluar stage mode"><CloseIcon className="size-5" /></Link>
        <span className="px-1 text-base font-bold tabular-nums sm:px-2 sm:text-lg">
          {String(i + 1).padStart(2, "0")}
          <span className="text-muted">/{String(items.length).padStart(2, "0")}</span>
        </span>
        <div className="hidden min-w-0 gap-1 md:flex" aria-hidden>
          {items.map((it, k) => (
            <button key={it.id} onClick={() => go(k)} tabIndex={-1} title={it.title} className={`h-2 rounded-full transition-all ${k === i ? "w-8 bg-brand" : k < i ? "w-2 bg-muted" : "w-2 bg-white/20"}`} />
          ))}
        </div>
        <button className="btn-icon disabled:opacity-30" disabled={i === 0} onClick={() => go(i - 1)} aria-label="Lagu sebelumnya" title="Lagu sebelumnya (←)">
          <ChevronIcon className="size-5" />
        </button>
        <button className="btn-icon bg-brand text-on-brand hover:brightness-110 disabled:opacity-30" disabled={i >= items.length - 1} onClick={() => go(i + 1)} aria-label="Lagu berikutnya" title="Lagu berikutnya (→)">
          <ChevronIcon dir="right" className="size-5" />
        </button>
        {keyControl}
        <span className="!shrink min-w-2 flex-1" />
        {!all && (
          <>
            <button className={`flex h-11 items-center gap-2 rounded-full px-3 font-bold transition sm:h-10 ${scrolling ? "bg-ink text-app" : "hover:bg-white/10"}`} onClick={() => setScrolling(!scrolling)} aria-pressed={scrolling} title="Auto-scroll (spasi)">
              {scrolling ? <PauseIcon className="size-4" /> : <PlayIcon className="size-4" />} <span className="hidden lg:inline">Auto-scroll</span>
            </button>
            <input type="range" min={5} max={80} value={speed} onChange={(e) => setSpeed(+e.target.value)} className="range hidden w-16 sm:block lg:w-24" style={{ ["--fill" as string]: `${((speed - 5) / 75) * 100}%` }} aria-label="Kecepatan auto-scroll" title="Kecepatan auto-scroll" />
          </>
        )}
        <button
          className={`flex h-11 items-center gap-2 rounded-full px-3 font-bold transition sm:h-10 ${all ? "bg-ink text-app" : "hover:bg-white/10"}`}
          onClick={toggleAll}
          aria-pressed={all}
          title="Tampilkan seluruh lagu dalam satu layar"
        >
          <ColumnsIcon className="size-4" /> <span className="hidden lg:inline">Semua</span>
        </button>
        <span className="mx-1 hidden h-6 w-px bg-white/10 lg:block" aria-hidden />
        {/* view settings: inline on wide screens, behind ⋯ on tablets in portrait and phones */}
        <div className="hidden items-center gap-1.5 lg:flex">{tools}</div>
        <Popover label="Pengaturan tampilan" buttonClass="btn-icon lg:hidden data-[open]:bg-white/10" button={<DotsIcon className="size-5" />} panelClass="w-auto max-w-[calc(100vw-16px)] p-2">
          {() => (
            <div className="flex flex-wrap items-center gap-1.5">{tools}</div>
          )}
        </Popover>
        <button className="btn-icon hidden sm:grid" onClick={() => toggleFullscreen() || setFsTip(true)} aria-label="Layar penuh" title="Layar penuh"><ExpandIcon className="size-5" /></button>
      </div>

      </div>
      {fsTip && (
        <div role="status" className="mx-3 mt-2 flex items-start gap-3 rounded-lg bg-card p-3 text-sm sm:mx-6">
          <p className="flex-1">Browser ini tidak mendukung layar penuh. Cara lain: buka menu <b>Bagikan</b> → <b>Tambah ke Layar Utama</b>, lalu buka Echord dari ikon itu. Tampilannya tanpa bar browser.</p>
          <button className="btn-icon size-8 sm:size-8" onClick={() => setFsTip(false)} aria-label="Tutup"><CloseIcon className="size-4" /></button>
        </div>
      )}
      <div
        ref={box}
        className={`flex-1 px-3 pt-5 sm:px-6 ${all ? "overflow-hidden pb-4 max-sm:pb-[4.5rem] land:pr-[4.5rem]" : "overflow-y-auto pb-28 sm:pb-16"}`}
        // reading down (by hand or auto-scroll) hides the floating button, a little back up shows it again
        onScroll={(e) => {
          const top = e.currentTarget.scrollTop, d = top - lastTop.current;
          if (Math.abs(d) < 6) return;
          lastTop.current = top;
          setFab(d < 0 || top < 40);
        }}
        // a tap on an empty spot of the sheet (not a chord or a link) brings it back, or puts it away
        onClick={(e) => !(e.target as HTMLElement).closest("button, a, input, label") && (bar ? setBar(false) : setFab(!fab))}
        onTouchStart={(e) => (touch.current = all && fitBox.current?.contains(e.target as Node) && fitBox.current.scrollWidth > fitBox.current.clientWidth ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={(e) => {
          const t = touch.current;
          if (!t) return;
          const dx = e.changedTouches[0].clientX - t.x, dy = e.changedTouches[0].clientY - t.y;
          if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) go(dx < 0 ? i + 1 : i - 1);
        }}
      >
        {item ? (
          <div className={`mx-auto ${all ? "h-full max-w-none" : shapes ? "max-w-6xl" : "max-w-4xl"} ${shapes ? "lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-8" : ""}`}>
          <div className={`min-w-0 ${all ? "flex h-full flex-col" : ""}`}>
            {!bare && (
              <header className={`flex items-end gap-4 sm:gap-5 ${all ? "stage-head-fit mb-4" : "mb-8"}`}>
                <span className="relative grid size-20 shrink-0 place-items-center overflow-clip rounded-md bg-gradient-to-br from-[#2f2f2f] to-[#1a1a1a] text-muted shadow-xl shadow-black/50 sm:size-24">
                  {item.artwork ? <Image src={item.artwork} alt="" fill sizes="96px" className="object-cover" /> : <NoteIcon className="size-8" />}
                </span>
                <div className="min-w-0">
                  <h1 className="text-[clamp(22px,2.6vw,34px)] font-black leading-tight tracking-[-0.03em]">{item.title}</h1>
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
                    {item.parts?.length ? (
                      <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold">Medley · {item.parts.length} lagu</span>
                    ) : key && <span className="rounded-full bg-accent-soft px-3 py-1.5 font-bold text-accent">Kunci {key}</span>}
                    {item.artist && <span className="font-semibold">{item.artist}</span>}
                    {editHref && <Link href={editHref(item.id)} data-edit className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-ink hover:bg-white/20">Edit lagu ini</Link>}
                  </p>
                </div>
              </header>
            )}
            {item.notes && <p className="mb-6 rounded-md bg-card px-4 py-3 text-base">{item.notes}</p>}
            {shapes && <ChordShapes sections={arranged(item)} className="mb-8 lg:hidden" />}
            {all ? (
              <div key="fit-box" ref={fitBox} className="flow min-h-0 flex-1 overflow-hidden px-2 [column-fill:auto] [column-gap:3rem] max-sm:[column-gap:1rem] [column-rule:1px_solid_rgb(255_255_255/.1)] sm:px-4">
                <ChordSheet key="fit" sections={sheet} fontSize={font} chordsOnly={bars} numberKey={numbers ? key || detectKey(arranged(item)) : undefined} />
              </div>
            ) : (
              <div key="scroll-box" ref={fitBox} className="px-2 sm:px-4">
                <ChordSheet key="scroll" sections={sheet} fontSize={font} chordsOnly={bars} numberKey={numbers ? key || detectKey(arranged(item)) : undefined} />
              </div>
            )}
            {next && !all && (
              <button onClick={() => go(i + 1)} className="group mt-12 flex w-full max-w-md items-center gap-4 rounded-lg bg-card p-4 text-left transition hover:bg-card-hover sm:ml-auto" aria-label={`Lagu berikutnya: ${next.title}`}>
                <span className="min-w-0 flex-1">
                  <span className="text-xs font-bold uppercase tracking-[0.1em] text-muted">Berikutnya</span>
                  <span className="mt-1 block truncate text-xl font-black tracking-[-0.03em]">{next.title}</span>
                  {next.originalKey && <span className="text-sm text-muted">Kunci {transposeKey(next.originalKey, next.transpose)}</span>}
                </span>
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand text-on-brand transition group-hover:scale-[1.06]" aria-hidden><ArrowRightIcon className="size-5" /></span>
              </button>
            )}
          </div>
          {shapes && (
            <aside className="hidden lg:block" aria-label="Bentuk chord">
              <ChordShapes sections={arranged(item)} className={all ? "max-h-full" : "sticky top-0"} />
            </aside>
          )}
          </div>
        ) : (
          <p className="text-center text-muted">Setlist kosong.</p>
        )}
      </div>

    </div>
  );
}
