// Artist names as the catalog writes them vs. as Deezer does.
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
export const sameName = (a: string, b: string) => norm(a) !== "" && norm(a) === norm(b);
/** "Gloria Trio, feat. Rick" / "Gloria Trio & Trio Yobel" -> "Gloria Trio". */
export const primaryArtist = (a: string) => a.split(/\s*(?:,|&|\bfeat\.?|\bft\.?|\bx\b|\/)\s*/i)[0].trim() || a;
