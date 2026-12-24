/**
 * The pieces of the house for Google and Pinterest (idea 50 of N48, switch «productFeed»): one file for each language at
 * /feeds/pl.xml, /feeds/en.xml and /feeds/it.xml, in the format both read (RSS 2.0 with Google's names). They come and take it by
 * themselves every day; a sold piece is not in it any more. Nothing is sent from here and no cookie is involved.
 */
import { categoryLabel, getCategories } from "./categories";
import { listProducts, type Product } from "./catalog";
import { productImage } from "./media";
import { eurOf } from "./money";
import { abs } from "./seo";
import { getSettings } from "./settings";
import { SITE_URL } from "./site-url";

export const FEED_LANGS = ["pl", "en", "it"] as const;
export type FeedLang = (typeof FEED_LANGS)[number];
export type FeedGap = "photo" | "size" | "color" | "text" | "stock";
/** Our categories in Google's list (the number is the same in every language). */
const GOOGLE: Record<string, number> = { dresses: 2271, coats: 5598, furs: 5598, tailoring: 5598, tops: 212, knitwear: 212, skirts: 1581, trousers: 204, hats: 173, bags: 3032, shoes: 187, jewellery: 188, accessories: 167 };
const EU = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PT", "RO", "SK", "SI", "ES", "SE"];
/** Without these Google refuses clothes; a short text is only a weak listing. */
export const HARD: FeedGap[] = ["photo", "color", "size"];

export function gapsOf(p: Product): FeedGap[] {
  const out: FeedGap[] = [];
  if (!p.images?.length) out.push("photo");
  if (!p.color?.trim()) out.push("color");
  if (!p.size?.trim() && !["accessories", "bags", "jewellery"].includes(p.category)) out.push("size");
  if ((p.note ?? "").trim().length < 80) out.push("text");
  return out;
}
/** What goes in: what can be bought now and has what Google asks for. */
export const inFeed = (p: Product) => !!p.id && !p.sold && !gapsOf(p).some((g) => HARD.includes(g));

const esc = (v: unknown) => String(v ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const TITLE: Record<FeedLang, string> = { pl: "House of Venus, moda vintage", en: "House of Venus, vintage fashion", it: "House of Venus, moda vintage" };

/** null = the list cannot be read now: better no file than one without pieces (Google would drop them all). */
export async function feedXml(lang: FeedLang): Promise<string | null> {
  const [all, s, cats] = await Promise.all([listProducts(lang), getSettings(), getCategories()]);
  if (!all.length || all.some((p) => !p.id)) return null;
  const pln = lang === "pl", cur = pln ? "PLN" : "EUR", rate = s.fx.eur_pln, money = (n: number) => `${n.toFixed(2)} ${cur}`;
  const items = all.filter(inFeed).map((p) => {
    const now = pln ? p.price : p.priceEur, was = p.onSale ? (pln ? p.was : p.wasEur) : null, pics = (p.images ?? []).map((_, i) => abs(productImage(p, i))).filter((x): x is string => !!x);
    const label = categoryLabel(cats.find((c) => c.slug === p.category), p.category, lang), free = p.price >= s.shipping.free_over, ship = free ? 0 : pln ? s.shipping.pl : eurOf(s.shipping.eu, null, rate);
    const text = [p.note, p.fabric, p.condition, p.measurements].filter(Boolean).join(". ").replace(/\.\s*\./g, ".").slice(0, 4900), g = (k: string, v: unknown) => (v === "" || v == null ? "" : `<g:${k}>${esc(v)}</g:${k}>`);
    return `<item>${g("id", p.slug.slice(0, 50))}${g("title", [p.title, p.color, p.size].filter(Boolean).join(", ").slice(0, 150))}${g("description", text || p.title)}${g("link", `${SITE_URL}/${lang}/shop/${p.slug}?currency=${cur}`)}${g("image_link", pics[0])}${pics.slice(1, 11).map((x) => g("additional_image_link", x)).join("")}`
      + `${g("availability", p.reserved ? "out_of_stock" : "in_stock")}${g("price", money(was ?? now))}${was ? g("sale_price", money(now)) + (p.saleEndsAt ? g("sale_price_effective_date", `${new Date(p.saleStartsAt ?? Date.now()).toISOString().slice(0, 16)}Z/${new Date(p.saleEndsAt).toISOString().slice(0, 16)}Z`) : "") : ""}`
      + `${g("condition", "used")}${p.maker ? g("brand", p.maker) : ""}${g("identifier_exists", "no")}${g("google_product_category", GOOGLE[p.category] ?? 1604)}${g("product_type", label)}${g("color", p.color.replace(/\s*,\s*/g, "/").slice(0, 100))}${g("size", p.size)}${g("material", p.fabric.split(/[,;]/)[0]?.trim().slice(0, 200))}${g("gender", "female")}${g("age_group", "adult")}`
      + `${(pln ? ["PL"] : lang === "it" ? ["IT"] : EU).map((c) => `<g:shipping><g:country>${c}</g:country><g:price>${money(ship)}</g:price></g:shipping>`).join("")}</item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>${esc(TITLE[lang])}</title><link>${SITE_URL}/${lang}/shop</link><description>${esc(TITLE[lang])}</description>\n${items.join("\n")}\n</channel></rss>`;
}
