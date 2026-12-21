// Loading placeholders shaped like the content they stand in for, with the same breakpoints, so nothing jumps
// when the real page arrives. Server-safe (no hooks); decorative, hidden from screen readers.
import type { CSSProperties, ReactNode } from "react";

const Bone = ({ className = "", style }: { className?: string; style?: CSSProperties }) => <span style={style} className={`block animate-pulse rounded bg-white/10 ${className}`} />;
const Wrap = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div aria-hidden className={className}>{children}</div>
);

/** Same grid as TrackList: # · cover + title/artist · album (md+) · key. */
export function TrackRowsSkeleton({ rows = 8, header = true, artist = true }: { rows?: number; header?: boolean; artist?: boolean }) {
  const cols = "grid-cols-[2.5rem_minmax(0,1fr)_auto] md:grid-cols-[2.5rem_minmax(0,4fr)_minmax(0,3fr)_8.5rem]";
  return (
    <Wrap>
      {header && (
        <div className={`mb-2 hidden items-center gap-4 border-b border-line px-4 py-2 md:grid ${cols}`}>
          <Bone className="ml-auto h-3 w-3" /><Bone className="h-3 w-12" /><Bone className="h-3 w-14" /><Bone className="ml-auto mr-10 h-3 w-10" />
        </div>
      )}
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`grid items-center gap-3 px-2 py-2 sm:gap-4 sm:px-4 ${cols}`}>
          <Bone className="ml-auto h-3.5 w-4" />
          <span className="flex min-w-0 items-center gap-3">
            <Bone className="size-10 shrink-0 sm:size-12" />
            <span className="grid min-w-0 flex-1 gap-2">
              <Bone className="h-4" style={{ width: `${45 + ((i * 37) % 40)}%` }} />
              {artist && <Bone className="h-3 w-1/3" />}
            </span>
          </span>
          <Bone className="hidden h-3 w-1/2 md:block" />
          <Bone className="ml-auto h-4 w-6 md:mr-10" />
        </div>
      ))}
    </Wrap>
  );
}

/** Same columns as Shelf (44% / 30% / 23% / 196px), square or round covers. */
export function ShelfSkeleton({ round = false, title = "w-56" }: { round?: boolean; title?: string }) {
  return (
    <Wrap className="mt-8">
      <div className="mb-3 flex items-end justify-between px-1"><Bone className={`h-7 ${title}`} /><Bone className="h-4 w-24" /></div>
      <div className="-mx-3 grid auto-cols-[44%] grid-flow-col overflow-hidden pb-3 sm:auto-cols-[30%] md:auto-cols-[23%] lg:auto-cols-[196px]">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="min-w-0 p-3">
            <Bone className={`aspect-square w-full ${round ? "rounded-full" : "rounded-md"}`} />
            <Bone className="mt-3 h-4 w-4/5" />
            <Bone className="mt-2 h-3 w-1/2" />
          </div>
        ))}
      </div>
    </Wrap>
  );
}

export const HomeSkeleton = () => (
  <>
    <ShelfSkeleton />
    <ShelfSkeleton round title="w-24" />
    <ShelfSkeleton title="w-44" />
  </>
);

/** Page header over a gradient: cover (square or round) beside the title; stacked on phones. */
function HeaderSkeleton({ cover, round = false, center = false, from = "from-[#2a2a2a]" }: { cover: string; round?: boolean; center?: boolean; from?: string }) {
  return (
    <div className={`-mx-4 -mt-16 flex flex-col gap-5 bg-gradient-to-b ${from} to-panel px-4 pb-6 pt-24 sm:-mx-6 sm:flex-row sm:items-end sm:gap-6 sm:px-6 ${center ? "items-center sm:items-end" : ""}`}>
      <Bone className={`shrink-0 shadow-2xl shadow-black/60 ${cover} ${round ? "rounded-full" : "rounded-md"}`} />
      <div className={`grid w-full min-w-0 flex-1 gap-3 ${center ? "justify-items-center sm:justify-items-start" : ""}`}>
        <Bone className="h-3.5 w-12" />
        <Bone className="h-10 w-4/5 max-w-xl sm:h-16" />
        <Bone className="h-3.5 w-2/3 max-w-sm" />
      </div>
    </div>
  );
}

/** Song page: header, the sticky action row, the shapes button (below xl), chord sheet and the shapes rail (xl). */
export function SongSkeleton() {
  return (
    <Wrap>
      <HeaderSkeleton cover="size-44 sm:size-[232px]" />
      <div className="flex items-center gap-2 py-3 sm:gap-4 sm:py-4">
        <Bone className="size-14 shrink-0 rounded-full" />
        <Bone className="size-11 shrink-0 rounded-full" />
        <Bone className="h-10 w-36 rounded-full max-sm:ml-auto" />
        <Bone className="size-10 rounded-full sm:hidden" />
        <Bone className="hidden h-10 w-28 rounded-full sm:block" />
        <Bone className="hidden h-10 w-24 rounded-full sm:block" />
        <Bone className="hidden size-10 rounded-full sm:block" />
      </div>
      <div className="mt-4 grid gap-10 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <Bone className="mb-6 h-10 w-64 max-w-full rounded-full xl:hidden" />
          {[0, 1].map((s) => (
            <div key={s} className="mb-8">
              <Bone className="mb-4 h-6 w-16 rounded-md" />
              {[70, 55, 80, 60].map((w, i) => (
                <div key={i} className="mb-3 grid gap-2">
                  <Bone className="h-4" style={{ width: `${w * 0.6}%` }} />
                  <Bone className="h-4" style={{ width: `${w}%` }} />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="hidden h-96 animate-pulse rounded-lg bg-card xl:block" />
      </div>
    </Wrap>
  );
}

export function ArtistSkeleton() {
  return (
    <Wrap>
      <HeaderSkeleton cover="size-40 sm:size-52" round center from="from-[#3a3a3a]" />
      <div className="py-6"><Bone className="size-14 rounded-full" /></div>
      <Bone className="mb-4 mt-2 h-7 w-20" />
      <TrackRowsSkeleton artist={false} />
    </Wrap>
  );
}

export function GenreSkeleton() {
  return (
    <Wrap>
      <div className="-mx-4 -mt-16 grid gap-3 bg-gradient-to-b from-[#3a3a3a] to-panel px-4 pb-6 pt-28 sm:-mx-6 sm:px-6">
        <Bone className="h-3.5 w-14" />
        <Bone className="h-12 w-2/3 max-w-lg sm:h-20" />
        <Bone className="h-3.5 w-24" />
      </div>
      <div className="py-6"><Bone className="size-14 rounded-full" /></div>
      <TrackRowsSkeleton />
    </Wrap>
  );
}

/** All songs: title + count, the A–Z chips (a scrolling row on phones, wrapped wider), track list. */
export function SongsSkeleton() {
  return (
    <Wrap className="pt-2">
      <div className="flex items-end justify-between gap-2 pt-4"><Bone className="h-9 w-48 sm:h-10" /><Bone className="h-3.5 w-20" /></div>
      <div className="-mx-4 mt-5 flex gap-2 overflow-hidden px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Bone className="h-8 w-16 shrink-0 rounded-full" />
        {Array.from({ length: 26 }, (_, i) => <Bone key={i} className="size-8 shrink-0 rounded-full" />)}
      </div>
      <div className="mt-6"><TrackRowsSkeleton rows={10} /></div>
    </Wrap>
  );
}

/** Search without a query: the genre tiles. */
export function BrowseSkeleton() {
  return (
    <Wrap className="pt-4">
      <Bone className="h-7 w-40" />
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
        {Array.from({ length: 12 }, (_, i) => <Bone key={i} className="aspect-[16/10] rounded-lg" />)}
      </div>
    </Wrap>
  );
}

/** Search results: kind chips, top result card + four songs (side by side on lg), artists shelf. */
export function ResultsSkeleton() {
  return (
    <Wrap className="pt-2">
      <div className="flex gap-2 pt-2">{["w-16", "w-14", "w-14"].map((w, i) => <Bone key={i} className={`h-8 rounded-full ${w}`} />)}</div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <Bone className="mb-3 h-7 w-36" />
          <div className="rounded-lg bg-card p-5">
            <Bone className="size-24 rounded-md" />
            <Bone className="mt-5 h-8 w-3/5" />
            <Bone className="mt-3 h-5 w-2/5 rounded-full" />
          </div>
        </div>
        <div className="min-w-0">
          <Bone className="mb-3 h-7 w-20" />
          <TrackRowsSkeleton rows={4} />
        </div>
      </div>
      <ShelfSkeleton round title="w-24" />
    </Wrap>
  );
}

/** Setlists page cards (client-rendered, before the browser's copy is read). */
export function SetlistCardsSkeleton() {
  return (
    <Wrap className="-mx-3 mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="p-3">
          <Bone className="aspect-square w-full rounded-md" />
          <Bone className="mt-3 h-4 w-3/4" />
          <Bone className="mt-2 h-3 w-1/3" />
        </div>
      ))}
    </Wrap>
  );
}

/** One setlist (editor or a shared link): cover + title, the actions, song rows. */
export function SetlistSkeleton({ shared = false }: { shared?: boolean }) {
  return (
    <Wrap>
      {shared ? (
        <div className="flex flex-col gap-5 pt-6 sm:flex-row sm:items-end">
          <Bone className="size-40 shrink-0 rounded-md sm:size-48" />
          <div className="grid w-full flex-1 gap-3"><Bone className="h-3.5 w-28" /><Bone className="h-10 w-3/4 max-w-lg sm:h-14" /><Bone className="h-3.5 w-1/2 max-w-xs" /></div>
        </div>
      ) : (
        <HeaderSkeleton cover="size-48 max-sm:self-center sm:size-[232px]" from="from-[#2a4d3a]" />
      )}
      <div className={`flex items-center gap-2 sm:gap-4 ${shared ? "mt-6 mb-6" : "py-4 sm:py-6"}`}>
        {shared ? (
          <><Bone className="h-12 w-36 rounded-full" /><Bone className="h-10 w-36 rounded-full" /></>
        ) : (
          <><Bone className="size-14 shrink-0 rounded-full max-sm:order-last max-sm:ml-auto" /><Bone className="h-10 w-24 rounded-full" /><Bone className="h-10 w-16 rounded-full sm:w-28" /><Bone className="size-10 rounded-full" /></>
        )}
      </div>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="flex min-h-16 items-center gap-3 px-2 py-2 sm:px-3">
          <Bone className="h-3.5 w-4 shrink-0" />
          <Bone className="size-12 shrink-0" />
          <span className="grid min-w-0 flex-1 gap-2"><Bone className="h-4 w-1/2" /><Bone className="h-3 w-3/4" /></span>
          {!shared && <Bone className="hidden h-10 w-36 rounded-full sm:block" />}
          <Bone className="size-8 shrink-0 rounded-full" />
        </div>
      ))}
    </Wrap>
  );
}

/** Chord dictionary: chord tile + title, instrument toggle, root and quality chips. */
export function ChordsSkeleton() {
  return (
    <Wrap>
      <div className="-mx-4 -mt-16 flex flex-col gap-5 bg-gradient-to-b from-[#1e5a38] to-panel px-4 pb-6 pt-24 sm:-mx-6 sm:flex-row sm:items-end sm:px-6">
        <Bone className="size-36 shrink-0 rounded-md sm:size-48" />
        <div className="grid flex-1 gap-3"><Bone className="h-3.5 w-24" /><Bone className="h-10 w-4/5 max-w-lg sm:h-14" /><Bone className="h-10 w-40 rounded-full" /></div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">{Array.from({ length: 12 }, (_, i) => <Bone key={i} className="size-11 rounded-full" />)}</div>
      <div className="mt-4 flex flex-wrap gap-2">{Array.from({ length: 18 }, (_, i) => <Bone key={i} className="h-9 w-14 rounded-full" />)}</div>
    </Wrap>
  );
}

/** Account pages: cards of form fields. */
export function FormSkeleton({ cards = 2, wide = false }: { cards?: number; wide?: boolean }) {
  return (
    <Wrap className={`grid gap-6 ${wide ? "lg:grid-cols-[minmax(0,1fr)_380px]" : "max-w-xl"}`}>
      {Array.from({ length: cards }, (_, i) => (
        <div key={i} className="grid gap-3 rounded-lg bg-card p-5">
          <Bone className="h-5 w-32" />
          <Bone className="h-11 w-full rounded-md" />
          <Bone className="h-11 w-full rounded-md" />
          <Bone className="h-10 w-28 rounded-full" />
        </div>
      ))}
    </Wrap>
  );
}

/** Lesson: progress bar, unit tile + title, step text, widget card. */
export function LessonSkeleton() {
  return (
    <Wrap>
      <div className="flex items-center gap-3"><Bone className="size-10 shrink-0 rounded-full" /><Bone className="h-1.5 flex-1 rounded-full" /></div>
      <div className="mt-6 flex items-center gap-4"><Bone className="size-16 shrink-0 rounded-lg sm:size-20" /><div className="grid flex-1 gap-2"><Bone className="h-3.5 w-24" /><Bone className="h-6 w-56 max-w-full" /></div></div>
      <div className="mt-8 grid gap-3"><Bone className="h-3.5 w-28" /><Bone className="h-9 w-72 max-w-full" /><Bone className="h-4 w-full max-w-2xl" /><Bone className="h-4 w-4/5 max-w-xl" /></div>
      <Bone className="mt-6 h-64 rounded-xl" />
    </Wrap>
  );
}
