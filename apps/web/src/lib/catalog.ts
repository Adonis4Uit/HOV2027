import { cleanFlaws, type Flaw } from "./flaws";
import { cleanTale, type Tale } from "./tale";
import type { Sign } from "@hov/astro/zodiac";
import { getSettings, toEur } from "./settings";
import { localizePiece, type PieceI18n } from "./piece-i18n";
import { createPublicClient } from "./supabase/public";

/** Every piece is a 1 of 1. Pieces live in the database; the list below is the offline fallback. */
/** A category slug; the list lives in the database (see lib/categories). */
export type Category = string;
export type Era = string;
export const OCCASIONS = ["office", "dinner", "wedding", "party", "travel", "weekend", "home"] as const;
export type Occasion = (typeof OCCASIONS)[number];
/** Names for the dashboard (the shop has its own, in messages › Shop.occasions). */
export const OCCASION_NAMES: Record<"pl" | "en" | "it", Record<Occasion, string>> = {
  pl: { office: "Biuro", dinner: "Kolacja", wedding: "Wesele", party: "Przyjęcie", travel: "Podróż", weekend: "Weekend", home: "Dom" },
  en: { office: "Office", dinner: "Dinner", wedding: "Wedding", party: "Party", travel: "Travel", weekend: "Weekend", home: "Home" },
  it: { office: "Ufficio", dinner: "Cena", wedding: "Matrimonio", party: "Festa", travel: "Viaggio", weekend: "Weekend", home: "Casa" },
};
export type Tone = "plum" | "ink" | "gold" | "celeste";
export type ProductStatus = "draft" | "available" | "reserved" | "sold";

export interface Product {
  id?: string;
  slug: string;
  title: string;
  maker: string;
  origin: string;
  year: number;
  era: Era;
  category: Category;
  size: string;
  price: number; // PLN
  priceEur: number;
  /** True when the euro price was set by hand rather than from the NBP rate. */
  eurFixed?: boolean;
  fabric: string;
  color: string;
  condition: string;
  measurements: string;
  venus: Sign[]; // the Venus signs it resonates with, best first
  tone: Tone;
  note: string;
  images?: string[];
  status?: ProductStatus;
  sold?: boolean;
  reserved?: boolean;
  isNew?: boolean;
  /** «Fast delivery»: ready to leave, ships within 24 hours. */
  fastShip?: boolean;
  /** When it is good to wear (see OCCASIONS), chosen in the editor of the piece. */
  occasions?: Occasion[];
  /** On sale: `price`/`priceEur` hold the sale price, `was`/`wasEur` the original. */
  onSale?: boolean;
  was?: number;
  wasEur?: number;
  saleEndsAt?: string | null;
  saleStartsAt?: string | null;
  saleLabel?: string | null;
  /** A sale is scheduled but not started yet: its percentage, for the "from <date>" teaser. */
  upcomingOff?: number;
  /** Saved values for the editor. */
  salePrice?: number | null;
  salePriceEur?: number | null;
  /** The Velvet Rope: hidden until opened by a code or by the member's Venus, or until `velvetUntil`. */
  velvet?: boolean;
  velvetCode?: string | null;
  velvetSigns?: Sign[];
  velvetUntil?: string | null;
  /** Story of the piece (Admin › Products): provenance, a timeline, restorations, before/after photos. */
  story?: PieceStory | null;
  /** Its marks, seen up close (switch «flawLens»). */
  flaws?: Flaw[];
  /** H35: its story in four photos (undefined before the database step of 29/12/2026). */
  tale?: Tale[];
  /** 30-second atelier voice note about the piece. */
  audioUrl?: string | null;
  /** The other languages, as saved (see lib/piece-i18n); gone once the piece has been read in the language of the visitor. */
  i18n?: PieceI18n | null;
  /** Its names in every language, for the search. */
  words?: string;
  /** When it came into the shop. */
  addedAt?: string | null;
}

export type PieceStory = { intro?: string; restorations?: string; before?: string; after?: string; timeline?: { year: string; text: string }[] };
/** A story worth showing: at least one of its parts is filled in. */
export const hasStory = (s: PieceStory | null | undefined): s is PieceStory =>
  !!s && !!(s.intro?.trim() || s.restorations?.trim() || s.before || s.after || s.timeline?.some((x) => x.text?.trim()));

type Row = {
  id: string; slug: string; title: string; maker: string | null; origin: string | null; year: number | null;
  era: string | null; category: string; size: string | null; price: number | string; price_eur: number | string | null;
  fabric: string | null; color: string | null; condition: string | null; measurements: string | null; venus: string[];
  tone: string; note: string | null; images: string[]; status: ProductStatus; is_new: boolean; fast_ship?: boolean | null; occasions?: string[] | null; sort: number;
  sale_price?: number | string | null; sale_price_eur?: number | string | null; sale_ends_at?: string | null;
  sale_starts_at?: string | null; sale_label?: string | null;
  velvet?: boolean; velvet_code?: string | null; velvet_signs?: string[] | null; velvet_until?: string | null;
  story?: PieceStory | null; audio_url?: string | null; i18n?: PieceI18n | null; flaws?: unknown; tale?: unknown;
  created_at?: string | null; published_at?: string | null;
};

export const fromRow = (r: Row): Product => ({
  id: r.id,
  slug: r.slug,
  title: r.title,
  maker: r.maker ?? "",
  origin: r.origin ?? "",
  year: r.year ?? 0,
  era: (r.era ?? "90s") as Era,
  category: r.category as Category,
  size: r.size ?? "",
  price: Number(r.price),
  priceEur: Number(r.price_eur ?? 0),
  fabric: r.fabric ?? "",
  color: r.color ?? "",
  condition: r.condition ?? "",
  measurements: r.measurements ?? "",
  venus: (r.venus?.length ? r.venus : ["libra"]) as Sign[],
  tone: (r.tone ?? "plum") as Tone,
  note: r.note ?? "",
  images: r.images ?? [],
  status: r.status,
  sold: r.status === "sold",
  reserved: r.status === "reserved",
  isNew: r.is_new,
  fastShip: !!r.fast_ship,
  occasions: (r.occasions ?? []).filter((o): o is Occasion => (OCCASIONS as readonly string[]).includes(o)),
  salePrice: r.sale_price == null ? null : Number(r.sale_price),
  salePriceEur: r.sale_price_eur == null ? null : Number(r.sale_price_eur),
  saleEndsAt: r.sale_ends_at ?? null,
  saleStartsAt: r.sale_starts_at ?? null,
  saleLabel: r.sale_label ?? null,
  velvet: !!r.velvet,
  velvetCode: r.velvet_code ?? null,
  velvetSigns: (r.velvet_signs ?? []) as Sign[],
  velvetUntil: r.velvet_until ?? null,
  story: r.story && typeof r.story === "object" ? r.story : null,
  flaws: cleanFlaws(r.flaws),
  ...(r.tale !== undefined && { tale: cleanTale(r.tale) }),
  audioUrl: r.audio_url ?? null,
  i18n: r.i18n && typeof r.i18n === "object" ? r.i18n : null,
  addedAt: r.published_at ?? r.created_at ?? null,
});

/** A Velvet Rope piece still behind the rope (its public date not reached). */
export const isRoped = (p: Product, now = Date.now()) => !!p.velvet && (!p.velvetUntil || new Date(p.velvetUntil).getTime() > now);

/** Whether this visitor may see a roped piece: one of their codes, or their Venus sign. */
export const ropeOpen = (p: Product, codes: string[], venus: string | null) =>
  !isRoped(p) || (!!p.velvetCode && codes.includes(p.velvetCode.trim().toUpperCase())) || (!!venus && (p.velvetSigns ?? []).includes(venus as Sign));

/** Applies a running sale: the shown price becomes the sale price, the original moves to `was`. */
export function withSale(p: Product, rate: number, now = Date.now()): Product {
  const valid = p.salePrice != null && p.salePrice < p.price && (!p.saleEndsAt || new Date(p.saleEndsAt).getTime() > now);
  const started = !p.saleStartsAt || new Date(p.saleStartsAt).getTime() <= now;
  if (valid && !started) return { ...p, upcomingOff: Math.round((1 - p.salePrice! / p.price) * 100) };
  const running = valid && started;
  if (!running) return p;
  const sale = p.salePrice!;
  return { ...p, onSale: true, was: p.price, wasEur: p.priceEur, price: sale, priceEur: p.salePriceEur ?? toEur(sale, rate), eurFixed: p.salePriceEur != null };
}

const FALLBACK: Product[] = [
  { slug: "1987-silk-corset-gown", title: "Silk Corset Gown", maker: "Atelier Paris", origin: "Paris", year: 1987, era: "80s", category: "dresses", size: "S", price: 4200, priceEur: 985, fabric: "Silk satin, internal boning", color: "Plum", condition: "Excellent", measurements: "Bust 84 · Waist 64 · Length 142 cm", venus: ["scorpio", "libra"], tone: "plum", note: "Boned silk for a Scorpio Venus: control on the outside, heat underneath.", isNew: true },
  { slug: "1996-leather-trench", title: "Lacquered Leather Trench", maker: "Milano", origin: "Milan", year: 1996, era: "90s", category: "coats", size: "M", price: 3100, priceEur: 725, fabric: "Lacquered lambskin, viscose lining", color: "Black", condition: "Very good", measurements: "Shoulders 42 · Length 118 cm", venus: ["capricorn", "scorpio"], tone: "ink", note: "Lacquered leather holds a line the way Capricorn Venus likes its boundaries.", isNew: true },
  { slug: "1974-faux-fur-coat", title: "Champagne Faux Fur", maker: "London", origin: "London", year: 1974, era: "70s", category: "coats", size: "M", price: 2650, priceEur: 620, fabric: "Modacrylic pile, satin lining", color: "Champagne", condition: "Very good", measurements: "Shoulders 41 · Length 96 cm", venus: ["leo", "taurus"], tone: "gold", note: "Champagne pile and a swing hem: pure Leo Venus theatre.", isNew: true },
  { slug: "2003-satin-slip", title: "Bias-cut Satin Slip", maker: "New York", origin: "New York", year: 2003, era: "Y2K", category: "dresses", size: "XS", price: 980, priceEur: 230, fabric: "Silk-blend satin", color: "Midnight blue", condition: "Excellent", measurements: "Bust 80 · Length 128 cm", venus: ["pisces", "cancer"], tone: "celeste", note: "Cut on the bias, it moves like water. Made for Pisces Venus.", isNew: true },
  { slug: "1969-space-age-shift", title: "Silver Space-Age Shift", maker: "Paris", origin: "Paris", year: 1969, era: "60s", category: "dresses", size: "S", price: 2300, priceEur: 540, fabric: "Metallic jersey, vinyl trim", color: "Silver", condition: "Very good", measurements: "Bust 84 · Length 86 cm", venus: ["aquarius", "gemini"], tone: "celeste", note: "Yesterday's idea of tomorrow: an Aquarius Venus wears it without explaining." },
  { slug: "1985-tuxedo-blazer", title: "Wool Tuxedo Blazer", maker: "Paris", origin: "Paris", year: 1985, era: "80s", category: "tailoring", size: "M", price: 1850, priceEur: 435, fabric: "Wool barathea, silk satin lapels", color: "Black", condition: "Excellent", measurements: "Shoulders 43 · Length 74 cm", venus: ["aries", "capricorn"], tone: "ink", note: "Strong shoulders, nothing in the way: an Aries Venus arrives first." },
  { slug: "1978-camel-cashmere-coat", title: "Camel Cashmere Coat", maker: "Biella", origin: "Biella", year: 1978, era: "70s", category: "coats", size: "L", price: 3400, priceEur: 795, fabric: "Double-face cashmere", color: "Camel", condition: "Very good", measurements: "Shoulders 46 · Length 122 cm", venus: ["taurus", "virgo"], tone: "gold", note: "Weight you can feel in the hand. Taurus Venus chooses by touch." },
  { slug: "1992-chantilly-lace-blouse", title: "Chantilly Lace Blouse", maker: "Calais", origin: "Calais", year: 1992, era: "90s", category: "tops", size: "S", price: 890, priceEur: 210, fabric: "Chantilly lace, silk crêpe", color: "Black", condition: "Excellent", measurements: "Bust 88 · Length 62 cm", venus: ["scorpio", "cancer"], tone: "plum", note: "Black lace reveals slowly. Scorpio Venus understands the pause." },
  { slug: "1965-graphic-silk-scarf", title: "Graphic Silk Carré", maker: "Como", origin: "Como", year: 1965, era: "60s", category: "accessories", size: "M", price: 640, priceEur: 150, fabric: "Silk twill, hand-rolled edges", color: "Violet, ivory, gold", condition: "Very good", measurements: "88 × 88 cm", venus: ["gemini", "sagittarius"], tone: "gold", note: "Two moods in one square. Gemini Venus will tie it four ways." },
  { slug: "1976-suede-safari-jacket", title: "Suede Safari Jacket", maker: "Florence", origin: "Florence", year: 1976, era: "70s", category: "tailoring", size: "M", price: 1950, priceEur: 455, fabric: "Goat suede, horn buttons", color: "Cognac", condition: "Good", measurements: "Shoulders 42 · Length 72 cm", venus: ["sagittarius", "aries"], tone: "gold", note: "Pockets for a passport. Sagittarius Venus is already elsewhere." },
  { slug: "1958-taffeta-cocktail-dress", title: "Rose Taffeta Cocktail Dress", maker: "Rome", origin: "Rome", year: 1958, era: "50s", category: "dresses", size: "XS", price: 2750, priceEur: 645, fabric: "Silk taffeta, tulle underskirt", color: "Dusty rose", condition: "Very good", measurements: "Bust 82 · Waist 60 · Length 104 cm", venus: ["libra", "leo"], tone: "plum", note: "Couture proportions and one perfect bow: Libra Venus in balance." },
  { slug: "1999-linen-shirt-dress", title: "Ivory Linen Shirt-Dress", maker: "Antwerp", origin: "Antwerp", year: 1999, era: "90s", category: "dresses", size: "M", price: 1150, priceEur: 270, fabric: "Heavy Belgian linen", color: "Ivory", condition: "Excellent", measurements: "Bust 92 · Length 118 cm", venus: ["virgo", "taurus"], tone: "celeste", note: "Pressed seams, honest linen. Virgo Venus asks for nothing extra." },
  { slug: "1983-gold-lame-gown", title: "Gold Lamé Gown", maker: "Paris", origin: "Paris", year: 1983, era: "80s", category: "dresses", size: "S", price: 3900, priceEur: 915, fabric: "Lamé, silk lining", color: "Gold", condition: "Very good", measurements: "Bust 84 · Length 150 cm", venus: ["leo"], tone: "gold", note: "Found a Leo Venus in Warsaw within a day.", sold: true },
  { slug: "1990-cashmere-turtleneck", title: "Cashmere Turtleneck", maker: "Scotland", origin: "Hawick", year: 1990, era: "90s", category: "knitwear", size: "M", price: 720, priceEur: 170, fabric: "Two-ply cashmere", color: "Cream", condition: "Excellent", measurements: "Bust 96 · Length 64 cm", venus: ["taurus", "capricorn"], tone: "gold", note: "Gone to a Taurus Venus in Warsaw.", sold: true },
  { slug: "2001-chiffon-maxi", title: "Lilac Chiffon Maxi", maker: "London", origin: "London", year: 2001, era: "Y2K", category: "dresses", size: "S", price: 1300, priceEur: 305, fabric: "Layered silk chiffon", color: "Lilac", condition: "Very good", measurements: "Bust 84 · Length 140 cm", venus: ["pisces", "libra"], tone: "celeste", note: "Floated off to a Pisces Venus in Milan.", sold: true },
];

export const CATEGORIES: Category[] = ["dresses", "coats", "tailoring", "tops", "knitwear", "accessories"];
export const ERAS: Era[] = ["Pre-1950", "50s", "60s", "70s", "80s", "90s", "Y2K", "2010s", "Contemporary"];
export const SIZES = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "One size"] as const;

/**
 * Every published piece the public may see (no drafts, no piece still behind the Velvet Rope), in shop order.
 * `locale` = the language of the visitor: always pass it where the names or the texts of the pieces are shown.
 */
export async function listProducts(locale?: string): Promise<Product[]> {
  return (await listAllProducts(locale)).filter((p) => !isRoped(p));
}

/** Every published piece, Velvet Rope pieces included. Falls back to the built-in list offline. */
export async function listAllProducts(locale?: string): Promise<Product[]> {
  // Shop switched off in the dashboard: no piece, price or suggestion anywhere on the site.
  if (!(await getSettings()).shopEnabled) return [];
  try {
    const { data, error } = await createPublicClient()
      .from("products")
      .select("*")
      .neq("status", "draft")
      .order("sort", { ascending: true })
      .order("created_at", { ascending: false });
    if (error || !data) throw error ?? new Error("no data");
    const { fx } = await getSettings();
    return (data as Row[])
      .map(fromRow)
      .map((p) => (p.priceEur > 0 ? { ...p, eurFixed: true } : { ...p, priceEur: toEur(p.price, fx.eur_pln) }))
      .map((p) => localizePiece(withSale(p, fx.eur_pln), locale));
  } catch {
    return FALLBACK.map((p) => localizePiece<Product>({ ...p, images: [`/media/products/${p.slug}.jpg`], status: p.sold ? "sold" : "available" }, locale));
  }
}

export const available = async (locale?: string) => (await listProducts(locale)).filter((p) => !p.sold);
export const soldProducts = async (locale?: string) => (await listProducts(locale)).filter((p) => p.sold);
export const forSign = async (sign: Sign, locale?: string) => (await available(locale)).filter((p) => p.venus.includes(sign));
export const onSaleProducts = async (locale?: string) => (await available(locale)).filter((p) => p.onSale);
export const productBySlug = async (slug: string, locale?: string) => (await listProducts(locale)).find((p) => p.slug === slug) ?? null;
/** Includes pieces behind the Velvet Rope (the page shows them a teaser instead). */
export const productBySlugAll = async (slug: string, locale?: string) => (await listAllProducts(locale)).find((p) => p.slug === slug) ?? null;
/**
 * The names of the pieces in a language, for what keeps only the name of the day (orders, certificates, shared lists, the bag, auctions).
 * Found by address, by id or, as the last chance, by the name in the main language: `names.of(slug ?? id, title)`.
 */
export async function pieceNames(locale: string): Promise<{ of: (key: string | null | undefined, title: string) => string; map: Record<string, string> }> {
  const [base, here] = await Promise.all([listAllProducts(), listAllProducts(locale)]), map: Record<string, string> = {}, byTitle: Record<string, string> = {};
  here.forEach((p, i) => { map[p.slug] = p.title; if (p.id) map[p.id] = p.title; byTitle[base[i]?.title ?? ""] = p.title; });
  return { of: (key, title) => (key && map[key]) || byTitle[title] || title, map };
}
