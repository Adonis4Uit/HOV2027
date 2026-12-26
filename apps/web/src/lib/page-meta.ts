import type { Metadata } from "next";
import { abs, pick } from "./seo";
import { getSeo } from "./seo-server";

const HOUSE = " · House of Venus";
/** Said after a very short description, so that Google does not fill the space with menu words. */
const TAIL = {
  pl: "House of Venus: pojedyncze ubrania vintage, astrologia, tarot i liczby w jednym miejscu.",
  en: "House of Venus: one-of-a-kind vintage clothes, astrology, tarot and numbers in one place.",
  it: "House of Venus: capi vintage unici, astrologia, tarocchi e numeri in un solo posto.",
} as const;
const end = (x: string) => (/[.!?…]$/.test(x) ? x : `${x}.`);

/** Google shows about 60 signs of a title: the name of the house goes only where it fits. */
export const seoTitle = (title: string) => { const own = title.endsWith(HOUSE) ? title.slice(0, -HOUSE.length) : title; return own.length + HOUSE.length <= 62 || own === "House of Venus" ? title : own; };

/** A description between 90 and 160 signs. `own` puts the title in front, for pages which share the same sentence. */
export function seoText(text: string, title: string, locale: string, own = false): string {
  const name = title.replace(HOUSE, "").trim();
  let x = text.replace(/\s+/g, " ").trim();
  if (own || (x.length < 90 && !x.toLowerCase().includes(name.toLowerCase()))) x = x ? `${end(name)} ${x}` : end(name);
  if (x.length < 90) x = `${end(x)} ${TAIL[locale as keyof typeof TAIL] ?? TAIL.en}`;
  if (x.length <= 160) return x;
  const cut = x.slice(0, 158), stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return stop > 90 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:·\s]+$/, "")}…`;
}

/** Title, description and link preview of one page. Without this a shared link carried the title of the home page. */
export async function pageMeta(title: string, text: string | null | undefined, locale: string, o: { own?: boolean; image?: string | null; type?: "website" | "article"; more?: Metadata } = {}): Promise<Metadata> {
  const seo = await getSeo(), image = o.image ? abs(o.image) : abs(seo.image), t = seoTitle(title), short = title.replace(HOUSE, "");
  const description = text || o.own ? seoText(text ?? "", title, locale, o.own) : `${end(short)} ${pick(seo.description, locale)}`.slice(0, 200);
  return {
    title: t,
    description,
    openGraph: { siteName: "House of Venus", type: o.type ?? "website", locale: { pl: "pl_PL", en: "en_GB", it: "it_IT" }[locale] ?? "pl_PL", title: short, description, images: image ? [{ url: image }] : undefined },
    twitter: { card: "summary_large_image", site: seo.twitter ? `@${seo.twitter}` : undefined, title: short, description, images: image ? [image] : undefined },
    ...o.more,
  };
}
