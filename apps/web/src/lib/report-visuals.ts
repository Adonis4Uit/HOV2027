/**
 * What a report shows around its text: the facts of the person (name, birth date, sun sign, life path, matrix centre…)
 * and up to 3 arcana cards taken from the numbers the report was written from. Nothing is invented: what is not in the
 * order is left out. The house can switch parts off or add pictures per report (gen_orders.layout, Admin › Reports).
 */
import { eclipticLongitude } from "@hov/astro";
import { toZodiac, type Sign } from "@hov/astro/zodiac";
import type { GenOrder } from "./gen";
import { numerology } from "./numerology";
import { reportChart, SIGN_NAMES } from "./report-chart";
import { ARCANA, pickLang } from "./tarot";

export type ReportLayout = { banner?: boolean; facts?: boolean; cards?: boolean; chart?: boolean; images?: { url: string; caption?: string }[]; /** Small pictures in the text for this report (default: like the house). */ inText?: boolean; /** PDF layout of this report on top of the house one (Admin › Reports › Look). */ pdf?: { bannerH?: number; cardW?: number; titleSize?: number; imageMaxH?: number } };
export type ReportFact = { k: string; label: string; value: string; sign?: Sign };
export type ReportCard = { n: number; label: string; title: string; img: string };

const L = {
  pl: { name: "Dla", birth: "Data urodzenia", sun: "Znak Słońca", life: "Liczba drogi życia", centre: "Centrum matrycy", report: "Raport", ready: "Napisany", venus: "Znak Wenus", personality: "Osobowość", talent: "Talent", year: "Arkan roku", order: "Numer" },
  en: { name: "For", birth: "Date of birth", sun: "Sun sign", life: "Life path", centre: "Matrix centre", report: "Report", ready: "Written on", venus: "Venus sign", personality: "Personality", talent: "Talent", year: "Arcanum of the year", order: "Number" },
  it: { name: "Per", birth: "Data di nascita", sun: "Segno solare", life: "Numero del destino", centre: "Centro della matrice", report: "Report", ready: "Scritto il", venus: "Segno di Venere", personality: "Personalità", talent: "Talento", year: "Arcano dell’anno", order: "Numero" },
} as const;

const imgOf = (n: number) => { const a = ARCANA[((n - 1) % 22 + 22) % 22]!; return typeof a.image === "string" ? a.image : a.image.src; };

export function reportVisuals(o: GenOrder, pageLocale: string, _signs: Record<string, string> = {}, kicker = "", look?: { chart?: boolean }) {
  // Everything in the report's own language, whatever the language of the page.
  const locale = (["pl", "en", "it"].includes(o.lang) ? o.lang : pageLocale) as "pl" | "en" | "it";
  const t = L[(["pl", "en", "it"].includes(locale) ? locale : "en") as keyof typeof L];
  const signs = SIGN_NAMES[(["pl", "en", "it"].includes(locale) ? locale : "en") as "pl" | "en" | "it"];
  const lang = pickLang(locale);
  const inp = (o.input ?? {}) as Record<string, unknown>;
  const calc = (inp.calc ?? {}) as Record<string, unknown>;
  const date = typeof inp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(inp.date) ? inp.date : null;
  const name = String(o.gift?.to || inp.name || inp.brand || inp.surname || "").trim();
  const facts: ReportFact[] = [];
  if (name) facts.push({ k: "name", label: t.name, value: name });
  let sun: Sign | null = null;
  if (date) {
    facts.push({ k: "birth", label: t.birth, value: new Date(`${date}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) });
    try { sun = toZodiac(eclipticLongitude("Sun", new Date(`${date}T12:00:00Z`))).sign as Sign; } catch { /* no sign */ }
    if (sun) facts.push({ k: "sun", label: t.sun, value: signs[sun] ?? sun, sign: sun });
    try { const lp = numerology(date).lifePath; facts.push({ k: "life", label: t.life, value: String(lp) }); } catch { /* no number */ }
  }
  const pts = (calc.points ?? null) as Record<string, number> | null;
  const centre = pts?.E ?? (typeof calc.destinyMatrixCentre === "number" ? calc.destinyMatrixCentre : null);
  if (centre) facts.push({ k: "centre", label: t.centre, value: `${ARCANA[(centre - 1) % 22]?.numeral ?? centre} · ${ARCANA[(centre - 1) % 22]?.title[lang] ?? ""}` });
  facts.push({ k: "report", label: t.report, value: kicker || o.title || o.product });
  // The Venus sign of the person (House of Venus is about Venus), just before «Written on», which stays last.
  if (date) {
    try {
      const vs = toZodiac(eclipticLongitude("Venus", new Date(`${date}T12:00:00Z`))).sign as Sign;
      facts.push({ k: "venus", label: t.venus, value: signs[vs] ?? vs, sign: vs });
    } catch { /* no sign */ }
  }
  if (o.ready_at) facts.push({ k: "ready", label: t.ready, value: new Date(o.ready_at).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }) });

  const cards: ReportCard[] = [];
  const add = (n: unknown, label: string) => {
    const v = Number(n);
    if (!Number.isFinite(v) || v < 1 || cards.some((c) => c.n === v) || cards.length >= 3) return;
    const a = ARCANA[(v - 1) % 22]!;
    cards.push({ n: v, label, title: `${a.numeral} · ${a.title[lang]}`, img: imgOf(v) });
  };
  if (pts) { add(pts.E, t.centre); add(pts.A, t.personality); add(pts.B, t.talent); }
  else {
    add(calc.destinyMatrixCentre, t.centre);
    add(calc.yearArcanum, t.year);
    const lp = Number(calc.lifePath ?? (date ? numerology(date).lifePath : NaN));
    if (lp >= 1 && lp <= 22) add(lp, t.life);
  }
  const lay = (o.layout ?? {}) as ReportLayout;
  const chart = lay.chart === false || look?.chart === false ? null : reportChart(o.product, date, sun, locale, signs);
  return { facts: lay.facts === false ? [] : facts, cards: lay.cards === false ? [] : cards, banner: lay.banner !== false, images: lay.images ?? [], sun, chart };
}

export type ReportPic = { url: string; caption: string };
const PC = {
  pl: { venus: "Wenus, planeta miłości i piękna", sunIn: "Słońce w znaku {s}", number: "Liczba {n}", element: "Żywioł: {e}", moon: "Księżyc, twoje emocje", jupiter: "Jowisz, wzrost i szczęście", saturn: "Saturn, struktura i czas", mars: "Mars, energia i działanie", el: { fire: "ogień", earth: "ziemia", air: "powietrze", water: "woda" } },
  en: { venus: "Venus, the planet of love and beauty", sunIn: "The Sun in {s}", number: "The number {n}", element: "Element: {e}", moon: "The Moon, your feelings", jupiter: "Jupiter, growth and luck", saturn: "Saturn, structure and time", mars: "Mars, energy and action", el: { fire: "fire", earth: "earth", air: "air", water: "water" } },
  it: { venus: "Venere, il pianeta dell'amore e della bellezza", sunIn: "Il Sole in {s}", number: "Il numero {n}", element: "Elemento: {e}", moon: "La Luna, le tue emozioni", jupiter: "Giove, crescita e fortuna", saturn: "Saturno, struttura e tempo", mars: "Marte, energia e azione", el: { fire: "fuoco", earth: "terra", air: "aria", water: "acqua" } },
} as const;
const ELEMENT_OF: Record<string, "fire" | "earth" | "air" | "water"> = { aries: "fire", leo: "fire", sagittarius: "fire", taurus: "earth", virgo: "earth", capricorn: "earth", gemini: "air", libra: "air", aquarius: "air", cancer: "water", scorpio: "water", pisces: "water" };

/**
 * Small pictures for the text of a report, chosen by its kind: love → Venus, the sun sign's emblem, its element; numbers →
 * the medallions of its numbers; matrix → its arcana; business and house → Jupiter and Saturn. Captions in the report's
 * language. `ui` = getUiMedia(), `emblems` = sign → picture.
 */
export function reportPics(o: GenOrder, pageLocale: string, ui: Record<string, string>, emblems: Record<string, string>, max = 3): ReportPic[] {
  const lg = (["pl", "en", "it"].includes(o.lang) ? o.lang : ["pl", "en", "it"].includes(pageLocale) ? pageLocale : "en") as "pl" | "en" | "it";
  const t = PC[lg];
  const inp = (o.input ?? {}) as Record<string, unknown>;
  const calc = (inp.calc ?? {}) as Record<string, unknown>;
  const date = typeof inp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(inp.date) ? inp.date : null;
  let sun: string | null = null;
  if (date) { try { sun = toZodiac(eclipticLongitude("Sun", new Date(`${date}T12:00:00Z`))).sign; } catch { /* none */ } }
  const out: ReportPic[] = [];
  const add = (url: string | undefined, caption: string) => { if (url && !out.some((x) => x.url === url)) out.push({ url, caption }); };
  const sunPic = () => sun && add(emblems[sun], t.sunIn.replace("{s}", SIGN_NAMES[lg][sun] ?? sun));
  const elPic = () => sun && add(ui[`element.${ELEMENT_OF[sun]}`], t.element.replace("{e}", t.el[ELEMENT_OF[sun]!]));
  const num = (n: unknown) => { const v = Number(n); if ([1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33].includes(v)) add(ui[`number.${v}`], t.number.replace("{n}", String(v))); };
  const arc = (n: unknown) => { const v = Number(n); if (Number.isFinite(v) && v >= 1) { const a = ARCANA[(v - 1) % 22]!; add(imgOf(v), `${a.numeral} · ${a.title[pickLang(lg)]}`); } };
  const k = o.product;
  if (/love|couple|baby/.test(k)) { add(ui["planet.venus"], t.venus); sunPic(); elPic(); add(ui["planet.moon"], t.moon); }
  else if (/numer|first_letter|year|name|number/.test(k)) { num(calc.lifePath ?? (date ? numerology(date).lifePath : null)); num(calc.expression ?? calc.destiny); num(calc.soulUrge ?? calc.soul); num(calc.personalYear); sunPic(); }
  else if (/matrix/.test(k)) { const pts = (calc.points ?? {}) as Record<string, number>; arc(pts.C); arc(pts.D); arc(pts.F); sunPic(); }
  else if (/business|house/.test(k)) { add(ui["planet.jupiter"], t.jupiter); add(ui["planet.saturn"], t.saturn); sunPic(); elPic(); }
  else if (/chinese/.test(k)) { elPic(); sunPic(); add(ui["planet.moon"], t.moon); }
  else { sunPic(); add(ui["planet.venus"], t.venus); elPic(); }
  return out.slice(0, Math.max(0, max));
}

/** Any picture → JPEG bytes for the PDF (canvas: also WebP and AVIF work). */
export async function jpegBytes(url: string, max = 1400): Promise<Uint8Array | null> {
  try {
    const r = await fetch(url, { mode: "cors" });
    if (!r.ok) return null;
    const bmp = await createImageBitmap(await r.blob());
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.86));
    return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
  } catch {
    return null;
  }
}
