/**
 * The opening screen of the site and of the HOV APP: one look for a visit in the browser (first page of the visit)
 * and one for the installed web app (every launch, so it follows the phone's own splash with something different).
 * Site: site_settings "site_theme".opening (Admin › Theme). App: "app_brand".opening (Admin › HOV APP › Design).
 */
export const OPEN_STYLES = ["classic", "orbit", "aurora", "zodiac", "none"] as const;
export type OpenStyle = (typeof OPEN_STYLES)[number];
type L3 = { pl: string; en: string; it: string };
export type Opening = {
  /** In the browser: the first page of a visit. */
  web: OpenStyle;
  /** The installed web app: each time it is opened. */
  installed: OpenStyle;
  /** In the browser: at least this long (seconds); it also waits for the page to be ready. */
  seconds: number;
  /** Installed web app: how long the animation plays once the phone's own splash has gone. */
  secondsApp: number;
  /** "" = the default of the site or of the app. */
  bg: string;
  accent: string;
  title: L3;
  tagline: L3;
  /** A picture in place of the mark (optional). */
  logo: string;
  /** Name under the icon of the installed web app ("" = the default). */
  appName: L3;
  /** «Install the app» shown in the app (Me) and the gentle invitation. */
  install: boolean;
};

const E: L3 = { pl: "", en: "", it: "" };
export const SITE_OPENING_DEFAULT: Opening = { web: "classic", installed: "orbit", seconds: 2.4, secondsApp: 3.4, bg: "", accent: "", title: { ...E }, tagline: { ...E }, logo: "", appName: { ...E }, install: true };
export const APP_OPENING_DEFAULT: Opening = { web: "none", installed: "orbit", seconds: 2.2, secondsApp: 3.2, bg: "", accent: "", title: { ...E }, tagline: { ...E }, logo: "", appName: { ...E }, install: true };

/** Words and colours used when the dashboard leaves a field empty. */
export const OPEN_WORDS = {
  site: {
    name: "House of Venus",
    tagline: { pl: "Vintage · Couture · Astrologia", en: "Vintage · Couture · Astrology", it: "Vintage · Couture · Astrologia" },
    bg: "#120B16",
    accent: "#C9A46A",
  },
  app: {
    name: "HOV Venus App",
    tagline: { pl: "House of Venus", en: "House of Venus", it: "House of Venus" },
    bg: "#04060C",
    accent: "#9DB6FF",
  },
} as const;

const HEX = /^#[0-9a-fA-F]{6}$/;
const l3 = (v: unknown, n = 60): L3 => {
  const o = (v ?? {}) as Record<string, unknown>;
  const s = (x: unknown) => (typeof x === "string" ? x.slice(0, n) : "");
  return { pl: s(o.pl), en: s(o.en), it: s(o.it) };
};
const style = (v: unknown, d: OpenStyle): OpenStyle => OPEN_STYLES.find((x) => x === v) ?? d;

export function normalizeOpening(v: unknown, def: Opening): Opening {
  const o = (v ?? {}) as Record<string, unknown>;
  const sec = Number(o.seconds);
  const secA = Number(o.secondsApp);
  return {
    web: style(o.web, def.web),
    installed: style(o.installed, def.installed),
    seconds: Number.isFinite(sec) && sec > 0 ? Math.max(1, Math.min(6, Math.round(sec * 10) / 10)) : def.seconds,
    secondsApp: Number.isFinite(secA) && secA > 0 ? Math.max(1.5, Math.min(8, Math.round(secA * 10) / 10)) : def.secondsApp,
    bg: typeof o.bg === "string" && HEX.test(o.bg) ? o.bg : "",
    accent: typeof o.accent === "string" && HEX.test(o.accent) ? o.accent : "",
    title: l3(o.title, 40),
    tagline: l3(o.tagline, 70),
    logo: typeof o.logo === "string" && /^(https:\/\/|\/)[^\s"'<>]+$/.test(o.logo) ? o.logo.slice(0, 600) : "",
    appName: l3(o.appName, 30),
    install: o.install !== false,
  };
}

export const pick3 = (v: L3, locale: string) => (v[locale as keyof L3] || v.en || v.pl || v.it || "").trim();
