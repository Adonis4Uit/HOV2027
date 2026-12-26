/** Admin › Control: the emergency switch (F5) and the ceilings of the AI (F14). Plain data, used by the server, the dashboard and the site. */
import type { L3 } from "./desks";

export type EmergencyKey = "pay" | "ai" | "join";
export type Emergency = { pay: boolean; ai: boolean; join: boolean; /** Our own words instead of the ready ones. */ words: { pay?: Partial<L3>; join?: Partial<L3> }; at?: string };
export const EMERGENCY_KEYS: EmergencyKey[] = ["pay", "ai", "join"];
export const EMERGENCY_OFF: Emergency = { pay: false, ai: false, join: false, words: {} };
export function normalizeEmergency(v: unknown): Emergency {
  const o = (v && typeof v === "object" ? v : {}) as Partial<Emergency>;
  const say = (m?: Partial<L3>) => Object.fromEntries((["pl", "en", "it"] as const).map((k) => [k, String(m?.[k] ?? "").trim().slice(0, 400)]).filter(([, x]) => x)) as Partial<L3>;
  return { pay: o.pay === true, ai: o.ai === true, join: o.join === true, words: { pay: say(o.words?.pay), join: say(o.words?.join) }, at: typeof o.at === "string" ? o.at.slice(0, 30) : undefined };
}
/** What a visitor reads where something is closed for a moment. */
export const EMERGENCY_TEXT: Record<"pay" | "join", L3> = {
  pay: { pl: "Na chwilę wstrzymałyśmy zakupy i zamawianie odczytów. Nic nie ginie: Twój koszyk i konto czekają, wróć za jakiś czas.", en: "We have paused purchases and orders of readings for a moment. Nothing is lost: your bag and your account are waiting, come back in a while.", it: "Per un momento abbiamo messo in pausa acquisti e ordini di letture. Non si perde niente: la tua borsa e il tuo account ti aspettano, torna fra un po'." },
  join: { pl: "Na chwilę nie zakładamy nowych kont. Jeśli masz już konto, zaloguj się jak zwykle.", en: "For a moment we are not opening new accounts. If you already have one, sign in as usual.", it: "Per un momento non apriamo nuovi account. Se ne hai già uno, entra come sempre." },
};
/** The words to show, or nothing when that part is open. */
export function emergencyWords(e: Emergency | undefined, k: "pay" | "join", lang: string): string {
  if (!e?.[k]) return "";
  const l = (["pl", "en", "it"].includes(lang) ? lang : "en") as keyof L3, w = e.words[k];
  return w?.[l] || (w?.pl || w?.en || w?.it ? (w.en || w.pl || w.it)! : EMERGENCY_TEXT[k][l]);
}

export const AI_GROUPS = ["reports", "readings", "talk", "live", "explain", "photos", "images", "help", "panel"] as const;
export type AiGroup = (typeof AI_GROUPS)[number];
/** d = calls a day, m = calls a month, usd = dollars a month; 0 or missing = no ceiling. */
export type AiCap = { d?: number; m?: number; usd?: number };
export type AiCaps = { on: boolean } & Partial<Record<AiGroup | "all", AiCap>>;
export function normalizeAiCaps(v: unknown): AiCaps {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>, out: AiCaps = { on: o.on !== false };
  const n = (x: unknown, max: number) => { const y = Number(x); return Number.isFinite(y) && y > 0 ? Math.min(max, y) : 0; };
  for (const g of [...AI_GROUPS, "all"] as const) {
    const c = (o[g] ?? {}) as AiCap, cap: AiCap = {}, d = Math.round(n(c.d, 1e6)), m = Math.round(n(c.m, 1e7)), usd = Math.round(n(c.usd, 1e5) * 100) / 100;
    if (d) cap.d = d; if (m) cap.m = m; if (usd) cap.usd = usd;
    if (Object.keys(cap).length) out[g] = cap;
  }
  return out;
}
export type AiSpend = Partial<Record<AiGroup, { d: number; m: number; usd: number }>>;
/** How full a ceiling is, from 0 to 1 and over: the fullest of its three measures. */
export function capFill(c: AiCap | undefined, s: { d: number; m: number; usd: number } | undefined): number {
  if (!c) return 0;
  const u = s ?? { d: 0, m: 0, usd: 0 };
  return Math.max(c.d ? u.d / c.d : 0, c.m ? u.m / c.m : 0, c.usd ? u.usd / c.usd : 0);
}
export const spendAll = (s: AiSpend) => Object.values(s).reduce((a, x) => ({ d: a.d + (x?.d ?? 0), m: a.m + (x?.m ?? 0), usd: a.usd + (x?.usd ?? 0) }), { d: 0, m: 0, usd: 0 });
/** The groups at 80% or more, the fullest first. */
export const capWarn = (caps: AiCaps, s: AiSpend) => (caps.on ? ([...AI_GROUPS, "all"] as const).map((g) => ({ g, f: capFill(caps[g], g === "all" ? spendAll(s) : s[g]) })).filter((x) => x.f >= 0.8).sort((a, b) => b.f - a.f) : []);
export const GROUP_NAME: Record<AiGroup | "all", L3> = {
  all: { pl: "Wszystko razem", en: "Everything together", it: "Tutto insieme" },
  reports: { pl: "Raporty HOV", en: "HOV reports", it: "Report HOV" },
  readings: { pl: "Pogłębione czytania (tarot, liczby, Matryca)", en: "Deep readings (tarot, numbers, Matrix)", it: "Letture approfondite (tarocchi, numeri, Matrice)" },
  talk: { pl: "Rozmowa po czytaniu", en: "Talk after a reading", it: "Dialogo dopo la lettura" },
  live: { pl: "Szkic przy stole na żywo", en: "Draft at the live table", it: "Bozza al tavolo dal vivo" },
  explain: { pl: "„Wyjaśnij mi” w raportach", en: "«Explain it to me» in the reports", it: "«Spiegamelo» nei report" },
  photos: { pl: "Zdjęcia: twarz, ubranie, szafa, look, karty", en: "Photos: face, garment, wardrobe, look, cards", it: "Foto: viso, capo, armadio, look, carte" },
  images: { pl: "Tworzenie obrazów", en: "Making pictures", it: "Creazione di immagini" },
  help: { pl: "Pomoc i odpowiedzi na stronie", en: "Help and answers on the site", it: "Aiuto e risposte sul sito" },
  panel: { pl: "Praca w panelu (asystent, tłumaczenia, opisy)", en: "Work in the dashboard (assistant, translations, descriptions)", it: "Lavoro nel pannello (assistente, traduzioni, descrizioni)" },
};
