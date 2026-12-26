"use client";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { transposeKey } from "@/lib/chordpro";
import { fitColumns } from "@/lib/fit";
import { useHydrated, useLocal, useSetlists, type SetlistItem } from "@/lib/storage";
import { ChordSheet } from "@/components/ChordSheet";
import { arranged } from "@/components/SetlistEditor";

const BASE = 15; // px, about 11pt on paper
const LARGE = 21; // without covers: text starts this big and shrinks only as far as the page needs
const SMALL = 13; // below this a third column is worth it

/** A4 sheets, one song per page; a long song goes to two or three columns and shrinks until it fits. */
export function PrintSetlist({ id }: { id: string }) {
  const [setlists] = useSetlists();
  const hydrated = useHydrated();
  const [cover, setCover] = useLocal("echord:print-cover", true);
  const setlist = setlists.find((s) => s.id === id);
  if (!hydrated) return null;
  if (!setlist) return <p className="p-8 text-muted">Setlist tidak ditemukan di browser ini.</p>;

  return (
    <div className="print-root min-h-svh bg-[#3a3a3a] pb-10">
      <div className="print-hide sticky top-0 z-10 flex flex-wrap items-center gap-3 bg-panel px-4 py-3">
        <Link href={`/setlists/${id}`} className="btn h-10">Kembali</Link>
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
        <button type="button" onClick={() => print()} className="btn btn-primary h-10 max-sm:ml-auto">Cetak / simpan PDF</button>
      </div>
      {setlist.items.map((item, n) => (
        <Page key={item.id} item={item} n={n + 1} total={setlist.items.length} setName={setlist.name} cover={cover} />
      ))}
    </div>
  );
}

function Page({ item, n, total, setName, cover }: { item: SetlistItem; n: number; total: number; setName: string; cover: boolean }) {
  const body = useRef<HTMLDivElement>(null);
  const key = item.originalKey ? transposeKey(item.originalKey, item.transpose) : null;
  const sections = arranged(item);

  // fit: the largest text in one or two columns; a long song that would get small text may use three
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    const sheet = el.firstElementChild as HTMLElement;
    if (!fitColumns(el, sheet, { start: cover ? BASE : LARGE, min: SMALL, whole: ".melody-line" }).fits) fitColumns(el, sheet, { start: SMALL, min: 6, maxCols: 3, whole: ".melody-line" });
  }, [item, cover]);

  return (
    <article className="print-page mx-auto mt-8 flex flex-col bg-white text-[#111] shadow-2xl">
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
  );
}
