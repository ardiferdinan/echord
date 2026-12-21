import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { exampleSongs } from "@/lib/db";
import { LessonPlayer } from "@/components/learn/LessonPlayer";
import { LessonSkeleton } from "@/components/Skeletons";
import { allLessons, findLesson } from "@/lib/learn";

type Props = PageProps<"/learn/[unit]/[lesson]">;

export const generateStaticParams = () => allLessons.map((x) => ({ unit: x.unit.id, lesson: x.lesson.id }));

export async function generateMetadata({ params }: Props) {
  const { unit, lesson } = await params;
  const found = findLesson(unit, lesson);
  return { title: found ? `${found.lesson.title} · Learn` : "Learn" };
}

export default function LessonPage({ params }: Props) {
  return (
    <Suspense fallback={<LessonSkeleton />}>
      <Lesson params={params} />
    </Suspense>
  );
}

async function Lesson({ params }: Pick<Props, "params">) {
  const { unit, lesson } = await params;
  const found = findLesson(unit, lesson);
  if (!found) notFound();
  // example songs stream in under their steps; the lesson itself does not wait for the catalog
  const examples = connection().then(() => Promise.all(found.lesson.steps.map((s) => (s.songs ? exampleSongs(s.songs).catch(() => []) : []))));
  return <LessonPlayer key={`${unit}/${lesson}`} unitId={unit} lessonId={lesson} examples={examples} />;
}
