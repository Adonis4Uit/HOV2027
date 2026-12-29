import { normalizeMediaPicks } from "./media-picks";
import { readDrafts } from "@/lib/draft-keys";
import { cache } from "react";
import type { StaticImageData } from "next/image";
import { ATELIER_IMAGES, DROP_CAPSULES, GUIDE_LOOKS, GUIDE_STILLS, ORACLE_CARDS } from "./imagery";
import { EMBLEMS } from "./emblems";
import { ELEMENT_ART } from "./style";
import { MEDIA, VENUS_PORTRAITS } from "./media";
import { createPublicClient } from "./supabase/public";
import { SITE_URL } from "./site-url";
import { homeUrls } from "./home-url";
import { TILE_PIC_KEYS } from "./tile-pics";
import { ARC_PARTS, arcPic, arcSlot } from "./arc-cfg";
import { MODERN_PATHS, normalizeMediaDefaults, pathOf, SERVER_ONLY, setOf, SET_PATHS } from "./media-defaults";

export type Img = StaticImageData | string;
/** Generated editorial images kept in Storage (bucket media, folder gen/), imported with the hov-import function. */
/** The house pictures: /gen follows «Use the files from» (server or Supabase copy). */
const GEN = `${SITE_URL}/gen`;
export const PAGE_HERO_KEYS = ["astrology", "matrix", "numerology", "tarot", "readings", "gifts", "scanner", "drops", "shop", "journal", "auth", "mirror", "social", "calculator", "account", "checkout", "newsletter", "venus", "warsaw"] as const;
/** Pages that borrowed the cover of another page until 28/12/2026 (N98): now each has its own, /gen/hero/<key>.jpg. */
export const COVER_KEYS = ["calculators", "energies", "matrixcouture", "numberscouture", "chart", "chartcouture", "tarotcouture", "numbers", "reports", "help", "zine"] as const;
/** Where the subject of these covers stands (from the left): on a phone the picture is cut there. */
export const COVER_FOCUS: Record<(typeof COVER_KEYS)[number], number> = { calculators: 84, energies: 78, matrixcouture: 80, numberscouture: 84, chart: 80, chartcouture: 84, tarotcouture: 80, numbers: 84, reports: 58, help: 54, zine: 36 };
export const PLANET_KEYS = ["venus", "mars", "mercury", "sun", "moon", "jupiter", "saturn", "earth", "ascendant"] as const;
export const NUMBER_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "11", "22", "33"] as const;
export const MOON_KEYS = ["0", "1", "2", "3", "4", "5", "6", "7"] as const;
export const ELEMENT_KEYS = ["fire", "earth", "air", "water"] as const;
export const KIND_KEYS = ["complete", "matrix", "astral", "numerology"] as const;
export const EMPTY_KEYS = ["bag", "wishlist", "orders"] as const;
export const DECOR_KEYS = ["venus-pendant", "voucher", "moon-window", "orrery", "elements", "search", "sizes", "salon-room", "year", "pendulum", "trunk", "night-window", "coupes", "letters"] as const;
const decorSrc = (k: string) => (k === "voucher" ? gen("gifts", k) : k === "venus-pendant" ? gen("planets", k) : gen("decor", k));
/** Pictures of the HOV app (scanner choice, fitting room). */
export const APP_KEYS = ["self", "wardrobe", "fitting"] as const;
/** Pictures of the Venus Lab pages (astral wardrobe, scent, date night, certificate, club…). */
export const LAB_KEYS = ["wardrobe", "tension", "scent", "datenight", "today", "certificate", "club", "hunt", "tradein", "horoscope"] as const;
export const PURPOSE_KEYS = ["sky", "earth", "personal", "male", "female", "social", "spiritual"] as const;
/** Tiles of the Extra page (pictures for its «images» theme, Admin › Extra › Settings). */
export const EXTRA_KEYS = ["fitting", "wardrobe", "self", "app", "calculator", "numerology", "tarot", "salon", "zine", "help", "auctions", "looks", "care", "birthday"] as const;
export const GUIDE_KEYS = ["glossary", "sizes", "care"] as const;
/** Openings of pages without a cover: the dark boxes (N69) and, since 27/12/2026 (N93), the bands of the inner pages (InnerHead `pic`). See docs/media/generated.md. */
/** The covers of the panels of the team, of the administration and of the live table (N93, 27/12/2026). */
export const DESK_KEYS = ["reader", "moderator", "shop", "content", "admin", "table", "room", "door"] as const;
export const OPEN_KEYS = ["images", "buy", "season", "travel", "day", "year", "change", "family", "home", "two", "project", "past", "week", "five", "rising", "diary", "book", "gift", "glossary", "together", "calendar", "aspects", "icons", "library", "colours", "sold", "podcast", "famous", "news", "school", "looks", "mother", "care", "start", "extra", "portrait", "world", "moonreturn", "yearhouse", "homeaway", "generations", "agenda", "missing", "hour", "photos"] as const;
export type PageHeroKey = (typeof PAGE_HERO_KEYS)[number];
export type PlanetKey = (typeof PLANET_KEYS)[number];
const MOON_LABELS = ["new moon", "waxing crescent", "first quarter", "waxing gibbous", "full moon", "waning gibbous", "last quarter", "waning crescent"];
const gen = (folder: string, k: string) => `${GEN}/${folder}/${k}.png`;
/** The 36 stock photos of the lookbook (Pexels licence): n = 1 day, 2 work, 3 date. */
export const lookPhoto = (sign: string, n: number) => `${GEN}/lookbook/${sign}-${n}.jpg`;

export const SIGN_KEYS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"] as const;

/** Every replaceable image of the site: its key, its group in the dashboard and the built-in original. */
export const MEDIA_SLOTS: { group: string; key: string; label: string; original: Img; modern?: string; d3?: string }[] = ([
  { group: "home", key: "hero", label: "Hero", original: MEDIA.hero.src },
  { group: "pages", key: "page.legal", label: "legal", original: `${GEN}/hero/legal.jpg` as unknown as Img },
  // The banner on top of every report and its PDF (Higgsfield, 20/12/2026).
  { group: "pages", key: "report.banner", label: "report banner", original: `${GEN}/report/banner-v2.png` as unknown as Img },
  // The two bands of the tarot PDF (N91, 26/12/2026: made with our own cards).
  { group: "pages", key: "tarot.top", label: "tarot PDF, top", original: "/media/reports/band-top.jpg" as unknown as Img },
  { group: "pages", key: "tarot.bottom", label: "tarot PDF, bottom", original: "/media/reports/band-bottom.jpg" as unknown as Img },
  // Sign-up and password pages (until now they borrowed two Venus portraits).
  { group: "pages", key: "page.register", label: "register", original: VENUS_PORTRAITS.taurus! },
  { group: "pages", key: "page.password", label: "password", original: VENUS_PORTRAITS.pisces! },
  ...(["repair", "fitting", "archive", "packaging"] as const).map((k) => ({ group: "atelier", key: `atelier.${k}`, label: k, original: ATELIER_IMAGES[k] })),
  ...SIGN_KEYS.map((s) => ({ group: "portraits", key: `portrait.${s}`, label: s, original: VENUS_PORTRAITS[s]! })),
  ...SIGN_KEYS.map((s) => ({ group: "looks", key: `look.${s}`, label: s, original: GUIDE_LOOKS[s]! })),
  // The lookbook: three looks for each Venus (V22): an own upload, otherwise the stock photos chosen on 24/12/2026 (docs/media/lookbook-pexels.md), or, with the
  // switch «lookbookPhotos» off, the house pictures of the sign and a piece of the shop.
  ...SIGN_KEYS.flatMap((s) => [1, 2, 3].map((n) => ({ group: "lookbook", key: `lookbook.${s}.${n}`, label: `${s} ${n}`, original: lookPhoto(s, n) as Img }))),
  ...SIGN_KEYS.map((s) => ({ group: "stills", key: `still.${s}`, label: s, original: GUIDE_STILLS[s]! })),
  ...SIGN_KEYS.map((s) => ({ group: "oracle", key: `oracle.${s}`, label: s, original: ORACLE_CARDS[s]! })),
  ...SIGN_KEYS.map((s) => ({ group: "emblems", key: `emblem.${s}`, label: s, original: EMBLEMS[s] })),
  ...COVER_KEYS.map((k) => ({ group: "pages", key: `page.${k}`, label: k, original: `${GEN}/hero/${k}.jpg` as unknown as Img })),
  ...PAGE_HERO_KEYS.map((k) => ({ group: "pages", key: `page.${k}`, label: k, original: gen("hero", k) })),
  ...PLANET_KEYS.map((k) => ({ group: "planets", key: `planet.${k}`, label: k, original: gen("planets", k) })),
  ...PURPOSE_KEYS.map((k) => ({ group: "purposes", key: `purpose.${k}`, label: k, original: gen("readings", k) })),
  ...GUIDE_KEYS.map((k) => ({ group: "guides", key: `guide.${k}`, label: k, original: gen("journal", k) })),
  ...SIGN_KEYS.map((s) => ({ group: "drops", key: `drop.${s}`, label: s, original: (DROP_CAPSULES[s] ?? gen("drops", s)) as Img })),
  ...NUMBER_KEYS.map((k) => ({ group: "numbers", key: `number.${k}`, label: k, original: gen("numbers", k) })),
  ...MOON_KEYS.map((k) => ({ group: "moon", key: `moon.${k}`, label: MOON_LABELS[Number(k)]!, original: gen("moon", k) })),
  ...ELEMENT_KEYS.map((k) => ({ group: "elements", key: `element.${k}`, label: k, original: gen("elements", k) })),
  ...EXTRA_KEYS.map((k) => ({ group: "extra", key: `extra.${k}`, label: k, original: `${GEN}/extra/${k}.jpg` as unknown as Img })),
  // Background of the Venus passport card (calculator), one per dominant element.
  ...ELEMENT_KEYS.map((k) => ({ group: "passport", key: `passport.${k}`, label: k, original: ELEMENT_ART[k] })),
  ...KIND_KEYS.map((k) => ({ group: "kinds", key: `kind.${k}`, label: k, original: gen("readings", `kind-${k}`) })),
  ...EMPTY_KEYS.map((k) => ({ group: "empty", key: `empty.${k}`, label: k, original: gen("empty", k) })),
  ...DECOR_KEYS.map((k) => ({ group: "decor", key: `decor.${k}`, label: k, original: decorSrc(k) })),
  ...APP_KEYS.map((k) => ({ group: "app", key: `app.${k}`, label: k, original: gen("app", k) })),
  ...OPEN_KEYS.map((k) => ({ group: "openings", key: `open.${k}`, label: `open-${k}`, original: `${GEN}/openings/${k}.jpg` as unknown as Img })),
  ...Array.from({ length: 22 }, (_, i) => ARC_PARTS.map((x) => ({ group: "arcana", key: arcSlot(i + 1, x), label: `arc-${i + 1}-${x}`, original: arcPic(i + 1, x) as unknown as Img }))).flat(),
  ...TILE_PIC_KEYS.map((k) => ({ group: "tiles", key: `tile.${k}`, label: `tile-${k}`, original: `${GEN}/tiles/${k}.jpg` as unknown as Img })),
  ...DESK_KEYS.map((k) => ({ group: "desks", key: `desk.${k}`, label: `desk-${k}`, original: `${GEN}/desk/${k}.jpg` as unknown as Img })),
  ...LAB_KEYS.map((k) => ({ group: "lab", key: `lab.${k}`, label: k, original: gen("lab", k) })),
] as { group: string; key: string; label: string; original: Img; modern?: string; d3?: string }[]).map((s) => ({ ...s, ...(MODERN_PATHS[s.key] ? { modern: `${GEN}/${MODERN_PATHS[s.key]}` } : {}), ...(SET_PATHS.d3[s.key] ? { d3: `${GEN}/${SET_PATHS.d3[s.key]}` } : {}) }));

/** Small decorative pictures (medallions, moon phases, empty states…) for client components, keyed like "number.7". */
export async function getUiMedia(): Promise<Record<string, string>> {
  const o = await getMediaOverrides();
  const out: Record<string, string> = {};
  const put = (prefix: string, keys: readonly string[], folder: string, file = (k: string) => k) => keys.forEach((k) => (out[`${prefix}.${k}`] = o[`${prefix}.${k}`] || gen(folder, file(k))));
  put("planet", PLANET_KEYS, "planets");
  put("number", NUMBER_KEYS, "numbers");
  put("moon", MOON_KEYS, "moon");
  put("element", ELEMENT_KEYS, "elements");
  put("kind", KIND_KEYS, "readings", (k) => `kind-${k}`);
  put("empty", EMPTY_KEYS, "empty");
  put("app", APP_KEYS, "app");
  put("lab", LAB_KEYS, "lab");
  OPEN_KEYS.forEach((k) => (out[`open.${k}`] = o[`open.${k}`] || `${GEN}/openings/${k}.jpg`));
  // The tiles: only the own uploads (the ready file is known by its name, `mediaPic`), so the list sent to the browser stays short.
  TILE_PIC_KEYS.forEach((k) => { const own = o[`tile.${k}`]; if (own) out[`tile.${k}`] = own; });
  DESK_KEYS.forEach((k) => (out[`desk.${k}`] = o[`desk.${k}`] || `${GEN}/desk/${k}.jpg`));
  DECOR_KEYS.forEach((k) => (out[`decor.${k}`] = o[`decor.${k}`] || decorSrc(k)));
  EXTRA_KEYS.forEach((k) => (out[`extra.${k}`] = o[`extra.${k}`] || `${GEN}/extra/${k}.jpg`));
  ELEMENT_KEYS.forEach((k) => (out[`passport.${k}`] = o[`passport.${k}`] || ELEMENT_ART[k].src));
  out["report.banner"] = o["report.banner"] || `${GEN}/report/banner-v2.png`;
  out["tarot.top"] = o["tarot.top"] || "/media/reports/band-top.jpg";
  out["tarot.bottom"] = o["tarot.bottom"] || "/media/reports/band-bottom.jpg";
  return out;
}

/** Replaced emblems only (sign → URL), for client components through SiteUi. */
export async function getEmblemOverrides(): Promise<Record<string, string>> {
  const o = await getMediaOverrides();
  return Object.fromEntries(SIGN_KEYS.filter((s) => o[`emblem.${s}`]).map((s) => [s, o[`emblem.${s}`]!]));
}

/**
 * Which built-in set pictures are really in Storage (cached 5 min), so a picture not imported yet never shows broken.
 * Read through the RPC gen_set_files(): Storage gives visitors no right to list folders, so a plain list() came back
 * empty and every slot fell back to the classic picture (the site ignored the chosen set).
 */
let GENSEEN: { at: number; set: Set<string> } | null = null;
async function genExisting(sb: ReturnType<typeof createPublicClient>): Promise<Set<string> | null> {
  if (GENSEEN && Date.now() - GENSEEN.at < 300_000) return GENSEEN.set;
  try {
    const { data, error } = await sb.rpc("gen_set_files");
    if (error) throw error;
    const list = (data ?? []) as unknown[];
    const set = new Set(list.map((x) => (typeof x === "string" ? x : String((x as Record<string, unknown>)?.gen_set_files ?? ""))).filter(Boolean));
    // An empty answer is never right (hundreds of set pictures exist): don't let it hide every set picture.
    if (!set.size) return GENSEEN?.set ?? null;
    GENSEEN = { at: Date.now(), set };
    return set;
  } catch {
    return GENSEEN?.set ?? null;
  }
}

/** Own uploads (site_media) plus, where no upload exists, the modern «Default 1» picture of the slots that have one. */
export const getMediaOverrides = cache(async function getMediaOverrides(): Promise<Record<string, string>> {
  try {
    const sb = createPublicClient();
    const [{ data }, { data: sets }] = await Promise.all([sb.from("site_media").select("key, url"), sb.from("site_settings").select("key, value").in("key", ["media_defaults", "media_picks"])]), def = sets?.find((x) => x.key === "media_defaults"), picks = normalizeMediaPicks(sets?.find((x) => x.key === "media_picks")?.value).pick;
    const own = Object.fromEntries((data ?? []).map((r) => [r.key, r.url as string]));
    const dr = await readDrafts(), d = normalizeMediaDefaults(dr?.setting.media_defaults ?? def?.value);
    if (dr) for (const [k, u] of Object.entries(dr.media)) { if (u) { own[k] = u; d.custom = true; } else delete own[k]; }
    if (!d.custom) for (const k of Object.keys(own)) delete own[k];
    const keys = new Set([...Object.keys(SET_PATHS.d1), ...Object.keys(SET_PATHS.d3), ...Object.keys(SET_PATHS.d2)]);
    const have = await genExisting(sb);
    // A set picture that is not in Storage yet falls back to the classic one (or the slot's original).
    const ok = (p: string | null | undefined) => !!p && (!have || have.has(p) || SERVER_ONLY.test(p));
    const pick = (k: string) => { const p = pathOf(setOf(d, k), k); if (ok(p)) return p; const c = pathOf("d2", k); return ok(c) ? c : undefined; };
    const modern = Object.fromEntries([...keys].filter((k) => !own[k]).map((k) => [k, pick(k)]).filter(([, p]) => !!p).map(([k, p]) => [k, `${GEN}/${p}`]));
    // «Default 4»: the owner's saved set wins over the built-in sets (slots it doesn't have fall back to «1»).
    const d4 = d.pick === "d4" ? Object.fromEntries(Object.entries(d.d4 ?? {}).filter(([k]) => !own[k] && !d.slots[k])) : {};
    return homeUrls({ ...modern, ...d4, ...own, ...picks });
  } catch {
    return {};
  }
});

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
    lookbook: Object.fromEntries(SIGN_KEYS.map((s) => [s, [1, 2, 3].map((n) => o[`lookbook.${s}.${n}`] ?? null)])) as Record<string, (string | null)[]>,
    oracle: bySign("oracle", ORACLE_CARDS),
    emblems: bySign("emblem", EMBLEMS),
    register: (o["page.register"] || o["portrait.taurus"] || VENUS_PORTRAITS.taurus) as Img,
    password: (o["page.password"] || o["portrait.pisces"] || VENUS_PORTRAITS.pisces) as Img,
    pages: Object.fromEntries(PAGE_HERO_KEYS.map((k) => [k, o[`page.${k}`] || gen("hero", k)])) as Record<PageHeroKey, string>,
    covers: Object.fromEntries(COVER_KEYS.map((k) => [k, o[`page.${k}`] || `${GEN}/hero/${k}.jpg`])) as Record<(typeof COVER_KEYS)[number], string>,
    planets: Object.fromEntries(PLANET_KEYS.map((k) => [k, o[`planet.${k}`] || gen("planets", k)])) as Record<PlanetKey, string>,
    purposes: Object.fromEntries(PURPOSE_KEYS.map((k) => [k, o[`purpose.${k}`] || gen("readings", k)])) as Record<(typeof PURPOSE_KEYS)[number], string>,
    drops: Object.fromEntries(SIGN_KEYS.map((k) => [k, (o[`drop.${k}`] || DROP_CAPSULES[k] || gen("drops", k)) as Img])) as Record<(typeof SIGN_KEYS)[number], Img>,
    guides: Object.fromEntries(GUIDE_KEYS.map((k) => [k, o[`guide.${k}`] || gen("journal", k)])) as Record<(typeof GUIDE_KEYS)[number], string>,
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
