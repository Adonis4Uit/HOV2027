/**
 * Video loops behind the headers of the inner pages (Admin › Site editor › Hero video › Page headers).
 * Every page starts as it is today ("default": photo only); a video can be chosen per page and reset
 * with one tap. Client-safe: no server imports.
 */
import { HERO_VIDEOS, pickHeroVideo, VIDEO_PICKS, videoForPlace, type HeroVideoKey, type VideoPick } from "./hero-videos";

export type PageVideoPage =
  | "venus" | "astrology" | "calculator" | "shop" | "matrix" | "numerology" | "tarot" | "tarotCouture" | "numbersCouture" | "matrixCouture" | "birthChart" | "chartCouture" | "readings" | "journal" | "drops"
  | "social" | "salon" | "today" | "gifts" | "zine" | "wardrobe" | "scanner" | "hunt" | "date-night" | "trade-in" | "help" | "extra";

type L3 = { pl: string; en: string; it: string };
export const PAGE_VIDEO_PAGES: { key: PageVideoPage; path: string; label: L3 }[] = [
  { key: "venus", path: "/venus", label: { pl: "Przewodnik Wenus", en: "Venus guide", it: "Guida di Venere" } },
  { key: "astrology", path: "/astrology", label: { pl: "Astrologia", en: "Astrology", it: "Astrologia" } },
  { key: "calculator", path: "/calculator", label: { pl: "Paszport Wenus (kalkulator)", en: "Venus Passport (calculator)", it: "Passaporto di Venere (calcolatore)" } },
  { key: "shop", path: "/shop", label: { pl: "Sklep", en: "Shop", it: "Negozio" } },
  { key: "matrix", path: "/matrix", label: { pl: "Matryca Przeznaczenia", en: "Destiny Matrix", it: "Matrice del Destino" } },
  { key: "numerology", path: "/numerology", label: { pl: "Numerologia", en: "Numerology", it: "Numerologia" } },
  { key: "birthChart", path: "/astrology/chart", label: { pl: "Karta urodzenia", en: "Birth chart", it: "Carta natale" } },
  { key: "chartCouture", path: "/astrology/chart/couture", label: { pl: "Karta Couture", en: "Chart Couture", it: "Carta Couture" } },
  { key: "matrixCouture", path: "/matrix/couture", label: { pl: "Matryca Couture", en: "Matrix Couture", it: "Matrice Couture" } },
  { key: "numbersCouture", path: "/numerology/couture", label: { pl: "Numerologia Couture", en: "Numerology Couture", it: "Numerologia Couture" } },
  { key: "tarot", path: "/tarot", label: { pl: "Tarot", en: "Tarot", it: "Tarocchi" } },
  { key: "tarotCouture", path: "/tarot/couture", label: { pl: "Tarot Couture", en: "Tarot Couture", it: "Tarot Couture" } },
  { key: "readings", path: "/readings", label: { pl: "Czytania", en: "Readings", it: "Letture" } },
  { key: "journal", path: "/journal", label: { pl: "Dziennik", en: "Journal", it: "Journal" } },
  { key: "drops", path: "/drops", label: { pl: "Dropy", en: "Drops", it: "Drop" } },
  { key: "social", path: "/social", label: { pl: "Social", en: "Social", it: "Social" } },
  { key: "salon", path: "/salon", label: { pl: "Salon", en: "Salon", it: "Salon" } },
  { key: "today", path: "/today", label: { pl: "Dziś na niebie", en: "Today's sky", it: "Il cielo di oggi" } },
  { key: "gifts", path: "/gifts", label: { pl: "Prezenty", en: "Gifts", it: "Regali" } },
  { key: "zine", path: "/zine", label: { pl: "Zin", en: "Zine", it: "Zine" } },
  { key: "wardrobe", path: "/wardrobe", label: { pl: "Garderoba", en: "Wardrobe", it: "Guardaroba" } },
  { key: "scanner", path: "/scanner", label: { pl: "Skaner", en: "Scanner", it: "Scanner" } },
  { key: "hunt", path: "/hunt", label: { pl: "Polowanie", en: "The hunt", it: "La caccia" } },
  { key: "date-night", path: "/date-night", label: { pl: "Wieczór we dwoje", en: "Date night", it: "Serata a due" } },
  { key: "trade-in", path: "/trade-in", label: { pl: "Wymiana", en: "Trade-in", it: "Permuta" } },
  { key: "help", path: "/help", label: { pl: "Pomoc", en: "Help", it: "Aiuto" } },
  { key: "extra", path: "/extra", label: { pl: "Extra", en: "Extra", it: "Extra" } },
];

export type PageVideoChoice = HeroVideoKey | "default";
/** v = loop chosen by hand ("default" = photo only), o = strength %, s = this page's own video set (absent = the site's set). */
export type PageVideoSetting = { v: PageVideoChoice; o: number; s?: VideoPick };
export type PageVideos = Partial<Record<PageVideoPage, PageVideoSetting>>;

/** Choices offered for a page: "as today" first, then every loop (the photo-only choice is "as today"). */
export const PAGE_VIDEO_CHOICES: PageVideoChoice[] = ["default", ...HERO_VIDEOS.filter((v) => v.key !== "none").map((v) => v.key)];
export const PAGE_VIDEO_OPACITY = 60;

export function normalizePageVideos(v: unknown): PageVideos {
  const out: PageVideos = {};
  if (!v || typeof v !== "object") return out;
  for (const p of PAGE_VIDEO_PAGES) {
    const x = (v as Record<string, unknown>)[p.key] as Record<string, unknown> | undefined;
    if (!x || typeof x !== "object") continue;
    const choice = PAGE_VIDEO_CHOICES.find((c) => c === x.v) ?? "default";
    const set = VIDEO_PICKS.find((k) => k === x.s);
    // A page with its own set (1 · 2 · 3 · Mix) plays a loop of that set even without a loop chosen by hand.
    if (choice === "default" && (!set || set === "custom")) continue;
    const o = Number(x.o);
    out[p.key] = { v: choice, o: Number.isFinite(o) ? Math.max(15, Math.min(100, Math.round(o))) : PAGE_VIDEO_OPACITY, ...(set ? { s: set } : {}) };
  }
  return out;
}

/** The loop to play behind a page header, or null when the page keeps its photo (the default). */
export function pageVideoOf(all: PageVideos | undefined, page: PageVideoPage, pick?: VideoPick): { src: string; poster: string | null; focus: string; opacity: number } | null {
  const s = all?.[page];
  if (!s) return null;
  // The page's own set wins over the site's set (Admin › Images and video › Video › Pages).
  const set = s.s ?? pick;
  if (s.v === "default" && (!set || set === "custom")) return null;
  // The video set swaps the loop for one of the same style; pages without a video and without their own set stay photo-only.
  const chosen: HeroVideoKey = s.v === "default" ? (HERO_VIDEOS.find((v) => v.src)?.key ?? "none") : s.v;
  const hv = pickHeroVideo(chosen === "random" ? chosen : videoForPlace(set, chosen, page));
  if (!hv.src) return null;
  return { src: hv.src, poster: hv.poster, focus: hv.focus, opacity: s.o / 100 };
}
