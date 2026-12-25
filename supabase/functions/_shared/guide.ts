// The house guide of the Venus signs (colours, fabrics, silhouette), as edited in Admin › Venus features: read from the site, kept
// ten minutes, and never in the way (no answer in 3 s = the AI works without it).
const SIGNS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
let kept: { at: number; lines: string[] } | null = null;

async function lines(): Promise<string[]> {
  if (kept && Date.now() - kept.at < 600_000) return kept.lines;
  try {
    const r = await fetch("https://houseofvenus.pl/api/venus-guide", { signal: AbortSignal.timeout(3000) });
    const t = r.ok ? await r.text() : "";
    const l = t.split("\n").filter((x) => x.startsWith("House of Venus guide for Venus in "));
    if (l.length === 12) kept = { at: Date.now(), lines: l };
    return l;
  } catch {
    return kept?.lines ?? [];
  }
}
/** The Venus sign named in some data, whatever its shape: {"venus":"leo"}, {"venus_sign":"leo"}, {"venus":{"sign":"leo"}}. */
export function venusIn(data: unknown): string | null {
  const m = (typeof data === "string" ? data : JSON.stringify(data ?? "")).toLowerCase().match(/venus[a-z_ ]*["']?\s*[:=]\s*(?:\{[^{}]*?"sign"\s*:\s*)?["']?([a-z]+)/);
  return m && SIGNS.includes(m[1]) ? m[1] : null;
}
/** One line for one sign, or all twelve. Empty when the site does not answer. */
export async function venusGuide(sign?: string | null): Promise<string> {
  const l = await lines();
  const pick = sign ? l.filter((x) => x.startsWith(`House of Venus guide for Venus in ${sign}:`)) : l;
  return pick.length ? `\nWhen you speak of colours, fabrics or shapes for a Venus sign, follow this guide of House of Venus (name them naturally, never list codes):\n${pick.join("\n")}\n` : "";
}
