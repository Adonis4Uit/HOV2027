// The Voice of Venus (idea 30 / 44): audio episodes (the monthly horoscope read aloud, talks), managed in
// Admin › Podcast and shown on /podcast. Setting site_settings.podcast. Off by default: the whole section is hidden.
export type L3 = { pl: string; en: string; it: string };
export type Episode = { id: string; title: L3; text: L3; audio: string; date: string; cover?: string; published: boolean };
export type Podcast = { on: boolean; title: L3; lead: L3; episodes: Episode[] };
const E3 = (pl = "", en = "", it = ""): L3 => ({ pl, en, it });
export const PODCAST_DEFAULT: Podcast = {
  on: false,
  title: E3("Głos Wenus", "The Voice of Venus", "La voce di Venere"),
  lead: E3("Horoskop miesiąca czytany na głos i rozmowy o stylu i gwiazdach.", "The horoscope of the month read aloud, and talks about style and the stars.", "L’oroscopo del mese letto ad alta voce e chiacchierate su stile e stelle."),
  episodes: [],
};
const l3 = (v: unknown, d: L3): L3 => { const o = (v ?? {}) as Partial<L3>; return { pl: String(o.pl ?? d.pl).slice(0, 2000), en: String(o.en ?? d.en).slice(0, 2000), it: String(o.it ?? d.it).slice(0, 2000) }; };
export function normalizePodcast(v: unknown): Podcast {
  const o = (v && typeof v === "object" ? v : {}) as Partial<Podcast>;
  const eps = (Array.isArray(o.episodes) ? o.episodes : []).flatMap((e) => {
    const x = e as Partial<Episode>;
    const audio = typeof x.audio === "string" && /^(https:\/\/|\/)/.test(x.audio) ? x.audio : "";
    if (!audio) return [];
    return [{ id: String(x.id || Math.random().toString(36).slice(2, 10)).slice(0, 40), title: l3(x.title, E3()), text: l3(x.text, E3()), audio, date: /^\d{4}-\d{2}-\d{2}$/.test(String(x.date)) ? String(x.date) : new Date().toISOString().slice(0, 10), cover: typeof x.cover === "string" && /^(https:\/\/|\/)/.test(x.cover) ? x.cover : undefined, published: x.published !== false }];
  }).slice(0, 200);
  return { on: o.on === true, title: l3(o.title, PODCAST_DEFAULT.title), lead: l3(o.lead, PODCAST_DEFAULT.lead), episodes: eps.sort((a, b) => b.date.localeCompare(a.date)) };
}
export const pick3 = (x: L3, l: string) => (l === "pl" || l === "en" || l === "it" ? x[l] : x.en) || x.en || x.pl || x.it;
