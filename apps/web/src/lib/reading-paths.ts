/** The reading paths with their stories (idea 45 of N48); the paths themselves are in reading-paths-set.ts. */
import { coverOf, listArticles, minutesOf, tr } from "./articles";
import { PATHS, type ReadingPaths } from "./reading-paths-set";

export type PathStep = { slug: string; title: string; img: string | null; minutes: number };
export type PathView = { id: string; title: string; lead: string; steps: PathStep[] };

/** The paths with their stories, ready for the page: a story not published any more is skipped, a path with fewer than two is not shown. */
export async function pathsFor(set: ReadingPaths, locale: string): Promise<PathView[]> {
  const all = await listArticles(300);
  return (set.list ?? PATHS).filter((p) => !p.off).map((p) => ({
    id: p.id, title: tr(p.title as Record<string, string>, locale), lead: tr(p.lead as Record<string, string>, locale),
    steps: p.slugs.flatMap((s) => { const a = all.find((x) => x.slug === s); if (!a) return []; const c = coverOf(a); return [{ slug: s, title: tr(a.title, locale), img: typeof c === "string" ? c : (c?.src ?? null), minutes: minutesOf(a, locale) }]; }),
  })).filter((p) => p.title && p.steps.length > 1);
}
