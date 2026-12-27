"use client";
// G48 (switch «senseLinks»): in the long texts the words that have a page of hers (her Moon, her Ascendant, her life path…) become a link to it, with the small sign of her chart beside
// the word. Once for each word in the same text, and never a link to the page one is reading. The words appear after the first paint: the text itself is always the same.
import { useLocale } from "next-intl";
import { createContext, Fragment, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { useFeature, useSiteUi } from "@/components/ui/SiteUi";
import { Link, usePathname } from "@/i18n/navigation";
import type { FeatureKey } from "@/lib/features";
import { track } from "@/lib/track";

type Key = "asc" | "moon" | "venus" | "mars" | "mercury" | "jupiter" | "saturn" | "path" | "matrix";
/** Page on the site, in the app, its switch and the section it belongs to. */
const TO: Record<Key, { s: string; a: string; f?: FeatureKey; sec: "astrology" | "numerology" | "matrix" | "venus" }> = {
  asc: { s: "/astrology/sun-rising", a: "/hovapp/sun-rising", f: "sunRising", sec: "astrology" }, moon: { s: "/astrology/moon", a: "/hovapp/moon", f: "moonSign", sec: "astrology" },
  venus: { s: "/venus", a: "/hovapp/venus/mine", sec: "venus" }, mars: { s: "/astrology/mars", a: "/hovapp/mars", f: "marsAnger", sec: "astrology" },
  mercury: { s: "/astrology/mercury", a: "/hovapp/mercury", f: "mercuryWrites", sec: "astrology" }, jupiter: { s: "/astrology/jupiter", a: "/hovapp/jupiter", f: "jupiterYear", sec: "astrology" },
  saturn: { s: "/astrology/returns", a: "/hovapp/returns", f: "planetReturns", sec: "astrology" }, path: { s: "/numerology", a: "/hovapp/my-matrix", sec: "numerology" }, matrix: { s: "/matrix", a: "/hovapp/my-matrix", sec: "matrix" },
};
/** The words, in the three languages. «House of Venus» is the name of the brand, never the planet. */
const WORDS: Record<"pl" | "en" | "it", [Key, string][]> = {
  pl: [["asc", "Ascendent(?:u|em|cie|owi)?"], ["moon", "Księżyc(?:a|owi|em|u)?"], ["venus", "Wenus"], ["mars", "Mars(?:a|owi|em|ie)?"], ["mercury", "Merkur(?:y|ego|emu|ym)"], ["jupiter", "Jowisz(?:a|owi|em|u)?"], ["saturn", "Saturn(?:a|owi|em|ie)?"], ["path", "(?:[Dd]rog(?:a|i|ę|ą)|[Dd]rodze) życia"], ["matrix", "Matryc(?:a|y|ę|ą) Losu"]],
  en: [["asc", "Ascendant"], ["moon", "(?<!(?:New|Full) )Moon"], ["venus", "(?<!House of )Venus"], ["mars", "Mars"], ["mercury", "Mercury"], ["jupiter", "Jupiter"], ["saturn", "Saturn"], ["path", "[Ll]ife path"], ["matrix", "Destiny Matrix"]],
  it: [["asc", "Ascendente"], ["moon", "Luna(?! (?:nuova|piena))"], ["venus", "Venere"], ["mars", "Marte"], ["mercury", "Mercurio"], ["jupiter", "Giove"], ["saturn", "Saturno"], ["path", "[Cc]ammino di vita|[Pp]ercorso di vita"], ["matrix", "Matrice del Destino"]],
};
const RE = Object.fromEntries((["pl", "en", "it"] as const).map((l) => { const make = () => new RegExp(`(?<![\\p{L}\\p{N}])(?:${WORDS[l].map(([k, w]) => `(?<${k}>${w})`).join("|")})(?![\\p{L}\\p{N}])`, "gu"); try { return [l, make()]; } catch { return [l, null]; } })) as Record<"pl" | "en" | "it", RegExp | null>;

type Taken = Map<Key, string>;
/** Texts alone on a page share this one, by address. */
const PAGES = new Map<string, { current: Taken }>(), ofPage = (p: string) => { let x = PAGES.get(p); if (!x) PAGES.set(p, (x = { current: new Map() })); return x; };
const Scope = createContext<{ current: Taken } | null>(null);
/** One text made of many paragraphs: each word is linked only the first time. */
export function SenseScope({ children }: { children: React.ReactNode }) { const taken = useRef<Taken>(new Map()); return <Scope.Provider value={taken}>{children}</Scope.Provider>; }

export function Sense({ children }: { children: string }) {
  const locale = useLocale(), l = locale === "en" || locale === "it" ? locale : "pl", re = RE[l], on = useFeature("senseLinks"), { sections, features } = useSiteUi(), { chart } = useMyChart(), here = usePathname(), app = here.startsWith("/hovapp"), id = useId(), given = useContext(Scope), scope = given ?? ofPage(here), [mine, setMine] = useState<Key[]>([]);
  const found = useMemo(() => { if (!on || !re) return []; return [...new Set([...children.matchAll(re)].flatMap((m) => Object.entries(m.groups ?? {}).filter(([, v]) => v).map(([k]) => k as Key)))]; }, [children, re, on]);
  useEffect(() => {
    const m = scope.current, fl = (features ?? {}) as Record<string, boolean>, sc = (sections ?? {}) as unknown as Record<string, boolean>;
    const got = found.filter((k) => { const to = TO[k], p = app ? to.a : to.s; if (here === p || here.startsWith(`${p}/`) || sc[to.sec] === false || (to.f && fl[to.f] === false)) return false; const w = m.get(k); if (w && w !== id) return false; m.set(k, id); return true; });
    setMine(got); return () => { for (const k of got) if (m.get(k) === id) m.delete(k); };
  }, [found, features, sections, app, here, id, scope]);
  if (!mine.length || !re) return children;
  const sign: Partial<Record<Key, Sign | undefined>> = { asc: chart?.ascendant?.sign, moon: chart?.moon.sign, venus: chart?.venus.sign }, out: React.ReactNode[] = [], done = new Set<Key>(); let last = 0;
  for (const m of children.matchAll(re)) {
    const k = Object.entries(m.groups ?? {}).find(([, v]) => v)?.[0] as Key | undefined; if (!k || done.has(k) || !mine.includes(k)) continue; done.add(k);
    const to = TO[k], s = sign[k]; out.push(<Fragment key={`t${last}`}>{children.slice(last, m.index)}</Fragment>, <Link key={k} href={app ? to.a : to.s} onClick={() => track("sense.open")} className="underline decoration-gold decoration-dotted underline-offset-[5px] transition-colors hover:text-gold hover:decoration-solid">{m[0]}{s && <SignGlyph sign={s} variant="line" className="ml-1 inline-block h-[0.95em] w-[0.95em] align-[-0.1em] text-gold" />}</Link>);
    last = m.index + m[0].length;
  }
  out.push(<Fragment key="end">{children.slice(last)}</Fragment>);
  return out;
}
