// «The story of the house» on the piece page (idea 7, Venus Plus): a short summary of the fashion house or designer
// from Wikipedia (REST API, cached a week), in the page's language or the fallbacks of Admin › Venus Plus, only when
// the summary really is about fashion (or the admin chose the page by hand). Text CC BY-SA, always credited.
import type { StorySettings } from "./venus-plus";

export type HouseStory = { title: string; extract: string; url: string; lang: string; image?: string };
const UA = { "User-Agent": "HouseOfVenus/1.0 (https://houseofvenus.pl; hov@houseofvenus.pl)", "Api-User-Agent": "HouseOfVenus/1.0 (hov@houseofvenus.pl)" };
const FASHION = /(fashion|couture|designer|luxury|clothing|apparel|brand|label|moda|stilist|abbigliamento|marchio|casa di moda|projektant|odzie|marka|dom mody|mode|vêtement|maison)/i;
const GENERIC = /^(atelier|vintage|unknown|brak|nieznan|sconosciut|no label|senza etichetta|bez metki|handmade|made in|milano|paris|london|roma|new york)\b/i;

async function summary(lang: string, title: string): Promise<HouseStory | null> {
  const r = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`, { headers: UA, next: { revalidate: 604800 } }).catch(() => null);
  if (!r?.ok) return null;
  const j = (await r.json().catch(() => null)) as { type?: string; title?: string; extract?: string; description?: string; content_urls?: { desktop?: { page?: string } }; thumbnail?: { source?: string } } | null;
  if (!j?.extract || j.type === "disambiguation") return null;
  return { title: j.title ?? title, extract: `${j.description ? `${j.description}. ` : ""}${j.extract}`, url: j.content_urls?.desktop?.page ?? `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}`, lang, image: j.thumbnail?.source };
}
async function search(lang: string, q: string): Promise<string[]> {
  const r = await fetch(`https://${lang}.wikipedia.org/w/rest.php/v1/search/title?q=${encodeURIComponent(q)}&limit=3`, { headers: UA, next: { revalidate: 604800 } }).catch(() => null);
  if (!r?.ok) return [];
  const j = (await r.json().catch(() => null)) as { pages?: { key: string }[] } | null;
  return (j?.pages ?? []).map((p) => p.key);
}

/** The story of a maker, or null (no maker, a generic one, nothing found, or switched off for this maker). */
export async function houseStory(maker: string | null | undefined, locale: string, cfg: StorySettings): Promise<HouseStory | null> {
  const m = (maker ?? "").trim();
  if (m.length < 2) return null;
  const forced = cfg.map[m.toLowerCase()];
  if (forced === "-") return null;
  if (!forced && GENERIC.test(m)) return null;
  const langs = [...new Set([locale === "pl" || locale === "it" ? locale : "en", ...cfg.fallback])];
  for (const lang of langs) {
    if (forced) { const s = await summary(lang, forced); if (s) return s; continue; }
    for (const key of await search(lang, m)) {
      const s = await summary(lang, key);
      if (s && (!cfg.needWords || FASHION.test(s.extract))) return s;
    }
  }
  return null;
}
