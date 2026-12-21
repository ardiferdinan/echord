import { currentUser } from "@/lib/session";
import { getLearn, saveLearn } from "@/lib/users";

/** This account's Echord Learn progress (the browser keeps a copy and syncs; see components/LearnSync.tsx). */
export async function GET() {
  const u = await currentUser();
  if (!u) return Response.json({ error: "Perlu login" }, { status: 401 });
  return Response.json({ userId: u.id, data: await getLearn(u.id) });
}

const isId = (x: unknown) => typeof x === "string" && x.length < 100;

export async function PUT(req: Request) {
  const u = await currentUser();
  if (!u) return Response.json({ error: "Perlu login" }, { status: 401 });
  const text = await req.text();
  if (text.length > 50_000) return Response.json({ error: "Data terlalu besar" }, { status: 413 });
  let d: { done?: unknown; last?: unknown; best?: unknown };
  try {
    d = JSON.parse(text);
  } catch {
    return Response.json({ error: "Data tidak valid" }, { status: 400 });
  }
  const best = d?.best ?? {};
  const ok =
    d && typeof d === "object" && Array.isArray(d.done) && d.done.every(isId) && (d.last === undefined || isId(d.last)) &&
    typeof best === "object" && Object.entries(best as object).every(([k, v]) => isId(k) && typeof v === "number");
  if (!ok) return Response.json({ error: "Data tidak valid" }, { status: 400 });
  await saveLearn(u.id, { done: d.done, last: d.last, best });
  return Response.json({ ok: true });
}
