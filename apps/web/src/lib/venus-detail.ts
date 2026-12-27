import type { Sign } from "@hov/astro/zodiac";

/** G32 (switch «venusDetail»): a detail to look for on a garment, one a day, among those loved by the sign where Venus is today. `find` recognises it in the words of a piece (pl, en, it). */
export const DETAILS: readonly { k: string; signs: readonly Sign[]; find: RegExp }[] = [
  { k: "pearl", signs: ["cancer", "pisces", "libra", "taurus"], find: /pearl|perł|perl[ae]/i }, { k: "gold", signs: ["leo", "capricorn", "aries", "sagittarius"], find: /gold(en)? (button|buckle|hardware)|złot|dorat|ottone|brass/i },
  { k: "bow", signs: ["libra", "leo", "pisces"], find: /\bbow\b|kokard|fiocco|lavalli/i }, { k: "lining", signs: ["scorpio", "aquarius", "virgo", "capricorn"], find: /lining|lined|podszew|foder/i },
  { k: "cuff", signs: ["gemini", "virgo", "aries"], find: /cuff|mankiet|polsin/i }, { k: "pleat", signs: ["virgo", "gemini", "libra"], find: /pleat|plis|zakład|piegh/i },
  { k: "collar", signs: ["cancer", "gemini", "capricorn"], find: /collar|lapel|kołnierz|klap[ay]|collett|bavero|revers/i }, { k: "belt", signs: ["capricorn", "scorpio", "aries", "taurus"], find: /\bbelt|pask(iem|a|iem)|pasek|cintur/i },
  { k: "lace", signs: ["pisces", "cancer", "scorpio"], find: /\blace|koronk|pizzo/i }, { k: "seam", signs: ["aries", "aquarius", "sagittarius"], find: /top-?stitch|contrast|stębn|przeszyc|impuntur/i },
  { k: "pocket", signs: ["sagittarius", "gemini", "taurus", "virgo"], find: /pocket|kiesze|tasc/i }, { k: "embroidery", signs: ["taurus", "leo", "cancer", "pisces"], find: /embroider|haft|ricam/i },
  { k: "back", signs: ["scorpio", "libra", "aquarius"], find: /open back|low back|odkryt\w+ plec|plecach|schiena/i }, { k: "shoulder", signs: ["aries", "leo", "capricorn", "aquarius"], find: /shoulder|ramion|ramiona|spall/i },
  { k: "fringe", signs: ["sagittarius", "gemini", "leo"], find: /fringe|frędzl|frang/i }, { k: "velvet", signs: ["scorpio", "taurus", "pisces"], find: /velvet|aksamit|velluto/i },
  { k: "shine", signs: ["aquarius", "leo", "libra"], find: /metallic|lam[eé]|sequin|cekin|paillett|metaliczn|metallizz/i }, { k: "drape", signs: ["pisces", "taurus", "cancer", "libra"], find: /drap|udrapow|bias|ze skosu|sbieco/i },
];
/** The same all day, for everybody. */
export function detailOf(sign: Sign, day: Date) { const own = DETAILS.filter((d) => d.signs.includes(sign)), n = Math.floor((Date.UTC(day.getFullYear(), day.getMonth(), day.getDate())) / 86_400_000); return own[n % own.length]!; }
export type DetailPiece = { slug: string; title: string; img: string | null; venus: Sign[]; has: string[]; price: number; priceEur: number };
export const hasOf = (words: string) => DETAILS.filter((d) => d.find.test(words)).map((d) => d.k);
