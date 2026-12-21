// Artist photos from Deezer, for artist cards and songs that have no cover (lib/db.ts withArtistPhotos).
// Run: npx tsx --env-file=.env.local scripts/artist-photos.mts [--limit 40]   (dry run: prints matches, writes nothing)
//      npx tsx --env-file=.env.local scripts/artist-photos.mts --write    (saves to artist_photos)
// Polite: one Deezer request every 3 s, only artists not checked before. A name must match exactly
// (case/accents aside), or the first credited name for "A, feat. B" / "A & B", else no photo is stored.
import { neon } from "@neondatabase/serverless";
import { primaryArtist, sameName } from "../lib/artists";

const sql = neon(process.env.DATABASE_URL!);
const argv = process.argv.slice(2);
const write = argv.includes("--write");
const limit = argv.includes("--limit") ? +argv[argv.indexOf("--limit") + 1] : Infinity;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

if (write)
  await sql`create table if not exists artist_photos (artist text primary key, url text, checked_at timestamptz not null default now())`;
const checked = write ? new Set(((await sql`select artist from artist_photos`) as { artist: string }[]).map((r) => r.artist)) : new Set<string>();
const artists = ((await sql`
  select artist from songs where status = 'published' and artist is not null and artist <> '' and artist <> 'Various Artists'
  group by artist order by count(*) filter (where artwork_url is null) desc, count(*) desc`) as { artist: string }[])
  .map((r) => r.artist)
  .filter((a) => !checked.has(a))
  .slice(0, limit);
console.log(`${artists.length} artis akan dicek${write ? "" : " (dry run)"}…`);

type Hit = { name: string; picture_big: string };
async function find(name: string) {
  const res = await fetch(`https://api.deezer.com/search/artist?limit=5&q=${encodeURIComponent(name)}`, { headers: { "User-Agent": "echord/0.1" } });
  await wait(3000);
  if (!res.ok) throw new Error(`${res.status}`);
  const hit = (((await res.json()) as { data?: Hit[] }).data ?? []).find((h) => sameName(h.name, name));
  return hit && !hit.picture_big.includes("/artist//") ? hit.picture_big : null; // empty hash = Deezer's placeholder
}

let found = 0;
for (const [i, a] of artists.entries()) {
  try {
    const p = primaryArtist(a);
    const url = (await find(a)) ?? (p !== a ? await find(p) : null);
    if (url) found++;
    console.log(`[${i + 1}/${artists.length}] ${url ? "✓" : "–"} ${a}`);
    if (write) await sql`insert into artist_photos (artist, url) values (${a}, ${url}) on conflict (artist) do update set url = excluded.url, checked_at = now()`;
  } catch (e) {
    console.log(`[${i + 1}/${artists.length}] ! ${a}: ${(e as Error).message}`);
  }
}
console.log(`Selesai: ${found} foto dari ${artists.length} artis.`);
