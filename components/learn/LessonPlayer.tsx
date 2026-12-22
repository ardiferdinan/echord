"use client";
import Link from "next/link";
import { Fragment, Suspense, use, useEffect, useRef, useState, type ReactNode } from "react";
import type { SongCard } from "@/lib/db";
import type { SongQuery } from "@/lib/examples";
import { Cover } from "../library";
import { allLessons, findLesson } from "@/lib/learn";
import { playNotes } from "@/lib/sound";
import { useLearnProgress as useProgress } from "@/lib/storage";
import type { Question } from "@/lib/theory";
import { ArrowRightIcon, CheckCircleIcon, CloseIcon, PlayIcon } from "../icons";
import { UnitArt } from "./Art";
import { WidgetView } from "./Widgets";

/** "**bold**" in lesson text. */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <b key={i} className="font-bold text-ink">{part}</b> : <Fragment key={i}>{part}</Fragment>))}
    </>
  );
}

export function LessonPlayer({ unitId, lessonId, examples }: { unitId: string; lessonId: string; examples: Promise<SongCard[][]> }) {
  const found = findLesson(unitId, lessonId)!;
  const { unit, lesson, id } = found;
  const [progress, setProgress] = useProgress();
  const [step, setStep] = useState(0);
  const [quiz, setQuiz] = useState<Question[] | null>(null);
  const [q, setQ] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  const total = lesson.steps.length + 1; // steps + quiz
  const at = finished ? total : quiz ? lesson.steps.length + (q + (picked ? 1 : 0)) / quiz.length : step;
  const next = allLessons[allLessons.findIndex((x) => x.id === id) + 1];

  useEffect(() => {
    setProgress((p) => (p.last === id ? p : { ...p, last: id }));
  }, [id, setProgress]);
  // back to the top on each new step (not on first load)
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) top.current?.scrollIntoView({ block: "start" });
    moved.current = true;
  }, [step, quiz, finished]);

  const forward = () => {
    if (step < lesson.steps.length - 1) setStep(step + 1);
    else if (!quiz) setQuiz(lesson.quiz());
  };
  const back = () => step > 0 && !quiz && setStep(step - 1);
  const answer = (o: string) => {
    if (picked || !quiz) return;
    setPicked(o);
    if (o === quiz[q].answer) setScore((s) => s + 1);
  };
  const nextQuestion = () => {
    if (!quiz) return;
    if (q < quiz.length - 1) {
      setQ(q + 1);
      setPicked(null);
      return;
    }
    setFinished(true);
    setProgress((p) => ({
      ...p,
      done: p.done.includes(id) ? p.done : [...p.done, id],
      best: { ...p.best, [id]: Math.max(p.best?.[id] ?? 0, score) },
    }));
  };
  const restart = () => {
    setStep(0);
    setQuiz(null);
    setQ(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
  };

  // arrow keys step through the lesson; swipe does the same on phones
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (quiz || (e.target as HTMLElement).closest("input,textarea,[role=button],button")) return;
      if (e.key === "ArrowRight") forward();
      if (e.key === "ArrowLeft") back();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  const touch = useRef<{ x: number; y: number } | null>(null);

  let body: ReactNode;
  if (finished && quiz) {
    const perfect = score === quiz.length;
    body = (
      <div className="flex flex-col items-center py-6 text-center">
        <Burst />
        <p className="mt-4 text-sm font-bold uppercase tracking-widest text-brand">Pelajaran selesai</p>
        <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{perfect ? "Sempurna!" : score >= quiz.length / 2 ? "Mantap!" : "Lumayan, coba lagi?"}</h2>
        <p className="mt-2 text-muted">Benar {score} dari {quiz.length} soal</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button onClick={restart} className="h-12 rounded-full bg-white/10 px-6 font-bold hover:bg-white/20">Ulangi</button>
          {next ? (
            <Link href={`/learn/${next.unit.id}/${next.lesson.id}`} className="inline-flex h-12 items-center gap-2 rounded-full bg-brand px-6 font-bold text-on-brand transition hover:scale-[1.03]">
              Berikutnya: {next.lesson.title} <ArrowRightIcon className="size-4" />
            </Link>
          ) : (
            <Link href="/learn" className="inline-flex h-12 items-center rounded-full bg-brand px-6 font-bold text-on-brand">Kembali ke Learn</Link>
          )}
        </div>
      </div>
    );
  } else if (quiz) {
    const cur = quiz[q];
    body = (
      <div>
        <p className="text-sm font-bold uppercase tracking-widest text-brand">Kuis · {q + 1}/{quiz.length}</p>
        <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">{cur.prompt}</h2>
        {cur.notes && (
          <button onClick={() => playNotes(cur.notes!)} className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-white/10 pl-3 pr-4 text-sm font-bold hover:bg-white/20">
            <PlayIcon className="size-4" /> Dengarkan
          </button>
        )}
        <div className="mt-6 grid gap-2 sm:grid-cols-2" role="group" aria-label="Pilihan jawaban">
          {cur.options.map((o) => {
            const right = picked && o === cur.answer;
            const wrong = picked === o && o !== cur.answer;
            return (
              <button
                key={o}
                onClick={() => answer(o)}
                disabled={!!picked}
                className={`min-h-14 rounded-lg border-2 px-4 py-3 text-left text-base font-bold transition ${
                  right ? "border-brand bg-brand/15" : wrong ? "animate-[shake_.35s] border-hot bg-hot/15" : picked ? "border-transparent bg-white/5 text-muted" : "border-transparent bg-white/10 hover:bg-white/15 active:scale-[0.98]"
                }`}
              >
                {o}
              </button>
            );
          })}
        </div>
        {picked && (
          <p role="status" className={`mt-5 font-bold ${picked === cur.answer ? "text-brand" : "text-hot"}`}>
            {picked === cur.answer ? "Benar!" : `Belum tepat. Jawabannya: ${cur.answer}`}
          </p>
        )}
      </div>
    );
  } else {
    const s = lesson.steps[step];
    body = (
      <div key={step} className="animate-[rise_.35s_ease-out] motion-reduce:animate-none">
        <p className="text-sm font-bold uppercase tracking-widest" style={{ color: unit.color }}>Langkah {step + 1}/{lesson.steps.length}</p>
        <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{s.title}</h2>
        <div className="mt-4 max-w-2xl space-y-3 text-[17px] leading-relaxed text-muted">
          {s.body.map((p, i) => <p key={i}><Rich text={p} /></p>)}
        </div>
        {s.widget && <div className="mt-6 rounded-xl bg-card p-4 sm:p-6"><WidgetView w={s.widget} /></div>}
        {s.songs && (
          <Suspense fallback={<ExamplesSkeleton q={s.songs} />}>
            <Examples q={s.songs} songs={examples} step={step} />
          </Suspense>
        )}
      </div>
    );
  }

  return (
    <div ref={top} data-fill={finished ? undefined : ""} className="flex grow scroll-mt-20 flex-col">
      <header className="flex items-center gap-3">
        <Link href="/learn" aria-label="Tutup pelajaran" className="btn-icon shrink-0"><CloseIcon className="size-5" /></Link>
        <div className="flex flex-1 gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.round(at)} aria-label="Progres pelajaran">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <span className="block h-full rounded-full transition-[width] duration-300" style={{ width: `${Math.max(0, Math.min(1, at - i)) * 100}%`, background: i === total - 1 ? "var(--brand)" : unit.color }} />
            </span>
          ))}
        </div>
      </header>

      <div className="mt-6 flex items-center gap-4">
        <UnitArt art={unit.art} color={unit.color} className="size-16 shrink-0 rounded-lg shadow-lg shadow-black/40 sm:size-20" />
        <div className="min-w-0">
          <p className="text-sm text-muted">{unit.title}{progress.done.includes(id) && <span className="ml-2 inline-flex items-center gap-1 text-brand"><CheckCircleIcon className="size-4" /> selesai</span>}</p>
          <h1 className="truncate text-xl font-bold sm:text-2xl">{lesson.title}</h1>
        </div>
      </div>

      <section
        className="mt-8 grow pb-6"
        onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={(e) => {
          const t = touch.current;
          touch.current = null;
          if (!t || quiz || (e.target as HTMLElement).closest("svg,button")) return;
          const dx = e.changedTouches[0].clientX - t.x;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - t.y) * 1.5) (dx < 0 ? forward : back)();
        }}
      >
        {body}
      </section>

      {!finished && (
        <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-3 border-t border-white/10 bg-panel/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:rounded-b-lg">
          {quiz ? <span className="text-sm text-muted">Skor {score}</span> : (
            <button onClick={back} disabled={step === 0} className="h-12 rounded-full px-5 font-bold text-muted transition hover:text-ink disabled:opacity-0">Kembali</button>
          )}
          {quiz ? (
            <button onClick={nextQuestion} disabled={!picked} className="inline-flex h-12 items-center gap-2 rounded-full bg-brand px-7 font-bold text-on-brand transition enabled:hover:scale-[1.03] disabled:opacity-40">
              {q < quiz.length - 1 ? "Lanjut" : "Selesai"} <ArrowRightIcon className="size-4" />
            </button>
          ) : (
            <button onClick={forward} className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-7 font-bold text-app transition hover:scale-[1.03]">
              {step < lesson.steps.length - 1 ? "Berikutnya" : "Mulai kuis"} <ArrowRightIcon className="size-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Celebration burst for the end of a lesson (decorative). */
function Burst() {
  const colors = ["#1ed760", "#f59f00", "#7c4dbd", "#1971c2", "#d6336c", "#fff"];
  return (
    <svg aria-hidden viewBox="-60 -60 120 120" className="size-36 sm:size-44">
      {Array.from({ length: 14 }, (_, i) => (
        <g key={i} transform={`rotate(${Math.round((i / 14) * 360)})`}>
          <rect
            x={-3}
            y={-52}
            width={6}
            height={14}
            rx={3}
            fill={colors[i % colors.length]}
            className="animate-[pop_.6s_ease-out_both] [transform-box:fill-box] [transform-origin:center] motion-reduce:animate-none"
            style={{ animationDelay: `${i * 25}ms` }}
          />
        </g>
      ))}
      <circle r={30} fill="#1ed760" className="animate-[pop_.5s_ease-out_both] [transform-box:fill-box] [transform-origin:center] motion-reduce:animate-none" />
      <path d="M-13 1 l9 9 l18 -19" fill="none" stroke="#000" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ExamplesHead({ q }: { q: SongQuery }) {
  return (
    <h3 className="mb-3 mt-8 text-lg font-bold sm:flex sm:items-baseline sm:gap-2">
      Contoh lagu di Echord <span className="block text-sm font-normal text-muted"><span className="max-sm:hidden">· </span>{q.label}</span>
    </h3>
  );
}

// stays inside the page margins; -mx-1.5 cancels the cards' own padding so covers line up with the heading
const ROW = "-mx-1.5 flex snap-x gap-3 overflow-x-auto pb-2 [scrollbar-width:none]";
// from sm up the cards share the row, so eight fit a desktop panel without a cut-off one
const CARD = "w-36 shrink-0 sm:w-auto sm:min-w-36 sm:max-w-40 sm:flex-1";

function ExamplesSkeleton({ q }: { q: SongQuery }) {
  return (
    <section aria-hidden>
      <ExamplesHead q={q} />
      <div className={ROW}>
        {Array.from({ length: 4 }, (_, i) => (
          <span key={i} className={`${CARD} p-1.5`}>
            <span className="block aspect-square animate-pulse rounded-md bg-white/10" />
            <span className="mt-2 block h-4 w-4/5 animate-pulse rounded bg-white/10" />
          </span>
        ))}
      </div>
    </section>
  );
}

/** Songs from the catalog that use what this step teaches; tapping one opens its chord sheet. */
function Examples({ q, songs, step }: { q: SongQuery; songs: Promise<SongCard[][]>; step: number }) {
  const list = use(songs)[step] ?? [];
  if (!list.length) return null;
  return (
    <section>
      <ExamplesHead q={q} />
      <ul className={ROW}>
        {list.map((x) => (
          <li key={x.id} className={`${CARD} snap-start`}>
            <Link href={`/songs/${x.slug}`} className="group block rounded-lg p-1.5 transition hover:bg-card-hover">
              <span className="relative block">
                <Cover s={x} className="aspect-square w-full rounded-md text-3xl shadow-lg shadow-black/40" sizes="160px" />
                {x.original_key && <span className="absolute bottom-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-bold">Kunci {x.original_key}</span>}
              </span>
              <span className="mt-2 block truncate text-sm font-bold group-hover:underline">{x.title}</span>
              <span className="block truncate text-xs text-muted">{x.artist || "Tanpa nama penyanyi"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
