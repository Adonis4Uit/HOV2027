/**
 * The look of the site header (Admin › Menus › Header look). Everything here is optional: an empty value means
 * "as the site was built". `headerCss()` turns the settings into a small stylesheet that the header prints, so the
 * admin preview can inject the same CSS into its iframe and show changes before saving.
 */

export type HeaderFont = { id: string; name: string; family: string; google?: string };

/** Fonts for the menu. The first three are already on the site; the others are loaded only when chosen. */
export const HEADER_FONTS: HeaderFont[] = [
  { id: "site", name: "Inter Tight (site)", family: "var(--font-sans)" },
  { id: "bodoni", name: "Bodoni Moda (titles)", family: "var(--font-display)" },
  { id: "mono", name: "JetBrains Mono", family: "var(--font-mono)" },
  { id: "tenor", name: "Tenor Sans", family: "'Tenor Sans', var(--font-sans)", google: "Tenor+Sans" },
  { id: "cinzel", name: "Cinzel", family: "'Cinzel', serif", google: "Cinzel:wght@400;500;600;700" },
  { id: "marcellus", name: "Marcellus", family: "'Marcellus', serif", google: "Marcellus" },
  { id: "cormorant", name: "Cormorant Garamond", family: "'Cormorant Garamond', serif", google: "Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400" },
  { id: "playfair", name: "Playfair Display", family: "'Playfair Display', serif", google: "Playfair+Display:ital,wght@0,400;0,500;0,600;1,400" },
  { id: "jost", name: "Jost", family: "'Jost', sans-serif", google: "Jost:wght@300;400;500;600" },
  { id: "montserrat", name: "Montserrat", family: "'Montserrat', sans-serif", google: "Montserrat:wght@300;400;500;600" },
  { id: "syne", name: "Syne", family: "'Syne', sans-serif", google: "Syne:wght@400;500;600;700" },
  { id: "italiana", name: "Italiana", family: "'Italiana', serif", google: "Italiana" },
  { id: "dmserif", name: "DM Serif Display", family: "'DM Serif Display', serif", google: "DM+Serif+Display:ital@0;1" },
  { id: "spectral", name: "Spectral SC", family: "'Spectral SC', serif", google: "Spectral+SC:wght@400;500;600" },
];

export type DeskLayout = "auto" | "logo-left" | "logo-center" | "menu-right" | "logo-right" | "stacked";
export type HeaderBg = "ivory" | "solid" | "glass" | "noir" | "plum";
export type HoverFx = "fade" | "underline" | "grow" | "gold" | "lift" | "none";
export type EnterFx = "none" | "fade" | "drop" | "stagger";

export type ItemStyle = { size?: number; weight?: number; color?: string; italic?: boolean; font?: string; upper?: boolean; hide?: boolean };

export type HeaderStyle = {
  skin: string;
  layout: DeskLayout;
  tabletLogo: "left" | "center";
  mobileLogo: "center" | "left";
  /** Width of the inner row (px, 0 = full width) and side margins (px). */
  maxWidth: number;
  padX: number;
  padXMobile: number;
  height: number;
  bg: HeaderBg;
  border: boolean;
  shadowOnScroll: boolean;
  shrinkOnScroll: boolean;
  /** Menu entries. */
  font: string;
  size: number;
  weight: number;
  tracking: number;
  upper: boolean;
  italic: boolean;
  gap: number;
  color: string;
  hoverColor: string;
  hover: HoverFx;
  enter: EnterFx;
  /** Sub-menu panel. */
  dropWidth: number;
  dropSize: number;
  dropIcons: boolean;
  /** Logo. */
  logoH: number;
  logoHTablet: number;
  logoHMobile: number;
  logoLight: string;
  logoDark: string;
  logoHover: "fade" | "glow" | "tilt" | "none";
  /** Right side. */
  actionsSize: number;
  actionsGap: number;
  /** Phones: space between the icons on the right, size of each icon button, space kept free beside the centred logo. */
  actionsGapMobile: number;
  iconMobile: number;
  logoClearMobile: number;
  avatarMobile: number;
  spreadMobile: boolean;
  /** Phones, signed out (no bell): space between the 3 icons; they sit together on the right instead of spreading. */
  guestGapMobile: number;
  showLocale: boolean;
  showCurrency: boolean;
  showTheme: boolean;
  /** Per-entry overrides, by link (e.g. "/shop"). */
  items: Record<string, ItemStyle>;
};

export const HEADER_DEFAULT: HeaderStyle = {
  skin: "classic",
  layout: "auto",
  tabletLogo: "left",
  mobileLogo: "center",
  maxWidth: 1760,
  padX: 32,
  padXMobile: 12,
  height: 0,
  bg: "ivory",
  border: true,
  shadowOnScroll: true,
  shrinkOnScroll: false,
  font: "tenor",
  size: 10,
  weight: 400,
  tracking: 0.22,
  upper: true,
  italic: false,
  gap: 26,
  color: "",
  hoverColor: "",
  hover: "underline",
  enter: "none",
  dropWidth: 300,
  dropSize: 10,
  dropIcons: true,
  logoH: 40,
  logoHTablet: 36,
  logoHMobile: 26,
  logoLight: "",
  logoDark: "",
  logoHover: "fade",
  actionsSize: 11,
  actionsGap: 16,
  actionsGapMobile: 0,
  iconMobile: 26,
  logoClearMobile: 22,
  avatarMobile: 34,
  spreadMobile: true,
  guestGapMobile: 18,
  showLocale: true,
  showCurrency: true,
  showTheme: true,
  items: {},
};

/** The header as it was before it became customisable: "Original" brings everything back to this. */
export const HEADER_ORIGINAL: HeaderStyle = {
  ...HEADER_DEFAULT,
  skin: "original",
  maxWidth: 1440,
  padX: 24,
  font: "site",
  size: 11,
  tracking: 0.2,
  gap: 22,
  hover: "fade",
  shadowOnScroll: false,
};

export type HeaderSkin = { id: string; name: Record<"pl" | "en" | "it", string>; note: Record<"pl" | "en" | "it", string>; set: Partial<HeaderStyle> };

/** Ready-made looks: each one only sets a few values; the rest can still be changed by hand afterwards. */
export const HEADER_SKINS: HeaderSkin[] = [
  { id: "classic", name: { pl: "Klasyczny", en: "Classic", it: "Classico" }, note: { pl: "Menu po lewej, logo w środku, Tenor Sans.", en: "Menu left, logo centred, Tenor Sans.", it: "Menu a sinistra, logo al centro, Tenor Sans." }, set: {} },
  { id: "original", name: { pl: "Oryginalny", en: "Original", it: "Originale" }, note: { pl: "Nagłówek taki, jak był na początku.", en: "The header exactly as it first was.", it: "L'header esattamente com'era all'inizio." }, set: HEADER_ORIGINAL },
  { id: "atelier", name: { pl: "Atelier", en: "Atelier", it: "Atelier" }, note: { pl: "Logo w środku, Cinzel, linia pod spodem.", en: "Logo centred, Cinzel, growing underline.", it: "Logo al centro, Cinzel, linea che cresce." }, set: { layout: "logo-center", font: "cinzel", size: 10, weight: 500, tracking: 0.2, hover: "grow", gap: 28 } },
  { id: "editorial", name: { pl: "Redakcyjny", en: "Editorial", it: "Editoriale" }, note: { pl: "Logo na górze, menu w drugim rzędzie, jak magazyn.", en: "Logo on top, menu on a second row, like a magazine.", it: "Logo sopra, menu su una seconda riga, come una rivista." }, set: { layout: "stacked", font: "cormorant", size: 14, weight: 500, tracking: 0.16, hover: "gold", gap: 34, logoH: 46 } },
  { id: "minimal", name: { pl: "Minimalny", en: "Minimal", it: "Minimal" }, note: { pl: "Logo po lewej, menu po prawej, lekki Jost.", en: "Logo left, menu right, light Jost.", it: "Logo a sinistra, menu a destra, Jost leggero." }, set: { layout: "menu-right", font: "jost", size: 11, weight: 300, tracking: 0.18, hover: "fade", gap: 24, border: false } },
  { id: "noir", name: { pl: "Noir", en: "Noir", it: "Noir" }, note: { pl: "Ciemne tło, złote podświetlenie, Marcellus.", en: "Dark background, gold hover, Marcellus.", it: "Sfondo scuro, oro al passaggio, Marcellus." }, set: { bg: "noir", layout: "logo-center", font: "marcellus", size: 11, tracking: 0.2, hover: "gold", border: false } },
  { id: "glass", name: { pl: "Szkło", en: "Glass", it: "Vetro" }, note: { pl: "Przezroczyste tło z rozmyciem, logo po lewej.", en: "See-through blurred background, logo left.", it: "Sfondo trasparente sfocato, logo a sinistra." }, set: { bg: "glass", layout: "logo-left", font: "tenor", hover: "lift", border: false, shadowOnScroll: true } },
  { id: "couture", name: { pl: "Couture", en: "Couture", it: "Couture" }, note: { pl: "Bodoni kursywą, małe litery, menu po prawej.", en: "Bodoni italic, lower case, menu right.", it: "Bodoni corsivo, minuscolo, menu a destra." }, set: { layout: "menu-right", font: "bodoni", size: 16, weight: 400, tracking: 0.02, upper: false, italic: true, hover: "underline", gap: 26 } },
  { id: "plum", name: { pl: "Śliwka", en: "Plum", it: "Prugna" }, note: { pl: "Tło w kolorze śliwki, jasny tekst, Syne.", en: "Plum background, light text, Syne.", it: "Sfondo prugna, testo chiaro, Syne." }, set: { bg: "plum", layout: "logo-center", font: "syne", size: 10, weight: 600, tracking: 0.24, hover: "underline", border: false } },
];

const num = (v: unknown, d: number, lo: number, hi: number) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : d);
const str = (v: unknown, d: string) => (typeof v === "string" ? v.slice(0, 400) : d);
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
const one = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
const colour = (v: unknown) => (typeof v === "string" && /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|var\(--[\w-]+\))$/i.test(v.trim()) ? v.trim() : "");
const url = (v: unknown) => (typeof v === "string" && /^(https:\/\/|\/)[^\s"'<>()]+$/.test(v) ? v : "");

export function normalizeHeader(v: unknown): HeaderStyle {
  const d = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const D = HEADER_DEFAULT;
  const items: Record<string, ItemStyle> = {};
  if (d.items && typeof d.items === "object") {
    for (const [k, x] of Object.entries(d.items as Record<string, unknown>)) {
      if (!k.startsWith("/") || !x || typeof x !== "object") continue;
      const o = x as Record<string, unknown>;
      const it: ItemStyle = {};
      if (o.size) it.size = num(o.size, 10, 7, 30);
      if (o.weight) it.weight = num(o.weight, 400, 100, 900);
      if (colour(o.color)) it.color = colour(o.color);
      if (typeof o.italic === "boolean") it.italic = o.italic;
      if (typeof o.upper === "boolean") it.upper = o.upper;
      if (o.hide === true) it.hide = true;
      if (HEADER_FONTS.some((f) => f.id === o.font)) it.font = o.font as string;
      if (Object.keys(it).length) items[k] = it;
    }
  }
  return {
    skin: str(d.skin, D.skin),
    layout: one(d.layout, ["auto", "logo-left", "logo-center", "menu-right", "logo-right", "stacked"] as const, D.layout),
    tabletLogo: one(d.tabletLogo, ["left", "center"] as const, D.tabletLogo),
    mobileLogo: one(d.mobileLogo, ["center", "left"] as const, D.mobileLogo),
    maxWidth: num(d.maxWidth, D.maxWidth, 0, 2400),
    padX: num(d.padX, D.padX, 0, 120),
    padXMobile: num(d.padXMobile, D.padXMobile, 0, 40),
    height: num(d.height, D.height, 0, 140),
    bg: one(d.bg, ["ivory", "solid", "glass", "noir", "plum"] as const, D.bg),
    border: bool(d.border, D.border),
    shadowOnScroll: bool(d.shadowOnScroll, D.shadowOnScroll),
    shrinkOnScroll: bool(d.shrinkOnScroll, D.shrinkOnScroll),
    font: HEADER_FONTS.some((f) => f.id === d.font) ? (d.font as string) : D.font,
    size: num(d.size, D.size, 7, 24),
    weight: num(d.weight, D.weight, 100, 900),
    tracking: num(d.tracking, D.tracking, -0.05, 0.6),
    upper: bool(d.upper, D.upper),
    italic: bool(d.italic, D.italic),
    gap: num(d.gap, D.gap, 6, 80),
    color: colour(d.color),
    hoverColor: colour(d.hoverColor),
    hover: one(d.hover, ["fade", "underline", "grow", "gold", "lift", "none"] as const, D.hover),
    enter: one(d.enter, ["none", "fade", "drop", "stagger"] as const, D.enter),
    dropWidth: num(d.dropWidth, D.dropWidth, 300, 420),
    dropSize: num(d.dropSize, D.dropSize, 8, 18),
    dropIcons: bool(d.dropIcons, D.dropIcons),
    logoH: num(d.logoH, D.logoH, 16, 90),
    logoHTablet: num(d.logoHTablet, D.logoHTablet, 16, 80),
    logoHMobile: num(d.logoHMobile, D.logoHMobile, 14, 60),
    logoLight: url(d.logoLight),
    logoDark: url(d.logoDark),
    logoHover: one(d.logoHover, ["fade", "glow", "tilt", "none"] as const, D.logoHover),
    actionsSize: num(d.actionsSize, D.actionsSize, 8, 16),
    actionsGap: num(d.actionsGap, D.actionsGap, 0, 48),
    actionsGapMobile: num(d.actionsGapMobile, D.actionsGapMobile, 0, 24),
    iconMobile: num(d.iconMobile, D.iconMobile, 22, 40),
    logoClearMobile: num(d.logoClearMobile, D.logoClearMobile, 0, 60),
    avatarMobile: num(d.avatarMobile, D.avatarMobile, 24, 44),
    spreadMobile: bool(d.spreadMobile, D.spreadMobile),
    guestGapMobile: num(d.guestGapMobile, D.guestGapMobile, 0, 60),
    showLocale: bool(d.showLocale, D.showLocale),
    showCurrency: bool(d.showCurrency, D.showCurrency),
    showTheme: bool(d.showTheme, D.showTheme),
    items,
  };
}

export const fontOf = (id: string) => HEADER_FONTS.find((f) => f.id === id) ?? HEADER_FONTS[0]!;

/** Google Fonts stylesheet (served from our domain, see /api/gfonts) for the fonts in use (null when only the site's own fonts are used). */
export function headerFontsHref(s: HeaderStyle): string | null {
  const ids = new Set([s.font, ...Object.values(s.items).map((x) => x.font).filter(Boolean)] as string[]);
  const fams = [...ids].map((id) => fontOf(id).google).filter(Boolean);
  return fams.length ? `/api/gfonts/css?${fams.map((f) => `family=${f}`).join("&")}&display=swap` : null;
}

const XL = "@media (min-width:1280px)";
const MD = "@media (min-width:768px) and (max-width:1279.98px)";
const SM = "@media (max-width:767.98px)";

/** The stylesheet for the header. Unlayered, so it wins over the Tailwind utilities on the same elements. */
export function headerCss(s: HeaderStyle): string {
  const f = fontOf(s.font).family;
  const css: string[] = [];
  const bg: Record<HeaderBg, string> = {
    ivory: "background:var(--color-bg);backdrop-filter:none",
    solid: "background:var(--color-bg);backdrop-filter:none",
    glass: "background:color-mix(in srgb,var(--color-bg) 62%,transparent);backdrop-filter:blur(18px) saturate(1.4)",
    noir: "background:#0C0B0D;color:#EDE6DA;backdrop-filter:none",
    plum: "background:#3B1530;color:#F3E9DD;backdrop-filter:none",
  };
  css.push(`.hov-hd{${bg[s.bg]};${s.border ? "" : "border-bottom-color:transparent;"}transition:box-shadow .4s,background .4s}`);
  if (s.bg === "noir" || s.bg === "plum") css.push(`.hov-hd .text-muted,.hov-hd [class*="text-muted"]{color:color-mix(in srgb,currentColor 70%,transparent)}.hov-hd .hov-hd-drop ul{color:var(--color-ink)}`);
  if (s.shadowOnScroll) css.push(`.hov-hd[data-scrolled]{box-shadow:0 10px 30px -18px rgba(0,0,0,.45)}`);
  if (s.height) css.push(`:root{--hov-header-h:${s.height}px}`);
  css.push(`.hov-hd-in{max-width:${s.maxWidth ? `${s.maxWidth}px` : "none"};padding-left:${s.padX}px;padding-right:${s.padX}px}`);
  css.push(`${SM}{.hov-hd-in{padding-left:${s.padXMobile}px;padding-right:${s.padXMobile}px;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)}.hov-hd-act{gap:${s.actionsGapMobile}px !important;padding-left:${s.logoClearMobile}px;min-width:0${s.spreadMobile ? ";justify-content:space-between !important" : ""}}.hov-hd-act>*{flex-shrink:0}.hov-hd-act>button,.hov-hd-act>a,.hov-hd-act>div>button{width:${s.iconMobile}px !important;min-width:${s.iconMobile}px !important;margin-left:0 !important}.hov-hd-act>div>button[aria-haspopup]{height:${s.avatarMobile}px;width:${s.avatarMobile}px !important;min-width:${s.avatarMobile}px !important}.hov-hd-left{gap:4px}.hov-hd-act:has(>[data-hd-guest]){justify-content:flex-end !important;gap:${s.guestGapMobile}px !important}}`);
  // Menu entries.
  css.push(`.hov-hd-nav{gap:${s.gap}px !important}`);
  css.push(`.hov-hd-link{position:relative;font-family:${f};font-size:${s.size}px;font-weight:${s.weight};letter-spacing:${s.tracking}em;text-transform:${s.upper ? "uppercase" : "none"};font-style:${s.italic ? "italic" : "normal"};${s.color ? `color:${s.color};` : ""}transition:color .3s,opacity .3s,transform .3s}`);
  const hc = s.hoverColor || (s.hover === "gold" ? "var(--color-gold)" : "");
  if (hc) css.push(`.hov-hd-link:hover,.hov-hd-sub:hover>.hov-hd-link{color:${hc}}`);
  if (s.hover === "fade") css.push(`.hov-hd-link:hover{opacity:.6}`);
  if (s.hover === "lift") css.push(`.hov-hd-link:hover{transform:translateY(-2px)}`);
  if (s.hover === "underline" || s.hover === "grow") {
    const from = s.hover === "grow" ? "left:50%;right:50%" : "left:0;right:100%";
    css.push(`.hov-hd-link::after{content:"";position:absolute;${from};bottom:-6px;height:1px;background:currentColor;transition:left .35s var(--hov-ease,ease),right .35s var(--hov-ease,ease)}.hov-hd-link:hover::after,.hov-hd-link[aria-current=page]::after{left:0;right:0}`);
  }
  if (s.hover === "none") css.push(`.hov-hd-link:hover{opacity:1;color:inherit}`);
  if (s.enter !== "none") {
    const kf = s.enter === "drop" ? "from{opacity:0;transform:translateY(-10px)}" : "from{opacity:0}";
    css.push(`@keyframes hov-hd-in{${kf}}.hov-hd-link{animation:hov-hd-in .7s both var(--hov-ease,ease);animation-delay:${s.enter === "stagger" ? "calc(var(--i,0) * 70ms)" : "0ms"}}html[data-calm] .hov-hd-link{animation:none}`);
  }
  // Sub-menu panel.
  // The width is that of one column; a long menu has two of them, each wide enough for a whole name on one line.
  css.push(`.hov-hd-drop{width:${Math.max(300, s.dropWidth)}px}.hov-hd-drop2{width:${Math.max(300, s.dropWidth) * 2 + 26}px;max-width:calc(100vw - 3rem)}.hov-hd-drop a{font-family:${f};font-size:${s.dropSize}px;letter-spacing:.06em;line-height:1.35}`);
  if (!s.dropIcons) css.push(`.hov-hd-drop a>span:first-child{display:none}`);
  // Per-entry overrides.
  for (const [href, it] of Object.entries(s.items)) {
    const sel = `.hov-hd-link[data-href="${href.replace(/"/g, "")}"]`;
    const r: string[] = [];
    if (it.size) r.push(`font-size:${it.size}px`);
    if (it.weight) r.push(`font-weight:${it.weight}`);
    if (it.color) r.push(`color:${it.color}`);
    if (it.italic !== undefined) r.push(`font-style:${it.italic ? "italic" : "normal"}`);
    if (it.upper !== undefined) r.push(`text-transform:${it.upper ? "uppercase" : "none"}`);
    if (it.font) r.push(`font-family:${fontOf(it.font).family}`);
    if (r.length) css.push(`${sel}{${r.join(";")}}`);
    if (it.hide) css.push(`.hov-hd-nav [data-href="${href.replace(/"/g, "")}"],.hov-hd-sub[data-href="${href.replace(/"/g, "")}"]{display:none}`);
  }
  // Logo.
  css.push(`.hov-hd-logo svg,.hov-hd-logo img{height:${s.logoH}px;width:auto}`);
  css.push(`${MD}{.hov-hd-logo svg,.hov-hd-logo img{height:${s.logoHTablet}px}}${SM}{.hov-hd-logo svg,.hov-hd-logo img{height:${s.logoHMobile}px}}`);
  css.push(`.hov-hd-logo .hov-logo-d{display:none}[data-theme=dark] .hov-hd-logo .hov-logo-l{display:none}[data-theme=dark] .hov-hd-logo .hov-logo-d{display:block}`);
  if (s.bg === "noir" || s.bg === "plum") css.push(`.hov-hd .hov-hd-logo .hov-logo-l{display:none}.hov-hd .hov-hd-logo .hov-logo-d{display:block}`);
  if (s.logoHover === "glow") css.push(`.hov-hd-logo:hover{opacity:1;filter:drop-shadow(0 0 10px color-mix(in srgb,var(--color-gold) 70%,transparent))}`);
  if (s.logoHover === "tilt") css.push(`.hov-hd-logo{transition:transform .5s var(--hov-ease,ease)}.hov-hd-logo:hover{opacity:1;transform:rotate(-2deg) scale(1.04)}`);
  if (s.logoHover === "none") css.push(`.hov-hd-logo:hover{opacity:1}`);
  if (s.shrinkOnScroll) css.push(`.hov-hd-logo svg,.hov-hd-logo img{transition:transform .4s var(--hov-ease,ease);transform-origin:center}.hov-hd[data-scrolled] .hov-hd-logo svg,.hov-hd[data-scrolled] .hov-hd-logo img{transform:scale(.86)}`);
  // Right side.
  css.push(`.hov-hd-act{gap:${s.actionsGap}px}.hov-hd-act a,.hov-hd-act button{font-size:${s.actionsSize}px}`);
  if (!s.showLocale) css.push(`.hov-hd-locale{display:none !important}`);
  if (!s.showCurrency) css.push(`.hov-hd-cur{display:none !important}`);
  if (!s.showLocale || !s.showCurrency) css.push(`.hov-hd-sep{display:none}`);
  if (!s.showTheme) css.push(`.hov-hd-theme{display:none !important}`);
  // Layout on wide screens.
  const L = s.layout;
  if (L === "logo-left") css.push(`${XL}{.hov-hd-in{grid-template-columns:auto 1fr auto !important;column-gap:${s.gap + 14}px}.hov-hd-logo{order:-1}}`);
  if (L === "logo-center") css.push(`${XL}{.hov-hd-in{grid-template-columns:1fr auto 1fr !important}.hov-hd-logo{order:0}}`);
  if (L === "menu-right") css.push(`${XL}{.hov-hd-in{grid-template-columns:auto 1fr auto !important;column-gap:${s.gap + 14}px}.hov-hd-logo{order:-1}.hov-hd-left{justify-content:flex-end}}`);
  if (L === "logo-right") css.push(`${XL}{.hov-hd-in{grid-template-columns:auto 1fr auto !important;column-gap:${s.gap + 14}px}.hov-hd-logo{order:3}.hov-hd-act{justify-content:flex-end}}`);
  if (L === "stacked") {
    const h = s.height || 80;
    css.push(`${XL}{:root{--hov-header-h:${h + 44}px}.hov-hd-in{height:auto !important;grid-template-columns:1fr auto 1fr !important;grid-template-rows:${h}px 44px;grid-template-areas:"pad logo act" "nav nav nav"}.hov-hd-logo{grid-area:logo;order:0}.hov-hd-act{grid-area:act}.hov-hd-left{grid-area:nav;justify-content:center;border-top:1px solid var(--color-hairline)}.hov-hd-nav{height:100%}.hov-hd-wide{height:44px}}`);
  }
  // Between 1280 and 1440 px everything draws closer little by little, so that the bag never leaves the screen (long Polish words).
  if (L !== "stacked") {
    const close = (from: number, to: number) => (from >= to ? `${to}px` : `calc(${from}px + (100vw - 1280px) * ${((to - from) / 160).toFixed(4)})`), g = Math.min(s.gap, 18), k = Math.min(s.tracking, 0.15);
    css.push(`@media (min-width:1280px) and (max-width:1439.98px){.hov-hd-nav{gap:${close(g, s.gap)} !important}.hov-hd-link{letter-spacing:${close(Number((k * s.size).toFixed(2)), Number((s.tracking * s.size).toFixed(2)))}}.hov-hd-act{gap:${close(Math.min(s.actionsGap, 12), s.actionsGap)}}${L === "logo-center" ? "" : `.hov-hd-in{column-gap:${close(Math.min(s.gap + 14, 22), s.gap + 14)}}`}}`);
  }
  // Tablets and phones: where the logo sits.
  if (s.tabletLogo === "center") css.push(`${MD}{.hov-hd-in{grid-template-columns:1fr auto 1fr !important}.hov-hd-logo{order:0}}`);
  if (s.mobileLogo === "left") css.push(`${SM}{.hov-hd-in{grid-template-columns:auto auto 1fr !important;column-gap:10px}.hov-hd-logo{justify-self:start}}`);
  return css.join("\n");
}
