/**
 * The HOV APP design and brand (settings key "app_brand"), changed only by admins in Admin › HOV APP › Design
 * (on the site) or in the app (/hovapp/admin). A "design" is a full skin of the app: fonts, menu, icons, header,
 * background and shapes. Members only choose the colours ("Dress the app", app-skins.ts) on top of it.
 * Every field can go back to the design's own value ("" or null) and the whole thing back to the default.
 * Client-safe: no server imports.
 */
import { APP_FX_DEFAULT, normalizeAppFx, type AppFx } from "./page-fx";
import { APP_OPENING_DEFAULT, normalizeOpening, type Opening } from "./opening";
import { FULL_SETS, TAB_SETS, type TabSet } from "@/components/icons/TabIcons";
import { TEXTURES } from "./textures";
import { APP_MATS, isSkin, type AppMat, type AppSkin } from "./app-skins";

export type L3 = { pl: string; en: string; it: string };
const L = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
const EMPTY: L3 = { pl: "", en: "", it: "" };

export const APP_DESIGNS = ["venere", "maison", "atelier", "neon", "celeste", "boudoir", "minimal", "studio", "executive", "gallery", "frost", "quartz", "smoke", "marble", "nacre", "champagne", "damask", "linen"] as const;
export type AppDesign = (typeof APP_DESIGNS)[number];
export const APP_FONTS_DISPLAY = ["bodoni", "cormorant", "playfair", "cinzel", "italiana", "unbounded", "inter"] as const;
export const APP_FONTS_BODY = ["inter", "jost", "manrope", "cormorant"] as const;
export const APP_DOCKS = ["pill", "bar", "float", "orbit", "glass"] as const;
export const APP_BGS = ["stars", "aurora", "grain", "velvet", "plain", "mesh", ...TEXTURES, "none"] as const;
export const APP_HEADERS = ["glass", "solid", "center"] as const;
export const APP_ICON_SETS = ["house", ...TAB_SETS] as const;
export type FontDisplay = (typeof APP_FONTS_DISPLAY)[number];
export type FontBody = (typeof APP_FONTS_BODY)[number];
export type AppDock = (typeof APP_DOCKS)[number];
export type AppBg = (typeof APP_BGS)[number];
export type AppHeader = (typeof APP_HEADERS)[number];
export type AppIconSet = (typeof APP_ICON_SETS)[number];

export const FONT_LABEL: Record<FontDisplay | FontBody, string> = { bodoni: "Bodoni Moda", cormorant: "Cormorant Garamond", playfair: "Playfair Display", cinzel: "Cinzel", italiana: "Italiana", unbounded: "Unbounded", inter: "Inter Tight", jost: "Jost", manrope: "Manrope" };
/** Families of the fonts the app layout loads (next/font). Bodoni and Inter Tight are the site's own. */
export const FONT_CSS: Record<FontDisplay | FontBody, string> = {
  bodoni: "var(--font-bodoni)",
  cormorant: "var(--font-app-cormorant)",
  playfair: "var(--font-app-playfair)",
  cinzel: "var(--font-app-cinzel)",
  italiana: "var(--font-app-italiana)",
  unbounded: "var(--font-app-unbounded)",
  inter: "var(--font-inter-tight)",
  jost: "var(--font-app-jost)",
  manrope: "var(--font-app-manrope)",
};
/**
 * Inline style that swaps the fonts inside the app: the display utility reads --font-bodoni and the body
 * --font-inter-tight, so the shell points those at the chosen families.
 */
export function fontVars(display: FontDisplay, body: FontBody): Record<string, string> {
  const v: Record<string, string> = {};
  if (display !== "bodoni") v["--font-bodoni"] = display === "inter" ? "var(--font-app-inter)" : FONT_CSS[display];
  if (body !== "inter") v["--font-inter-tight"] = body === "cormorant" ? "var(--font-app-cormorant)" : FONT_CSS[body];
  return v;
}

export type DesignPreset = { name: L3; desc: L3; display: FontDisplay; body: FontBody; dock: AppDock; bg: AppBg; header: AppHeader; icons: AppIconSet; radius: number; labels: boolean; skin: AppSkin; mat: AppMat };
export const DESIGNS: Record<AppDesign, DesignPreset> = {
  venere: { name: L("Wenus 2026 (nowy)", "Venus 2026 (new)", "Venere 2026 (nuovo)"), desc: L("Nowoczesny dom mody: jedwab w kolorze śliwki i różu, karty couture ze świetlistą krawędzią, szklane menu.", "A modern fashion house: plum and rose silk, couture cards with a glowing edge, a glass menu.", "Una maison moderna: seta prugna e rosa, schede couture con bordo luminoso, menu di vetro."), display: "bodoni", body: "jost", dock: "glass", bg: "velvet", header: "glass", icons: "house", radius: 1.15, labels: true, skin: "silk", mat: "couture" },
  maison: { name: L("Maison (oryginał)", "Maison (original)", "Maison (originale)"), desc: L("Bodoni, gwiazdy, kapsuła na dole: wygląd od początku.", "Bodoni, stars, the capsule at the bottom: the look from the start.", "Bodoni, stelle, capsula in basso: l'aspetto di partenza."), display: "bodoni", body: "inter", dock: "pill", bg: "stars", header: "glass", icons: "house", radius: 1, labels: true, skin: "cobalt", mat: "std" },
  atelier: { name: L("Atelier", "Atelier", "Atelier"), desc: L("Redakcyjny: Cormorant, płaski pasek, ostre rogi, ziarno papieru.", "Editorial: Cormorant, flat bar, sharp corners, paper grain.", "Editoriale: Cormorant, barra piatta, angoli netti, grana della carta."), display: "cormorant", body: "jost", dock: "bar", bg: "grain", header: "center", icons: "deco", radius: 0.35, labels: true, skin: "obsidian", mat: "std" },
  neon: { name: L("Neon noir", "Neon noir", "Neon noir"), desc: L("Nocny klub: Unbounded, pływające menu z samymi ikonami, zorza.", "Night club: Unbounded, floating icon-only menu, aurora.", "Night club: Unbounded, menu fluttuante con sole icone, aurora."), display: "unbounded", body: "manrope", dock: "float", bg: "aurora", header: "glass", icons: "solid", radius: 1.4, labels: false, skin: "aurora", mat: "std" },
  celeste: { name: L("Niebiańska", "Celestial", "Celeste"), desc: L("Klasyczny Cinzel, orbita w menu, ikony w kręgach, gwiazdy.", "Classic Cinzel, orbit menu, icons in rings, stars.", "Cinzel classico, menu a orbita, icone negli anelli, stelle."), display: "cinzel", body: "manrope", dock: "orbit", bg: "stars", header: "center", icons: "orbit", radius: 1.6, labels: true, skin: "midnight", mat: "std" },
  boudoir: { name: L("Buduar", "Boudoir", "Boudoir"), desc: L("Aksamit: Playfair, złota kapsuła, aksamitne tło.", "Velvet: Playfair, golden capsule, velvet backdrop.", "Velluto: Playfair, capsula dorata, sfondo di velluto."), display: "playfair", body: "jost", dock: "glass", bg: "velvet", header: "glass", icons: "duo", radius: 1.1, labels: true, skin: "garnet", mat: "std" },
  minimal: { name: L("Minimal", "Minimal", "Minimal"), desc: L("Czysty: jeden krój, pełny pasek, bez tła, bez ozdób.", "Clean: one typeface, solid bar, no backdrop, no ornaments.", "Pulito: un solo carattere, barra piena, nessuno sfondo, niente ornamenti."), display: "inter", body: "inter", dock: "bar", bg: "none", header: "solid", icons: "classic", radius: 0.7, labels: true, skin: "pearl", mat: "std" },
  studio: { name: L("Studio", "Studio", "Studio"), desc: L("Profesjonalna: Inter, pełny pasek, płaskie karty, bez blasku.", "Professional: Inter, solid bar, flat cards, no glow.", "Professionale: Inter, barra piena, schede piatte, senza bagliori."), display: "inter", body: "inter", dock: "bar", bg: "plain", header: "solid", icons: "classic", radius: 0.75, labels: true, skin: "graphite", mat: "pro" },
  executive: { name: L("Biznes", "Business", "Business"), desc: L("Granat i stal: tytuły Playfair, tekst Manrope, spokojne tło.", "Navy and steel: Playfair titles, Manrope text, a calm backdrop.", "Blu e acciaio: titoli Playfair, testi Manrope, sfondo calmo."), display: "playfair", body: "manrope", dock: "pill", bg: "plain", header: "glass", icons: "classic", radius: 0.9, labels: true, skin: "navy", mat: "pro" },
  gallery: { name: L("Galeria", "Gallery", "Galleria"), desc: L("Ciepła szarość i szampan: Bodoni, nagłówek na środku, czyste karty.", "Warm grey and champagne: Bodoni, centred header, clean cards.", "Grigio caldo e champagne: Bodoni, testata centrata, schede pulite."), display: "bodoni", body: "jost", dock: "bar", bg: "plain", header: "center", icons: "deco", radius: 0.55, labels: true, skin: "stone", mat: "pro" },
  frost: { name: L("Szkło arktyczne", "Arctic glass", "Vetro artico"), desc: L("Matowe szkło na chłodnym gradiencie: lekkie, przejrzyste karty.", "Frosted glass on a cool gradient: light, see-through cards.", "Vetro satinato su una sfumatura fredda: schede leggere e trasparenti."), display: "inter", body: "manrope", dock: "glass", bg: "mesh", header: "glass", icons: "solid", radius: 1.5, labels: true, skin: "glassice", mat: "glass" },
  quartz: { name: L("Różowy kwarc", "Rose quartz", "Quarzo rosa"), desc: L("Szkło na różu i brzoskwini: miękkie i eleganckie, Playfair i Jost.", "Glass on rose and peach: soft and elegant, Playfair and Jost.", "Vetro su rosa e pesca: morbido ed elegante, Playfair e Jost."), display: "playfair", body: "jost", dock: "glass", bg: "mesh", header: "glass", icons: "duo", radius: 1.3, labels: true, skin: "glassrose", mat: "glass" },
  smoke: { name: L("Przydymione szkło", "Smoked glass", "Vetro fumé"), desc: L("Szkło w odcieniach grafitu: nowoczesne, spokojne, menu pływające.", "Glass in shades of graphite: modern and calm, floating menu.", "Vetro nei toni della grafite: moderno e calmo, menu fluttuante."), display: "unbounded", body: "manrope", dock: "float", bg: "mesh", header: "glass", icons: "orbit", radius: 1.2, labels: false, skin: "glasssmoke", mat: "glass" },
  marble: { name: L("Czarny marmur", "Black marble", "Marmo nero"), desc: L("Marmur ze złotymi żyłkami, tytuły Bodoni, ikony z onyksu.", "Marble with gold veins, Bodoni titles, onyx icons.", "Marmo con venature d'oro, titoli Bodoni, icone di onice."), display: "bodoni", body: "jost", dock: "glass", bg: "marble", header: "glass", icons: "onyx", radius: 0.8, labels: true, skin: "marble", mat: "couture" },
  nacre: { name: L("Masa perłowa", "Mother-of-pearl", "Madreperla"), desc: L("Wnętrze muszli, matowe szkło, tytuły Cormorant, perłowe ikony.", "The inside of a shell, frosted glass, Cormorant titles, pearl icons.", "L'interno di una conchiglia, vetro satinato, titoli Cormorant, icone di perla."), display: "cormorant", body: "jost", dock: "pill", bg: "nacre", header: "glass", icons: "pearl", radius: 1.35, labels: true, skin: "nacre", mat: "glass" },
  champagne: { name: L("Jedwab szampański", "Champagne silk", "Seta champagne"), desc: L("Fałdy jedwabiu, tytuły Playfair, miękkie pudrowe ikony 3D.", "Folds of silk, Playfair titles, soft powder 3D icons.", "Pieghe di seta, titoli Playfair, icone 3D morbide color cipria."), display: "playfair", body: "jost", dock: "pill", bg: "silk", header: "center", icons: "powder", radius: 1.25, labels: true, skin: "champagne", mat: "couture" },
  damask: { name: L("Rubinowy adamaszek", "Ruby damask", "Damasco rubino"), desc: L("Aksamitna tapeta teatru, tytuły Bodoni, ikony haftowane złotem.", "The velvet wallpaper of a theatre, Bodoni titles, icons embroidered in gold.", "La tappezzeria di velluto di un teatro, titoli Bodoni, icone ricamate in oro."), display: "bodoni", body: "inter", dock: "glass", bg: "damask", header: "glass", icons: "thread", radius: 0.6, labels: true, skin: "damask", mat: "couture" },
  linen: { name: L("Len i szałwia", "Linen & sage", "Lino e salvia"), desc: L("Naturalny len, spokojne karty, tytuły Cormorant, kamee.", "Natural linen, calm cards, Cormorant titles, cameos.", "Lino naturale, schede calme, titoli Cormorant, cammei."), display: "cormorant", body: "manrope", dock: "bar", bg: "linen", header: "center", icons: "cameo", radius: 0.7, labels: true, skin: "linen", mat: "pro" },
};

export const APP_TAB_KEYS = ["today", "venus", "oracle", "fitting", "scanner", "me"] as const;
export type AppTabKey = (typeof APP_TAB_KEYS)[number];
export const APP_TAB_HREF: Record<AppTabKey, string> = { today: "/hovapp", venus: "/hovapp/venus", oracle: "/hovapp/oracle", fitting: "/hovapp/fitting", scanner: "/hovapp/scanner", me: "/hovapp/me" };
/** House icon of each tab (Icon.tsx) and its name in the tab-bar sets (TabIcons.tsx). */
export const APP_TAB_ICON: Record<AppTabKey, string> = { today: "sun", venus: "venus", oracle: "tarot", fitting: "atelier", scanner: "eye", me: "account" };
export const APP_TAB_SETKEY: Record<AppTabKey, string> = { today: "today", venus: "venus", oracle: "oracle", fitting: "shop", scanner: "extra", me: "profile" };
/** The name a tab has in an icon set: the newer picture sets have their own mannequin and eye. */
export const appTabName = (set: string, key: AppTabKey) => (FULL_SETS.includes(set) && (key === "fitting" || key === "scanner") ? key : APP_TAB_SETKEY[key]);
export type AppTab = { key: AppTabKey; on: boolean; label: L3; icon: string; img: string };

/** Blocks of the app's first screen (Today), in order. */
export const APP_HOME_KEYS = ["venusNow", "myVenus", "banner", "explore", "yourSky", "week", "card", "wear", "passports", "next", "tools"] as const;
export type AppHomeKey = (typeof APP_HOME_KEYS)[number];
export type AppHomeBlock = { key: AppHomeKey; on: boolean };
export const APP_HOME_LABEL: Record<AppHomeKey, L3> = {
  venusNow: L("Wenus na niebie teraz", "Venus in the sky now", "Venere nel cielo ora"),
  myVenus: L("Widżet „Twoja Wenus dziś”", "Widget “Your Venus today”", "Widget «La tua Venere oggi»"),
  banner: L("Baner skanerów i przymierzalni", "Scanners and fitting room band", "Banda scanner e camerino"),
  explore: L("Odkrywaj: pokoje aplikacji i wyróżnione funkcje", "Explore: the app's rooms and highlighted features", "Esplora: le stanze dell'app e le funzioni in evidenza"),
  yourSky: L("Twoje niebo dziś", "Your sky today", "Il tuo cielo oggi"),
  week: L("Tydzień na pasku", "The week in a strip", "La settimana in una striscia"),
  card: L("Karta dnia", "Card of the day", "Carta del giorno"),
  wear: L("Co założyć", "What to wear", "Cosa indossare"),
  passports: L("Zapisane paszporty i urodziny", "Saved passports and birthdays", "Passaporti salvati e compleanni"),
  next: L("Następne na niebie", "Next in the sky", "Prossimo nel cielo"),
  tools: L("Narzędzia", "Tools", "Strumenti"),
};

export type AppColors = { accent: string; glow: string; ink: string; bg: string; panel: string };
export type AppBrand = {
  design: AppDesign;
  /** "" = take the design's value. */
  display: FontDisplay | ""; body: FontBody | ""; dock: AppDock | ""; bg: AppBg | ""; header: AppHeader | ""; icons: AppIconSet | "";
  /** Corner scale (0.2–2); null = the design's. */
  radius: number | null;
  /** null = the design's choice. */
  labels: boolean | null;
  /** Cards: "" = the palette's or the design's; "std" glowing, "pro" flat and calm, "glass" frosted. */
  mat: AppMat | "";
  /** Shown in the logo, the browser tab and the installed app (empty = the default words). */
  name: L3; sub: L3; title: L3;
  /** Home-screen icon of the installed app (square PNG/WebP; empty = the house icon). */
  icon: string;
  /** Colours laid over whatever palette the member picked (empty = the palette's own). */
  colors: AppColors;
  tabs: AppTab[];
  home: AppHomeBlock[];
  premium: boolean;
  stars: number;
  /** Opening screen of the app and name/icon of the installed web app (lib/opening.ts). */
  opening: Opening;
  /** Page change, page opening, scrolling and touch in the app (lib/page-fx.ts). */
  fx: AppFx;
  /** The call to the site inside the app: a small banner in Me, a band at the end of Today, the link in Me. */
  site: AppSiteLink;
};
/** Empty texts = the default words (SiteBanner.tsx). `url` empty = the home page of the site. */
export type AppSiteLink = { profile: boolean; home: boolean; link: boolean; label: L3; title: L3; text: L3; url: string; img: string };
export const APP_SITE_DEFAULT: AppSiteLink = { profile: true, home: true, link: true, label: { ...EMPTY }, title: { ...EMPTY }, text: { ...EMPTY }, url: "", img: "" };

export const APP_TABS_DEFAULT: AppTab[] = APP_TAB_KEYS.map((key) => ({ key, on: true, label: { ...EMPTY }, icon: "", img: "" }));
export const APP_HOME_DEFAULT: AppHomeBlock[] = APP_HOME_KEYS.map((key) => ({ key, on: true }));
export const APP_BRAND_DEFAULT: AppBrand = {
  design: "venere", display: "", body: "", dock: "", bg: "", header: "", icons: "", radius: null, labels: null, mat: "",
  name: { ...EMPTY }, sub: { ...EMPTY }, title: { ...EMPTY }, icon: "",
  colors: { accent: "", glow: "", ink: "", bg: "", panel: "" },
  tabs: APP_TABS_DEFAULT, home: APP_HOME_DEFAULT, premium: true, stars: 1, opening: APP_OPENING_DEFAULT, fx: APP_FX_DEFAULT, site: APP_SITE_DEFAULT,
};

const HEX = /^#[0-9a-fA-F]{6}$/;
const pick = <T extends string>(list: readonly T[], v: unknown): T | "" => ((list as readonly string[]).includes(String(v)) ? (v as T) : "");
const l3 = (v: unknown): L3 => {
  const o = (v ?? {}) as Record<string, unknown>;
  const s = (x: unknown) => (typeof x === "string" ? x.slice(0, 80) : "");
  return { pl: s(o.pl), en: s(o.en), it: s(o.it) };
};
const url = (v: unknown) => (typeof v === "string" && /^(https:\/\/|\/)[^\s"'<>]+$/.test(v) ? v.slice(0, 600) : "");

export function normalizeAppBrand(v: unknown): AppBrand {
  const o = (v ?? {}) as Record<string, unknown>;
  const c = (o.colors ?? {}) as Record<string, unknown>;
  const col = (k: string) => (typeof c[k] === "string" && HEX.test(c[k] as string) ? (c[k] as string) : "");
  const tabsIn = Array.isArray(o.tabs) ? (o.tabs as Record<string, unknown>[]) : [];
  const tabs: AppTab[] = [];
  for (const t of tabsIn) {
    const key = pick(APP_TAB_KEYS, t?.key);
    if (!key || tabs.some((x) => x.key === key)) continue;
    tabs.push({ key, on: t.on !== false, label: l3(t.label), icon: typeof t.icon === "string" ? t.icon.slice(0, 40) : "", img: url(t.img) });
  }
  for (const d of APP_TABS_DEFAULT) if (!tabs.some((x) => x.key === d.key)) tabs.push({ ...d });
  if (!tabs.some((x) => x.on && x.key === "me")) tabs.find((x) => x.key === "me")!.on = true;
  const homeIn = Array.isArray(o.home) ? (o.home as Record<string, unknown>[]) : [];
  const home: AppHomeBlock[] = [];
  for (const h of homeIn) {
    const key = pick(APP_HOME_KEYS, h?.key);
    if (key && !home.some((x) => x.key === key)) home.push({ key, on: h.on !== false });
  }
  for (const d of APP_HOME_DEFAULT) {
    if (home.some((x) => x.key === d.key)) continue;
    // A new block joins after the one it follows by default (not at the end of an owner's saved order).
    const prev = APP_HOME_KEYS[APP_HOME_KEYS.indexOf(d.key) - 1];
    const at = prev ? home.findIndex((x) => x.key === prev) : -1;
    if (at >= 0) home.splice(at + 1, 0, { ...d });
    else home.push({ ...d });
  }
  const r = Number(o.radius);
  const stars = Number(o.stars);
  return {
    design: pick(APP_DESIGNS, o.design) || "venere",
    display: pick(APP_FONTS_DISPLAY, o.display), body: pick(APP_FONTS_BODY, o.body), dock: pick(APP_DOCKS, o.dock), bg: pick(APP_BGS, o.bg), header: pick(APP_HEADERS, o.header), icons: pick(APP_ICON_SETS, o.icons),
    radius: o.radius === null || o.radius === undefined || o.radius === "" || !Number.isFinite(r) ? null : Math.max(0.2, Math.min(2, r)),
    labels: typeof o.labels === "boolean" ? o.labels : null,
    mat: pick(APP_MATS, o.mat),
    name: l3(o.name), sub: l3(o.sub), title: l3(o.title), icon: url(o.icon),
    colors: { accent: col("accent"), glow: col("glow"), ink: col("ink"), bg: col("bg"), panel: col("panel") },
    tabs, home, premium: o.premium !== false, stars: Number.isFinite(stars) ? Math.max(0, Math.min(2, stars)) : 1,
    opening: normalizeOpening(o.opening, APP_OPENING_DEFAULT),
    fx: normalizeAppFx(o.fx),
    site: (() => {
      const x = (o.site ?? {}) as Record<string, unknown>;
      const long = (v: unknown): L3 => { const y = (v ?? {}) as Record<string, unknown>; const z = (q: unknown) => (typeof q === "string" ? q.slice(0, 200) : ""); return { pl: z(y.pl), en: z(y.en), it: z(y.it) }; };
      return { profile: x.profile !== false, home: x.home !== false, link: x.link !== false, label: l3(x.label), title: l3(x.title), text: long(x.text), url: url(x.url), img: url(x.img) };
    })(),
  };
}

/** The values the app actually uses: the design's, with the admin's overrides on top. */
export type AppLook = { design: AppDesign; display: FontDisplay; body: FontBody; dock: AppDock; bg: AppBg; header: AppHeader; icons: AppIconSet; radius: number; labels: boolean; skin: AppSkin; mat: AppMat };
export function resolveLook(b: AppBrand): AppLook {
  const d = DESIGNS[b.design] ?? DESIGNS.maison;
  return {
    design: b.design, display: b.display || d.display, body: b.body || d.body, dock: b.dock || d.dock, bg: b.bg || d.bg, header: b.header || d.header, icons: b.icons || d.icons,
    radius: b.radius ?? d.radius, labels: b.labels ?? d.labels, skin: isSkin(d.skin) ? d.skin : "cobalt", mat: b.mat || d.mat || "std",
  };
}

/** CSS variables for the colour overrides (laid on the shell after the member's palette). */
export function colorVars(c: AppColors): Record<string, string> {
  const v: Record<string, string> = {};
  if (c.accent) { v["--app-gold"] = c.accent; v["--hov-gold"] = c.accent; v["--app-btn1"] = c.accent; }
  if (c.glow) v["--app-glow"] = c.glow;
  if (c.ink) { v["--app-ink"] = c.ink; v["--hov-ink"] = c.ink; }
  if (c.bg) { v["--app-bg"] = c.bg; v["--hov-bg"] = c.bg; }
  if (c.panel) { v["--app-panel"] = c.panel; v["--hov-surface"] = c.panel; }
  return v;
}

export const say3 = (x: L3, locale: string) => (x[locale as keyof L3] || "").trim();
export type { TabSet };
