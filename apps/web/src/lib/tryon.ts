import { CUT_OPTIONS, type Cut } from "./fit/garments";
import { createPublicClient } from "./supabase/public";

export const GARMENT_CATEGORIES = ["dress", "top", "jacket", "coat", "trousers", "skirt", "hat", "shoes", "jewelry"] as const;
/** How an accessory is built in 3D (clothes do not need one). */
export const GARMENT_SHAPES = { hat: ["widebrim", "fedora", "beret"], shoes: ["heels", "oxford", "boots"], jewelry: ["necklace", "pearls", "earrings", "bracelet"] } as const;
export const CLOTHES = ["dress", "top", "jacket", "coat", "trousers", "skirt"] as const;
export type GarmentCategory = (typeof GARMENT_CATEGORIES)[number];
/** Fabrics the 3D room knows (each has its own weave, sheen and gloss). "matte" is the old word for cotton. */
export const GARMENT_FINISHES = ["matte", "cotton", "linen", "silk", "satin", "velvet", "wool", "tweed", "herringbone", "denim", "knit", "leather", "patent", "chiffon", "sequin", "metal", "pearl"] as const;
/** A printed or woven pattern laid over the fabric, in the second colour. */
export const GARMENT_PATTERNS = ["none", "pinstripe", "stripe", "check", "houndstooth", "polka"] as const;
export type GarmentPattern = (typeof GARMENT_PATTERNS)[number];
export { CUT_OPTIONS, type Cut };
export type GarmentFinish = (typeof GARMENT_FINISHES)[number];
export type Views = { front?: string; side?: string; back?: string };
/** A piece the mannequin can wear: its packshot, cloth, and the photorealistic pictures of it worn. */
export type Garment = {
  id: string;
  slug: string;
  name: Record<string, string>;
  note: Record<string, string>;
  category: GarmentCategory;
  shape?: string | null;
  gender: "female" | "male" | "unisex";
  packshot: string | null;
  color: string;
  color2?: string | null;
  finish: GarmentFinish;
  /** A pattern in the second colour (clothes only). */
  pattern?: GarmentPattern | null;
  /** How the piece is cut on the body (fit, length, sleeve, neck, leg, buttons, flare); empty = the usual cut of its category. */
  cut?: Cut | null;
  renders: { female?: Views; male?: Views };
  /** Venus signs the piece speaks to (the first is the main one) and the style it stands for. */
  venus?: string[] | null;
  style?: Record<string, string> | null;
  product_slug: string | null;
  is_sample: boolean;
  visible: boolean;
  sort: number;
};

export const TRYON_MEDIA = "https://kwtphyuywrnlxulanqsd.supabase.co/storage/v1/object/public/media/gen/tryon";
const v = (slug: string): Views => ({ front: `${TRYON_MEDIA}/${slug}-front.png`, side: `${TRYON_MEDIA}/${slug}-side.png`, back: `${TRYON_MEDIA}/${slug}-back.png` });
const sample = (i: number, slug: string, category: GarmentCategory, gender: "female" | "male" | "unisex", color: string, finish: GarmentFinish, name: [string, string, string], note: [string, string, string], shape: string | null = null, color2: string | null = null, venus: string[] = [], style: [string, string, string] | null = null): Garment => ({
  venus, style: style ? { pl: style[0], en: style[1], it: style[2] } : null,
  id: `sample-${slug}`, slug, category, shape, gender, color, color2, finish, packshot: `${TRYON_MEDIA}/${slug}-pack.png`, renders: shape ? {} : { [gender]: v(slug) }, product_slug: null, is_sample: true, visible: true, sort: i * 10,
  name: { pl: name[0], en: name[1], it: name[2] }, note: { pl: note[0], en: note[1], it: note[2] },
});
/** The first sample pieces (pictures made for testing the fitting room; not pieces of the shop). */
const SAMPLES: Garment[] = [
  sample(1, "silk-slip-dress", "dress", "female", "#6E1F2B", "satin", ["Jedwabna sukienka na ramiączkach", "Silk slip dress", "Abito sottoveste in seta"], ["Lata 90., cięta ze skosu, głębokie bordo.", "1990s, cut on the bias, deep burgundy.", "Anni '90, taglio in sbieco, bordeaux profondo."], null, null, ["scorpio", "libra", "pisces"], ["Płynna zmysłowość", "Liquid sensuality", "Sensualità liquida"]),
  sample(2, "ivory-blazer", "jacket", "female", "#E9E1D0", "wool", ["Dwurzędowa marynarka w kolorze kości słoniowej", "Ivory double-breasted blazer", "Blazer doppiopetto avorio"], ["Lata 80., mocne ramiona, złote guziki.", "1980s, strong shoulders, gold buttons.", "Anni '80, spalle forti, bottoni dorati."], null, null, ["leo", "capricorn", "libra"], ["Cicha władza", "Quiet power", "Potere silenzioso"]),
  sample(3, "emerald-trousers", "trousers", "female", "#1F6B4F", "wool", ["Szmaragdowe spodnie z szerokimi nogawkami", "Emerald wide-leg trousers", "Pantaloni palazzo smeraldo"], ["Wysoki stan, kant, wełna.", "High waist, pressed crease, wool.", "Vita alta, piega stirata, lana."], null, null, ["taurus", "sagittarius", "virgo"], ["Kolor z charakterem", "Colour with character", "Colore di carattere"]),
  sample(4, "herringbone-coat", "coat", "male", "#4A4A4C", "wool", ["Płaszcz w jodełkę", "Herringbone overcoat", "Cappotto spigato"], ["Grafitowa wełna, do kolan, trzy guziki.", "Charcoal wool, knee length, three buttons.", "Lana antracite, al ginocchio, tre bottoni."], null, null, ["capricorn", "virgo", "taurus"], ["Klasyka z archiwum", "Archive classic", "Classico d'archivio"]),
  sample(6, "burgundy-wide-hat", "hat", "female", "#5E1A2A", "wool", ["Kapelusz z szerokim rondem", "Wide-brim felt hat", "Cappello a tesa larga"], ["Bordowy filc, czarna wstążka.", "Burgundy felt, black ribbon.", "Feltro bordeaux, nastro nero."], "widebrim", "#141113", ["leo", "scorpio"], ["Tajemnica w rondzie", "Mystery under the brim", "Mistero sotto la tesa"]),
  sample(7, "charcoal-fedora", "hat", "male", "#3E3E42", "wool", ["Fedora grafitowa", "Charcoal fedora", "Fedora antracite"], ["Filc, rypsowa wstążka.", "Felt, grosgrain band.", "Feltro, nastro in gros-grain."], "fedora", "#141113", ["capricorn", "gemini"], ["Stary Hollywood", "Old Hollywood", "Vecchia Hollywood"]),
  sample(8, "black-patent-pumps", "shoes", "female", "#121114", "leather", ["Czółenka lakierowane", "Patent stiletto pumps", "Décolleté in vernice"], ["Szpic, szpilka, czarny lakier.", "Pointed toe, stiletto heel, black patent.", "Punta, tacco a spillo, vernice nera."], "heels", null, ["scorpio", "capricorn"], ["Ostra elegancja", "Sharp elegance", "Eleganza affilata"]),
  sample(9, "cognac-oxfords", "shoes", "male", "#8A4B24", "leather", ["Oksfordy koniakowe", "Cognac oxford brogues", "Oxford brogue cognac"], ["Skóra, perforacje, skórzana podeszwa.", "Leather, broguing, leather sole.", "Pelle, bucature, suola in cuoio."], "oxford", "#2A1A12", ["taurus", "virgo"], ["Rzemiosło", "Craft", "Artigianato"]),
  sample(10, "gold-medallion", "jewelry", "unisex", "#D4AF5F", "metal", ["Złoty łańcuch z medalionem", "Gold chain with medallion", "Catena d'oro con medaglione"], ["Vintage, okrągły medalion.", "Vintage, round medallion.", "Vintage, medaglione tondo."], "necklace", null, ["leo", "taurus"], ["Złoty akcent", "Golden accent", "Accento d'oro"]),
  sample(11, "pearl-strand", "jewelry", "female", "#F3EEE4", "pearl", ["Sznur pereł", "Pearl strand", "Filo di perle"], ["Klasyczny, jeden sznur.", "Classic single strand.", "Classico, un solo filo."], "pearls", null, ["libra", "cancer"], ["Czysta klasyka", "Pure classic", "Classico puro"]),
  sample(12, "garnet-drops", "jewelry", "female", "#D4AF5F", "metal", ["Kolczyki z granatami", "Garnet drop earrings", "Orecchini pendenti con granati"], ["Złoto, bordowe kamienie.", "Gold, burgundy stones.", "Oro, pietre bordeaux."], "earrings", "#6E1F2B", ["scorpio", "aries"], ["Iskra", "A spark", "Una scintilla"]),
  sample(5, "plum-velvet-jacket", "jacket", "male", "#4B1F3A", "velvet", ["Aksamitna marynarka śliwkowa", "Plum velvet dinner jacket", "Giacca da sera in velluto prugna"], ["Lata 70., satynowe klapy.", "1970s, satin peak lapels.", "Anni '70, revers a lancia in raso."], null, null, ["scorpio", "leo", "pisces"], ["Wieczorny dandys", "Evening dandy", "Dandy da sera"]),
];
/** How the samples are cut and woven (what their names promise): set here so the mannequin shows it without a visit to the dashboard. */
const SAMPLE_MAKE: Record<string, Pick<Garment, "cut" | "finish" | "pattern">> = {
  "ivory-blazer": { cut: { buttons: "double" }, finish: "wool" },
  "emerald-trousers": { cut: { leg: "wide" }, finish: "wool" },
  "herringbone-coat": { cut: { buttons: "single", length: "knee" }, finish: "herringbone" },
  "plum-velvet-jacket": { cut: { buttons: "single", fit: "slim" }, finish: "velvet" },
  "silk-slip-dress": { cut: { neck: "straps", length: "midi", fit: "slim", flare: 0.2 }, finish: "silk" },
};
export const SAMPLE_GARMENTS: Garment[] = SAMPLES.map((g) => ({ ...g, ...(SAMPLE_MAKE[g.slug] ?? {}) }));
export const MANNEQUIN_PHOTO = { female: `${TRYON_MEDIA}/mannequin-f.png`, male: `${TRYON_MEDIA}/mannequin-m.png` };

/** Garments of the fitting room: the table when it has rows, the samples otherwise. */
/** Admin › HOV APP › Fitting room keeps the pieces in one setting; until it is saved once, the samples show. */
export function normalizeGarments(v: unknown): Garment[] {
  if (!Array.isArray(v)) return [];
  const str = (x: unknown) => (typeof x === "string" ? x : "");
  const rec = (x: unknown): Record<string, string> => (x && typeof x === "object" ? Object.fromEntries(Object.entries(x as Record<string, unknown>).filter(([, val]) => typeof val === "string") as [string, string][]) : {});
  const views = (x: unknown): Views => { const r = rec(x); return { front: r.front, side: r.side, back: r.back }; };
  return (v as Partial<Garment>[])
    .filter((g) => g && typeof g.slug === "string" && /^[a-z0-9-]{1,60}$/.test(g.slug) && (GARMENT_CATEGORIES as readonly string[]).includes(g.category as string))
    .map((g, i) => ({
      id: str(g.id) || `g-${g.slug}`,
      slug: g.slug as string,
      name: rec(g.name),
      note: rec(g.note),
      category: g.category as GarmentCategory,
      shape: str(g.shape) || null,
      gender: g.gender === "male" || g.gender === "female" ? g.gender : "unisex",
      packshot: str(g.packshot) || null,
      color: /^#[0-9a-f]{6}$/i.test(str(g.color)) ? str(g.color) : "#8a6f5c",
      color2: /^#[0-9a-f]{6}$/i.test(str(g.color2)) ? str(g.color2) : null,
      finish: (GARMENT_FINISHES as readonly string[]).includes(str(g.finish)) ? (g.finish as GarmentFinish) : "matte",
      pattern: (GARMENT_PATTERNS as readonly string[]).includes(str(g.pattern)) && g.pattern !== "none" ? (g.pattern as GarmentPattern) : null,
      cut: cleanCut(g.cut),
      renders: { female: g.renders?.female ? views(g.renders.female) : undefined, male: g.renders?.male ? views(g.renders.male) : undefined },
      venus: Array.isArray(g.venus) ? g.venus.filter((x) => typeof x === "string").slice(0, 4) : null,
      style: g.style ? rec(g.style) : null,
      product_slug: str(g.product_slug) || null,
      is_sample: g.is_sample === true,
      visible: g.visible !== false,
      sort: Number.isFinite(Number(g.sort)) ? Number(g.sort) : i * 10,
    }));
}
/** Keeps only the cut options the engine knows. */
export function cleanCut(v: unknown): Cut | null {
  if (!v || typeof v !== "object") return null;
  const src = v as Record<string, unknown>, out: Record<string, unknown> = {};
  for (const k of ["fit", "length", "sleeve", "neck", "leg", "buttons"] as const) if ((CUT_OPTIONS[k] as readonly string[]).includes(String(src[k] ?? ""))) out[k] = src[k];
  const f = Number(src.flare);
  if (src.flare !== undefined && src.flare !== null && src.flare !== "" && Number.isFinite(f)) out.flare = Math.min(1, Math.max(0, f));
  return Object.keys(out).length ? (out as Cut) : null;
}
/** Every piece, hidden ones too (the dashboard). */
export async function getAllGarments(): Promise<{ list: Garment[]; saved: boolean }> {
  try {
    const { data, error } = await createPublicClient().from("site_settings").select("value").eq("key", "tryon_garments").maybeSingle();
    if (error || !data) return { list: SAMPLE_GARMENTS, saved: false };
    return { list: normalizeGarments(data.value), saved: true };
  } catch {
    return { list: SAMPLE_GARMENTS, saved: false };
  }
}
export async function getGarments(): Promise<Garment[]> {
  const { list } = await getAllGarments();
  return list.filter((g) => g.visible).sort((a, c) => a.sort - c.sort);
}
export const gname = (g: Pick<Garment, "name" | "slug">, locale: string) => g.name?.[locale] || g.name?.en || g.name?.pl || g.slug;
