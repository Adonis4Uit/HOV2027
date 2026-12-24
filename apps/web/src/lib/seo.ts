import type { StaticImageData } from "next/image";
import { SITE_URL } from "./site-url";

export type L3 = { pl: string; en: string; it: string };
/** Search and sharing: what Google and social previews show. Settings key `seo`, edited in Admin › Settings. */
export type SeoSettings = {
  title: L3;
  description: L3;
  keywords: L3;
  /** Default picture for link previews (1200×630 looks best). */
  image: string;
  twitter: string;
  /** Profiles of the house elsewhere (Instagram, TikTok, Facebook…), for Google's knowledge panel. */
  sameAs: string[];
  /** Product and article structured data (prices, availability, author) for rich results. */
  structured: boolean;
  /** Hide the whole site from search engines (for a private preview). */
  noindex: boolean;
  /** Codes that prove the site is ours, for Google and for Pinterest (Admin › Site map and SEO). */
  verify: { google: string; pinterest: string };
};

export const SEO_DEFAULT: SeoSettings = {
  title: { pl: "House of Venus · moda vintage i astrologia", en: "House of Venus · vintage fashion and astrology", it: "House of Venus · moda vintage e astrologia" },
  description: {
    pl: "Butik vintage z jednym egzemplarzem każdej rzeczy, wybieranej według Wenus w twoim kosmogramie. Tarot, matryca przeznaczenia, numerologia i salon.",
    en: "A vintage boutique of one-of-a-kind pieces chosen by the Venus in your chart. Tarot, Destiny Matrix, numerology and a salon.",
    it: "Una boutique vintage di pezzi unici scelti secondo la Venere del tuo tema natale. Tarocchi, Matrice del destino, numerologia e un salotto.",
  },
  keywords: { pl: "vintage, moda, astrologia, Wenus, tarot, numerologia", en: "vintage, fashion, astrology, Venus, tarot, numerology", it: "vintage, moda, astrologia, Venere, tarocchi, numerologia" },
  image: "/media/hero/hero-trench-eclipse.jpg",
  twitter: "",
  sameAs: [],
  structured: true,
  noindex: false,
  verify: { google: "", pinterest: "" },
};

const str = (v: unknown, d: string) => (typeof v === "string" ? v : d);
const l3 = (v: unknown, d: L3): L3 => {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return { pl: str(o.pl, d.pl), en: str(o.en, d.en), it: str(o.it, d.it) };
};
/** The whole tag can be pasted: only the code inside `content` is kept. */
const code = (v: unknown) => { const s = str(v, "").trim(); return (s.match(/content\s*=\s*["']([^"']+)["']/i)?.[1] ?? s).replace(/[^\w.-]/g, "").slice(0, 120); };
export function normalizeSeo(v: unknown): SeoSettings {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return {
    title: l3(o.title, SEO_DEFAULT.title),
    description: l3(o.description, SEO_DEFAULT.description),
    keywords: l3(o.keywords, SEO_DEFAULT.keywords),
    image: str(o.image, SEO_DEFAULT.image),
    twitter: str(o.twitter, "").replace(/^@?/, "").slice(0, 40),
    sameAs: Array.isArray(o.sameAs) ? o.sameAs.filter((x): x is string => typeof x === "string" && /^https?:\/\//.test(x)).slice(0, 12) : [],
    structured: o.structured !== false,
    noindex: o.noindex === true,
    verify: { google: code((o.verify as { google?: string } | undefined)?.google), pinterest: code((o.verify as { pinterest?: string } | undefined)?.pinterest) },
  };
}
export const pick = (v: L3, locale: string) => v[locale as keyof L3] || v.en || v.pl;
/** Absolute address of a picture (static import, /media path or full URL). */
export function abs(img: StaticImageData | string | null | undefined): string | undefined {
  if (!img) return undefined;
  const src = typeof img === "string" ? img : img.src;
  return /^https?:/.test(src) ? src : `${SITE_URL}${src.startsWith("/") ? "" : "/"}${src}`;
}
