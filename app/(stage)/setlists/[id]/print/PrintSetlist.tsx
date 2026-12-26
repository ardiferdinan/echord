"use client";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { transposeKey } from "@/lib/chordpro";
import { fitColumns, shrinkLongLines } from "@/lib/fit";
import { useHydrated, useLocal, useSetlists, type SetlistItem } from "@/lib/storage";
import { ChordSheet, useSheetColors } from "@/components/ChordSheet";
import { TransposeControl } from "@/components/Controls";
import { FlowEditor } from "@/components/FlowEditor";
import { ChevronIcon, CloseIcon, PencilIcon } from "@/components/icons";
import { arranged } from "@/components/SetlistEditor";
import { SheetColorButton } from "@/components/SheetColors";
import { SendPdf } from "./SendPdf";

const BASE = 15; // px, about 11pt on paper
const LARGE = 21; // without covers: text starts this big and shrinks only as far as the page needs
const LINES = ".melody-line, .lyric-line, .plain-line, .chord-line";
const SMALL = 13; // below this a third column is worth it

const onResize = (cb: () => void) => {
  addEventListener("resize", cb);
  return () => removeEventListener("resize", cb);
};
/** Screens narrower than A4 show the sheet scaled down (only drawn smaller: its layout, and the print, stay the same). */
const useSheetScale = () => useSyncExternalStore(onResize, () => Math.min(1, document.documentElement.clientWidth / 794), () => 1);

/** A4 sheets, one song per page; a long song goes to two or three columns and shrinks until it fits. */
export function PrintSetlist({ id }: { id: string }) {
  const [setlists, setSetlists] = useSetlists();
  const hydrated = useHydrated();
  const [cover, setCover] = useLocal("echord:print-cover", true);
  const [colors] = useSheetColors();
  const scale = useSheetScale();
  const [editing, setEditing] = useState<string | null>(null); // item id
  const setlist = setlists.find((s) => s.id === id);
  if (!hydrated) return null;
  if (!setlist) return <p className="p-8 text-muted">Setlist tidak ditemukan di browser ini.</p>;

  // the same copy the setlist editor and the stage use
  const patch = (itemId: string, p: Partial<SetlistItem>) =>
    setSetlists((all) => all.map((s) => (s.id === id ? { ...s, items: s.items.map((it) => (it.id === itemId ? { ...it, ...p } : it)), updatedAt: Date.now() } : s)));
  const edited = setlist.items.find((it) => it.id === editing);

  return (
    <div className="print-root min-h-svh bg-[#3a3a3a] pb-10" style={{ ["--sheet-scale" as string]: scale }}>
      <div className="print-hide sticky top-0 z-10 flex flex-wrap items-center gap-3 bg-panel px-4 py-3">
        <Link href={`/setlists/${id}`} className="btn h-10 max-sm:px-4" aria-label="Kembali"><span className="sm:hidden"><ChevronIcon className="size-4" /></span><span className="max-sm:hidden">Kembali</span></Link>
        <p className="min-w-0 flex-1 truncate text-sm text-muted max-sm:hidden">
          {setlist.name} · {setlist.items.length} lagu · satu lagu per lembar A4
        </p>
        <div className="inline-flex h-10 shrink-0 items-center rounded-full bg-surface-2 p-1 text-sm font-bold max-sm:order-1 max-sm:w-full" role="group" aria-label="Cover lagu di PDF">
          {[true, false].map((v) => (
            <button key={String(v)} type="button" onClick={() => setCover(v)} aria-pressed={cover === v} title={v ? "Cover lagu di kepala halaman" : "Kepala halaman ringkas, chord dan lirik lebih besar"} className={`h-full rounded-full px-4 transition max-sm:flex-1 ${cover === v ? "bg-ink text-app" : "text-muted hover:text-ink"}`}>
              {v ? "Dengan cover" : "Tanpa cover"}
            </button>
          ))}
        </div>
        <SheetColorButton light className="!bg-white max-sm:ml-auto" />
        <button type="button" onClick={() => print()} className="btn h-10 max-sm:px-4">Cetak</button>
        <SendPdf name={setlist.name} stamp={JSON.stringify([setlist.updatedAt, cover, colors])} />
      </div>
      {edited && <EditPanel key={edited.id} item={edited} onChange={(p) => patch(edited.id, p)} onClose={() => setEditing(null)} />}
      {setlist.items.map((item, n) => (
        <Page key={item.id} item={item} n={n + 1} total={setlist.items.length} setName={setlist.name} cover={cover} onEdit={() => setEditing(item.id)} />
      ))}
    </div>
  );
}

/** The song's parts, chords and lyrics, edited beside its page: every change shows on the sheet at once. */
function EditPanel({ item, onChange, onClose }: { item: SetlistItem; onChange: (p: Partial<SetlistItem>) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
    document.getElementById(`print-${item.id}`)?.scrollIntoView({ block: "start" });
  }, [item.id]);
  // a medley: each of its songs has its own parts and key
  const songs = item.parts?.length
    ? item.parts.map((p, k) => ({ song: p, set: (x: Partial<SetlistItem>) => onChange({ parts: item.parts!.map((o, j) => (j === k ? { ...o, ...x } : o)) }) }))
    : [{ song: item, set: onChange }];
  return (
    <dialog
      ref={dialog}
      onClose={(e) => e.target === e.currentTarget && onClose()}
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      aria-label={`Edit bagian ${item.title}`}
      className="print-hide m-0 ml-auto h-dvh max-h-none w-full max-w-[560px] overflow-y-auto overscroll-contain bg-panel text-ink backdrop:bg-black/40"
    >
      <div className="sticky top-0 z-10 flex items-center gap-3 bg-panel px-4 py-3">
        <h2 className="min-w-0 flex-1 truncate text-lg font-black">{item.title}</h2>
        <button type="button" onClick={() => dialog.current?.close()} className="btn-icon" aria-label="Tutup"><CloseIcon className="size-5" /></button>
      </div>
      <div className="space-y-6 px-4 pb-10">
        <p className="text-xs text-muted">Perubahan langsung terlihat di lembar cetak dan tersimpan di setlist ini. Lagu aslinya tidak berubah.</p>
        {songs.map(({ song, set }, k) => (
          <section key={song.id}>
            <div className="mb-3 flex items-center gap-3">
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{songs.length > 1 ? `${k + 1}. ${song.title}` : "Kunci"}</span>
              <TransposeControl value={song.transpose} onChange={(n) => set({ transpose: n })} originalKey={song.originalKey} />
            </div>
            <FlowEditor item={song} onChange={set} />
          </section>
        ))}
      </div>
    </dialog>
  );
}

function Page({ item, n, total, setName, cover, onEdit }: { item: SetlistItem; n: number; total: number; setName: string; cover: boolean; onEdit: () => void }) {
  const body = useRef<HTMLDivElement>(null);
  const key = item.originalKey ? transposeKey(item.originalKey, item.transpose) : null;
  const sections = arranged(item);

  // fit: the largest text in one or two columns; a long song that would get small text may use three
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    const sheet = el.firstElementChild as HTMLElement;
    sheet.querySelectorAll<HTMLElement>(LINES).forEach((l) => (l.style.fontSize = "")); // from an earlier fit
    const largest = () => {
      const r = fitColumns(el, sheet, { start: cover ? BASE : LARGE, min: SMALL, whole: ".melody-line" });
      return r.fits ? r : fitColumns(el, sheet, { start: SMALL, min: 6, maxCols: 3, whole: ".melody-line" });
    };
    // up to an eighth smaller if that keeps every line on one row; else the largest text, and only the lines that are too long get smaller
    const { font } = largest();
    if (!fitColumns(el, sheet, { start: font, min: Math.max(9.5, font * 0.87), maxCols: font < SMALL ? 3 : 2, whole: LINES }).fits) shrinkLongLines(sheet, largest().font, LINES);
  }, [item, cover]);

  return (
    <>
    <div id={`print-${item.id}`} className="print-hide mx-auto mt-8 flex max-w-[210mm] scroll-mt-20 items-center gap-3 px-4 max-sm:scroll-mt-32 lg:px-0">
      <button type="button" onClick={onEdit} className="btn h-9 bg-panel" aria-label={`Edit bagian ${item.title}`}><PencilIcon className="size-4" />Edit bagian</button>
      <span className="min-w-0 truncate text-sm font-semibold text-white/80">{n}. {item.title}</span>
    </div>
    <article className="print-page relative flex flex-col bg-white text-[#111] shadow-2xl">
      {!cover ? (
        // one slim row: the height the cover took goes to the chords and lyrics
        <header className="mb-[3mm] flex items-baseline gap-[3mm] border-b-2 border-[#111] pb-[1.5mm]">
          <h1 className="text-[18px] font-black leading-tight tracking-[-0.02em]">{item.title}</h1>
          <p className="min-w-0 flex-1 text-[11px] text-[#444]">{[item.artist, item.notes].filter(Boolean).join(" · ")}</p>
          <p className="shrink-0 text-[10px] text-[#666]">{setName} · {n}/{total}</p>
          {key && <p className="shrink-0 text-[18px] font-black leading-tight">Kunci {key}</p>}
        </header>
      ) : (
      <header className="mb-[5mm] flex items-end gap-[4mm] border-b-2 border-[#111] pb-[3mm]">
        {item.artwork && (
          // eslint-disable-next-line @next/next/no-img-element -- plain img prints reliably (no lazy loading)
          <img src={item.artwork} alt="" className="size-[22mm] shrink-0 rounded-[2mm] object-cover" />
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-[22px] font-black leading-tight tracking-[-0.02em]">{item.title}</h1>
          <p className="mt-1 text-[12px] text-[#444]">
            {item.artist}
            {item.notes && <> · {item.notes}</>}
          </p>
        </div>
        <div className="shrink-0 text-right">
          {key && <p className="text-[20px] font-black">Kunci {key}</p>}
          <p className="text-[10px] text-[#666]">{setName} · {n}/{total}</p>
        </div>
      </header>
      )}
      <div ref={body} className="print-body flow min-h-0 flex-1 overflow-hidden">
        <ChordSheet sections={sections} fontSize={BASE} interactive={false} />
      </div>
    </article>
    </>
  );
}
