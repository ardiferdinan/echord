"use client";
import Link from "next/link";
import { UNITS, allLessons, lessonId } from "@/lib/learn";
import { useHydrated, useLearnProgress as useProgress } from "@/lib/storage";
import { ArrowRightIcon, CheckCircleIcon, ChevronIcon, ChordIcon } from "../icons";
import { LearnHero, UnitArt } from "./Art";

export function LearnHome() {
  const [progress] = useProgress();
  const hydrated = useHydrated();
  const done = new Set(hydrated ? progress.done : []);
  const resume = (hydrated && allLessons.find((x) => x.id === progress.last && !done.has(x.id))) || allLessons.find((x) => !done.has(x.id)) || allLessons[0];
  const started = done.size > 0 || !!(hydrated && progress.last);

  return (
    <div>
      <header className="relative -mx-4 -mt-16 overflow-hidden bg-gradient-to-b from-[#3b2a7a] via-[#1d3b4f] to-panel px-4 pb-8 pt-24 sm:-mx-6 sm:px-6">
        <LearnHero className="pointer-events-none absolute -right-12 top-4 w-56 opacity-70 sm:-right-10 sm:top-10 sm:w-[28rem] sm:opacity-90 lg:right-4 lg:w-[34rem]" />
        <div className="relative max-w-xl">
          <p className="text-sm font-semibold">Echord Learn</p>
          <h1 className="headline mt-2 text-[clamp(40px,7vw,92px)]">Learn</h1>
          <p className="mt-3 text-[15px] text-ink/80 sm:text-base">Teori musik untuk pemain band: tangga nada, chord, sampai progresi. Interaktif, bisa didengar, dengan kuis singkat.</p>
          <p className="mt-3 text-sm text-ink/70">{allLessons.length} pelajaran · {done.size} selesai</p>
        </div>
      </header>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
        <Link href={`/learn/${resume.unit.id}/${resume.lesson.id}`} className="group flex items-center gap-4 rounded-xl bg-card p-3 pr-5 transition hover:bg-card-hover">
          <UnitArt art={resume.unit.art} color={resume.unit.color} className="size-20 shrink-0 rounded-lg sm:size-24" />
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold uppercase tracking-widest text-brand">{started ? "Continue learning" : "Mulai dari sini"}</span>
            <span className="mt-1 block truncate text-lg font-bold">{resume.lesson.title}</span>
            <span className="block truncate text-sm text-muted">{resume.unit.title} · {resume.lesson.blurb}</span>
          </span>
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand text-on-brand shadow-lg shadow-black/40 transition group-hover:scale-105">
            <ArrowRightIcon className="size-5" />
          </span>
        </Link>
        <Link href="/learn/chords" className="group flex items-center gap-4 rounded-xl bg-card p-3 pr-5 transition hover:bg-card-hover">
          <span className="grid size-20 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-[#1ed760] to-[#0e6b30] text-black sm:size-24">
            <ChordIcon className="size-10" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold uppercase tracking-widest text-muted">Referensi</span>
            <span className="mt-1 block text-lg font-bold">Chord Library</span>
            <span className="block truncate text-sm text-muted">Bentuk chord gitar dan piano, saran untuk bandmu</span>
          </span>
          <ArrowRightIcon className="size-5 shrink-0 text-muted transition group-hover:translate-x-1 group-hover:text-ink" />
        </Link>
      </div>

      <h2 className="mb-4 mt-10 text-2xl font-bold tracking-[-0.02em]">Units</h2>
      <ol className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-2">
        {UNITS.map((u, ui) => {
          const n = u.lessons.filter((l) => done.has(lessonId(u, l))).length;
          return (
            <li key={u.id} className="overflow-hidden rounded-xl bg-card">
              {/* collapsed by default, except the unit you are working on */}
              <details open={u.id === resume.unit.id} className="group/unit">
              <summary className="flex cursor-pointer list-none gap-4 p-4 transition hover:bg-white/[0.03] [&::-webkit-details-marker]:hidden">
                <UnitArt art={u.art} color={u.color} className="size-24 shrink-0 rounded-lg shadow-lg shadow-black/40 sm:size-28" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase tracking-widest text-muted">Unit {ui + 1}</p>
                  <h3 className="mt-0.5 text-xl font-bold">{u.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">{u.blurb}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      <span className="block h-full rounded-full bg-brand transition-[width]" style={{ width: `${(n / u.lessons.length) * 100}%` }} />
                    </span>
                    <span className="text-xs font-bold text-muted">{n}/{u.lessons.length}</span>
                  </div>
                </div>
                <ChevronIcon dir="right" className="size-5 shrink-0 self-center text-muted transition group-open/unit:rotate-90" />
              </summary>
              <ul className="border-t border-white/5 p-2">
                {u.lessons.map((l, li) => {
                  const ok = done.has(lessonId(u, l));
                  return (
                    <li key={l.id}>
                      <Link href={`/learn/${u.id}/${l.id}`} className="flex items-center gap-3 rounded-md px-2 py-2.5 transition hover:bg-white/5">
                        {ok ? <CheckCircleIcon className="size-7 shrink-0" /> : <span className="grid size-7 shrink-0 place-items-center rounded-full border border-white/20 text-xs font-bold text-muted">{li + 1}</span>}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{l.title}</span>
                          <span className="block truncate text-sm text-muted">{l.blurb}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              </details>
            </li>
          );
        })}
      </ol>

      <p className="mt-10 text-xs text-muted">
        Urutan topik mengikuti pelajaran di{" "}
        <a href="https://www.musictheory.net/lessons" target="_blank" rel="noreferrer" className="underline hover:text-ink">by musictheory.net</a>{" "}
        (CC BY 4.0), disesuaikan untuk musik modern. Teks dan ilustrasi ditulis ulang untuk Echord.
      </p>
    </div>
  );
}
