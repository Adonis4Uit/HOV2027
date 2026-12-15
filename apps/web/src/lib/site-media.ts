import type { StaticImageData } from "next/image";
import { ATELIER_IMAGES, GUIDE_LOOKS, GUIDE_STILLS, ORACLE_CARDS } from "./imagery";
import { EMBLEMS } from "./emblems";
import { MEDIA, VENUS_PORTRAITS } from "./media";
import { createPublicClient } from "./supabase/public";

export type Img = StaticImageData | string;
export const SIGN_KEYS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"] as const;

/** Every replaceable image of the site: its key, its group in the dashboard and the built-in original. */
export const MEDIA_SLOTS: { group: string; key: string; label: string; original: StaticImageData }[] = [
  { group: "home", key: "hero", label: "Hero", original: MEDIA.hero.src },
  ...(["repair", "fitting", "archive", "packaging"] as const).map((k) => ({ group: "atelier", key: `atelier.${k}`, label: k, original: ATELIER_IMAGES[k] })),
  ...SIGN_KEYS.map((s) => ({ group: "portraits", key: `portrait.${s}`, label: s, original: VENUS_PORTRAITS[s]! })),
  ...SIGN_KEYS.map((s) => ({ group: "looks", key: `look.${s}`, label: s, original: GUIDE_LOOKS[s]! })),
  ...SIGN_KEYS.map((s) => ({ group: "stills", key: `still.${s}`, label: s, original: GUIDE_STILLS[s]! })),
  ...SIGN_KEYS.map((s) => ({ group: "oracle", key: `oracle.${s}`, label: s, original: ORACLE_CARDS[s]! })),
  ...SIGN_KEYS.map((s) => ({ group: "emblems", key: `emblem.${s}`, label: s, original: EMBLEMS[s] })),
];

/** Replaced emblems only (sign → URL), for client components through SiteUi. */
export async function getEmblemOverrides(): Promise<Record<string, string>> {
  const o = await getMediaOverrides();
  return Object.fromEntries(SIGN_KEYS.filter((s) => o[`emblem.${s}`]).map((s) => [s, o[`emblem.${s}`]!]));
}

export async function getMediaOverrides(): Promise<Record<string, string>> {
  try {
    const { data } = await createPublicClient().from("site_media").select("key, url");
    return Object.fromEntries((data ?? []).map((r) => [r.key, r.url]));
  } catch {
    return {};
  }
}

/** The site's editorial images with the dashboard's replacements applied. */
export async function getSiteImages() {
  const o = await getMediaOverrides();
  const bySign = (prefix: string, base: Record<string, StaticImageData | undefined>) =>
    Object.fromEntries(SIGN_KEYS.map((s) => [s, (o[`${prefix}.${s}`] || base[s]) as Img])) as Record<string, Img>;
  return {
    hero: (o.hero || MEDIA.hero.src) as Img,
    heroAlt: MEDIA.hero.alt,
    portraits: bySign("portrait", VENUS_PORTRAITS),
    looks: bySign("look", GUIDE_LOOKS),
    stills: bySign("still", GUIDE_STILLS),
    oracle: bySign("oracle", ORACLE_CARDS),
    emblems: bySign("emblem", EMBLEMS),
    atelier: {
      repair: (o["atelier.repair"] || ATELIER_IMAGES.repair) as Img,
      fitting: (o["atelier.fitting"] || ATELIER_IMAGES.fitting) as Img,
      archive: (o["atelier.archive"] || ATELIER_IMAGES.archive) as Img,
      packaging: (o["atelier.packaging"] || ATELIER_IMAGES.packaging) as Img,
    },
  };
}

/** next/image can blur only bundled images. */
export const ph = (src: Img) => (typeof src === "string" ? "empty" : "blur");
