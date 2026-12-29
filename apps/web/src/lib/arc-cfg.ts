/** The style of the 22 arcana and the consultations of style (N103, 29/12/2026): setting «style», the names of the pictures and what is free. No imports: the browser and the server read it. */
export const OCC = ["office", "coffee", "friends", "night", "date", "weekend", "travel", "ceremony", "home", "city"] as const;
export const FACES = ["day", "evening", "front", "back"] as const;
export const MATTER = ["pat", "fab", "clo", "jew", "bag", "sho", "wat"] as const;
export type Occ = (typeof OCC)[number];
export type Face = (typeof FACES)[number];
export const CONSULTS = ["online", "home", "shopping", "look"] as const;
export type Consult = (typeof CONSULTS)[number];
export type StyleKind = "pack" | Consult;
export const STYLE_KINDS: StyleKind[] = ["pack", ...CONSULTS];
export type StyleItem = { on: boolean; pln: number; eur: number | null; /** Hours of a meeting. */ hours: number; /** Pack: days it stays open, 0 = for ever. Others: working days until the lookbook. */ days: number; /** Where we go in person. */ city: string };
export type StyleCfg = { items: Record<StyleKind, StyleItem>; /** Days of answers after the lookbook. */ support: number; /** Photographs of a wardrobe. */ photos: number; /** What is read without the pack. */ free: { occ: number; top: number; faces: number; programs: number; years: number } };
export const STYLE_DEFAULT: StyleCfg = {
  items: {
    pack: { on: true, pln: 99, eur: null, hours: 0, days: 0, city: "" }, online: { on: true, pln: 390, eur: null, hours: 1.5, days: 7, city: "" }, home: { on: true, pln: 890, eur: null, hours: 4, days: 10, city: "Warszawa" },
    shopping: { on: true, pln: 690, eur: null, hours: 3, days: 5, city: "Warszawa" }, look: { on: true, pln: 249, eur: null, hours: 0, days: 5, city: "" },
  },
  support: 14, photos: 40, free: { occ: 3, top: 5, faces: 2, programs: 1, years: 1 },
};
const n = (v: unknown, d: number, max: number) => (Number.isFinite(Number(v)) && v !== null && v !== "" && v !== undefined ? Math.min(max, Math.max(0, Number(v))) : d);
export function normalizeStyle(v: unknown): StyleCfg {
  const o = (v && typeof v === "object" ? v : {}) as Partial<StyleCfg>, D = STYLE_DEFAULT, f = (o.free ?? {}) as Partial<StyleCfg["free"]>;
  return {
    items: Object.fromEntries(STYLE_KINDS.map((k) => { const x = ((o.items ?? {}) as Partial<Record<StyleKind, Partial<StyleItem>>>)[k] ?? {}, d = D.items[k]; return [k, { on: x.on !== false, pln: n(x.pln, d.pln, 20000), eur: n(x.eur, 0, 9000) || null, hours: n(x.hours, d.hours, 12), days: Math.round(n(x.days, d.days, 3650)), city: String(x.city ?? d.city).slice(0, 80) }]; })) as StyleCfg["items"],
    support: Math.round(n(o.support, D.support, 90)), photos: Math.max(4, Math.round(n(o.photos, D.photos, 80))),
    free: { occ: Math.round(n(f.occ, D.free.occ, 10)), top: Math.round(n(f.top, D.free.top, 10)), faces: Math.round(n(f.faces, D.free.faces, 4)), programs: Math.round(n(f.programs, D.free.programs, 28)), years: Math.max(1, Math.round(n(f.years, D.free.years, 20))) },
  };
}

/** The pictures of an arcanum: the general look, the board of colours and cloths, ten occasions, four faces, ten pieces. */
export const ARC_PARTS = ["look", ...OCC, "board", ...FACES, ...Array.from({ length: 10 }, (_, i) => `top${i + 1}`)];
export const arcSlot = (a: number, part: string) => `arc.${a}.${part}`;
export const arcPic = (a: number, part: string, own?: Record<string, string>) => own?.[arcSlot(a, part)] ?? `https://houseofvenus.pl/gen/arcana/${a}/${part}.jpg`;

/** What the page of one arcanum receives, already in one language. A locked thing has no text. */
export type ArcOut = {
  n: number; name: string; title: string; words: string; line: string; look: string; board: string; palette: { hex: string; name: string }[];
  matter: { k: (typeof MATTER)[number]; t: string }[]; yes: string[]; no: string[]; top: { t: string; img: string | null }[]; occ: { k: Occ; t: string; img: string | null }[];
  makeup: string; hair: string; faces: { k: Face; img: string | null }[]; plus: string; minus: string; full: boolean;
};
export type Program = { k: number[]; b: "love" | "money" | "family" | "work" | "soul"; n: string; p: string; m: string; /** Not part of what is free. */ shut?: boolean };
export type YearText = { a: string; o: string; why: string; name: string };
/** The three numbers of a year of life: what happens (the energy of the age), why (the point opposite on the ring, forty years away), what it leaves (their sum). */
export type YearCode = { age: number; what: number; why: number; sum: number };
/** The general speech about a person (K10). */
export type PersonOut = { full: boolean; parts: { k: string; n: number; name: string; t: string[]; light?: string[]; shadow?: string[] }[] };
