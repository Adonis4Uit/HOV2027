/**
 * What a report shows around its text: the facts of the person (name, birth date, sun sign, life path, matrix centre…)
 * and up to 3 arcana cards taken from the numbers the report was written from. Nothing is invented: what is not in the
 * order is left out. The house can switch parts off or add pictures per report (gen_orders.layout, Admin › Reports).
 */
import { eclipticLongitude } from "@hov/astro";
import { toZodiac, type Sign } from "@hov/astro/zodiac";
import type { GenOrder } from "./gen";
import { numerology } from "./numerology";
import { reportChart } from "./report-chart";
import { ARCANA, pickLang } from "./tarot";

export type ReportLayout = { banner?: boolean; facts?: boolean; cards?: boolean; chart?: boolean; images?: { url: string; caption?: string }[] };
export type ReportFact = { k: string; label: string; value: string; sign?: Sign };
export type ReportCard = { n: number; label: string; title: string; img: string };

const L = {
  pl: { name: "Dla", birth: "Data urodzenia", sun: "Znak Słońca", life: "Liczba drogi życia", centre: "Centrum matrycy", report: "Raport", ready: "Napisany", personality: "Osobowość", talent: "Talent", year: "Arkan roku", order: "Numer" },
  en: { name: "For", birth: "Date of birth", sun: "Sun sign", life: "Life path", centre: "Matrix centre", report: "Report", ready: "Written on", personality: "Personality", talent: "Talent", year: "Arcanum of the year", order: "Number" },
  it: { name: "Per", birth: "Data di nascita", sun: "Segno solare", life: "Numero del destino", centre: "Centro della matrice", report: "Report", ready: "Scritto il", personality: "Personalità", talent: "Talento", year: "Arcano dell’anno", order: "Numero" },
} as const;

const imgOf = (n: number) => { const a = ARCANA[((n - 1) % 22 + 22) % 22]!; return typeof a.image === "string" ? a.image : a.image.src; };

export function reportVisuals(o: GenOrder, locale: string, signs: Record<string, string> = {}, kicker = "") {
  const t = L[(["pl", "en", "it"].includes(locale) ? locale : "en") as keyof typeof L];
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
  const chart = lay.chart === false ? null : reportChart(o.product, date, sun, locale, signs);
  return { facts: lay.facts === false ? [] : facts, cards: lay.cards === false ? [] : cards, banner: lay.banner !== false, images: lay.images ?? [], sun, chart };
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
