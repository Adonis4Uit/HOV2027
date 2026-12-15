import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { SIGNS } from "@hov/astro/zodiac";
import { listArticles, tr } from "@/lib/articles";
import { available } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";

export type SearchItem = { type: "piece" | "sign" | "article" | "page"; title: string; sub: string; href: string; image?: string; keys: string };

/** Everything the site search can find, in one small list the browser filters while you type (cached 5 minutes). */
export async function GET(req: Request) {
  const l = new URL(req.url).searchParams.get("locale");
  const locale = l === "en" || l === "it" ? l : "pl";
  const [s, ts, tn, tsi] = await Promise.all([getSettings(), getTranslations({ locale, namespace: "Search" }), getTranslations({ locale, namespace: "Nav" }), getTranslations({ locale, namespace: "SignsIn" })]);
  const tsign = await getTranslations({ locale, namespace: "Signs" });
  const items: SearchItem[] = [];
  if (s.shopEnabled) {
    for (const p of await available()) {
      const img = p.images?.[0];
      items.push({ type: "piece", title: p.title, sub: [p.maker, p.era, p.size].filter(Boolean).join(" · "), href: `/shop/${p.slug}`, image: typeof img === "string" ? img : undefined, keys: [p.title, p.maker, p.origin, p.era, p.category, p.fabric, p.color, p.size, ...p.venus].join(" ") });
    }
  }
  for (const sg of SIGNS) items.push({ type: "sign", title: `${ts("venusIn")} ${tsi(sg)}`, sub: tsign(sg), href: `/venus/${sg}`, keys: `${sg} ${tsign(sg)} ${tsi(sg)} venus wenus venere` });
  for (const a of await listArticles(80)) items.push({ type: "article", title: tr(a.title, locale), sub: tr(a.excerpt, locale).slice(0, 90), href: `/journal/${a.slug}`, image: a.cover?.startsWith("http") ? a.cover : undefined, keys: `${tr(a.title, locale)} ${tr(a.excerpt, locale)} ${a.category}` });
  const pages: [string, string, boolean][] = [
    ["/shop", tn("shop"), s.shopEnabled],
    ["/drops", tn("drops"), s.shopEnabled && s.sections.drops !== false],
    ["/venus", tn("venus"), s.sections.venus !== false],
    ["/astrology", tn("astrology"), s.sections.astrology !== false],
    ["/calculator", ts("passport"), s.sections.calculator !== false],
    ["/matrix", tn("matrix"), s.sections.matrix !== false],
    ["/numerology", ts("numerology"), s.sections.numerology !== false],
    ["/tarot", ts("tarot"), s.sections.tarot !== false],
    ["/readings", ts("readings"), s.sections.readings !== false],
    ["/gifts", ts("gifts"), s.sections.gifts !== false],
    ["/journal", tn("journal"), s.sections.journal !== false],
    ["/social", tn("social"), s.sections.social !== false],
    ["/salon", tn("salon"), s.sections.community !== false],
    ["/about", ts("about"), s.sections.about !== false],
    ["/account/profile", ts("profile"), true],
  ];
  for (const [href, title, on] of pages) if (on) items.push({ type: "page", title, sub: "houseofvenus.pl" + href, href, keys: title });
  return NextResponse.json({ items }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } });
}
