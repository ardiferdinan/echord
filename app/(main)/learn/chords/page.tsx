import { ChordsSkeleton } from "@/components/Skeletons";
import { Suspense } from "react";
import { ChordLibrary } from "@/components/ChordLibrary";

export const metadata = { title: "Chord Library · gitar & piano" };

export default function ChordsPage() {
  return (
    <Suspense fallback={<ChordsSkeleton />}>
      <ChordLibrary />
    </Suspense>
  );
}
