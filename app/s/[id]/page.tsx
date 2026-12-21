import { SetlistSkeleton } from "@/components/Skeletons";
import { Suspense } from "react";
import { SharedSetlist } from "@/components/SharedSetlist";
import { loadShared } from "./data";

export default function SharedPage({ params }: PageProps<"/s/[id]">) {
  return (
    <Suspense fallback={<SetlistSkeleton shared />}>
      {Promise.all([loadShared(params), params]).then(([s, p]) => <SharedSetlist setlist={s} shareId={p.id} />)}
    </Suspense>
  );
}
