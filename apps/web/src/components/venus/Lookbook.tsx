import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { getTranslations } from "next-intl/server";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { available } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { signNames } from "@/lib/i18n-helpers";
import { productImage } from "@/lib/media";
import { getSettings } from "@/lib/settings";
import { getSiteImages, lookPhoto } from "@/lib/site-media";
import { sheetData } from "@/lib/venus-sheet";
import { type Frame, LookbookRoom, type LookT } from "./LookbookRoom";

const url = (i: unknown) => (typeof i === "string" ? i : (i as { src: string } | null)?.src ?? "");
const TITLES = ["day", "work", "date"] as const;

/** The three looks of each Venus: an own upload (Admin › Images › Lookbook), otherwise the stock photos with their own words, or (switch «lookbookPhotos» off) the pictures of the sign and a piece of the shop. */
async function frames(locale: string, only?: Sign): Promise<Frame[]> {
  const [im, t, x, s, st, d] = await Promise.all([getSiteImages(), getTranslations("VenusLooks"), getTranslations("LooksOf"), getSettings(), getTranslations("Style"), sheetData(locale)]), shop = await available(locale), stock = s.features.lookbookPhotos, cap = (v: string) => `${v.charAt(0).toUpperCase()}${v.slice(1)}.`;
  return (only ? [only] : [...SIGNS]).flatMap((sign) => {
    const p = shop.filter((q) => q.venus.includes(sign) && productImage(q)).sort((a, b) => a.venus.indexOf(sign) - b.venus.indexOf(sign))[0], own = im.lookbook[sign]!, base = [url(im.looks[sign]), url(im.portraits[sign]), p ? url(productImage(p)) : url(im.drops[sign])];
    // The words of an occasion only under a picture made for it; under the house pictures, the character of the sign and the name of the piece.
    const else_: [string, string][] = [[st(`${sign}.archetype`), st(`${sign}.essence`)], [d.traits[sign].quote, ""], [p?.title ?? st(`${sign}.archetype`), ""]];
    return TITLES.map((k, i) => ({ sign, src: own[i] ?? (stock ? lookPhoto(sign, i + 1) : base[i]!), title: own[i] || stock ? t(`occ.${k}`) : else_[i]![0], text: own[i] ? cap(x(`${sign}.occ.${k}`)) : stock ? t(`bookPhotos.${sign}.${k}`) : else_[i]![1], ...(i === 2 && !own[2] && !stock && p && s.shopEnabled ? { piece: { href: `/shop/${p.slug}`, name: "" } } : {}) }));
  });
}
const words = async () => { const t = await getTranslations("VenusLooks"); return t.raw("book") as LookT & { title: string; lead: string; metaTitle: string }; };

/** /venus/lookbook: twelve Venuses, three looks each. */
export async function Lookbook({ locale, app }: { locale: string; app?: boolean }) {
  const [f, { signs }, t] = await Promise.all([frames(locale), signNames(), words()]);
  return (
    <div className="space-y-14 md:space-y-24">
      <header><h1 className="font-display text-[clamp(3.6rem,17vw,12rem)] leading-[0.82]">{t.title}</h1><p className="mt-6 max-w-xl text-[18px] leading-relaxed opacity-80">{t.lead}</p>
        <nav aria-label={t.title} className="mt-8 grid grid-cols-6 gap-2 md:grid-cols-12">{SIGNS.map((s) => <a key={s} href={`#${s}`} aria-label={signs[s]} title={signs[s]} className={cn("grid min-h-14 place-items-center rounded-2xl border transition-colors hover:border-gold", app ? "border-white/15" : "border-hairline")}><SignGlyph sign={s} variant="line" className="h-6 w-6 text-gold" /></a>)}</nav></header>
      <LookbookRoom frames={f} signs={signs} t={t} base={app ? "/hovapp/venus" : "/venus"} app={app} />
    </div>
  );
}
/** The three looks of one Venus, inside her page of looks: only when there are pictures made for them (the house pictures are already on that page). */
export async function LookbookOf({ sign, locale, app }: { sign: Sign; locale: string; app?: boolean }) {
  if (!(await getSettings()).features.lookbookPhotos && !(await getSiteImages()).lookbook[sign]!.some(Boolean)) return null;
  const [f, { signs }, t] = await Promise.all([frames(locale, sign), signNames(), words()]);
  return <LookbookRoom only frames={f} signs={signs} t={t} base={app ? "/hovapp/venus" : "/venus"} app={app} />;
}
