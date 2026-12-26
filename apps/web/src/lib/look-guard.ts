// The guardian of the look (idea E24): the result of the weekly look at the site, written by GitHub Actions on the branch «look-guard».
const REPO = "Adonis4Uit/HOV2027";
export const LOOK_RAW = `https://raw.githubusercontent.com/${REPO}/look-guard/`, LOOK_RUN = `https://github.com/${REPO}/actions/workflows/look.yml`;
export type LookPage = { p: string; w: number; problems: { k: string; t: string }[]; change: number | null; img?: string; old?: string };
export type LookReport = { at: string; before: string | null; pages: LookPage[] };
/** The latest report; null when there is none yet or GitHub does not answer. */
export async function lookReport(): Promise<LookReport | null> {
  try {
    const r = await fetch(`${LOOK_RAW}report.json`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(5000) }), x = r.ok ? ((await r.json()) as LookReport) : null;
    return x && typeof x.at === "string" && Array.isArray(x.pages) ? { at: x.at, before: x.before, pages: x.pages.filter((p) => typeof p.p === "string" && p.p.startsWith("/") && Array.isArray(p.problems)) } : null;
  } catch { return null; }
}
