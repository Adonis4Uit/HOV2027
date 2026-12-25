import "server-only";
/**
 * The brain of the house, chapter 4: the whole birth chart (N71, 25/12/2026), classic or Couture. No AI and no cost.
 * Texts: sky-lore.json (planets in the houses, Jupiter and Saturn in the signs, generations, retrograde planets, elements, fixed
 * stars; dashboard: site_content `skylore.<group>`) and the texts of the pages of the Moon, Mercury, Mars, the Ascendant, the aspects.
 */
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { getTranslations } from "next-intl/server";
import { ASPECT_KINDS, PAIRS, toneOf } from "@/lib/aspects";
import { getSettings } from "@/lib/settings";
import type { Sheet, SheetMain, SheetPart, SheetRow, SheetSection } from "@/lib/sheet";
import { SKY_SEVEN, SKY_SLOW, SKY_STARS, type SkyBody, type SkyFacts, type SkyPoint } from "@/lib/sky-facts";
import type { Lang } from "@/lib/tarot";
import { localTraits, tintsOf } from "@/lib/venus-traits-server";
import { threeKeys } from "@/lib/three";
import { lorePatchesBy } from "./lore";
import LORE from "./sky-lore.json";

type T = Record<Lang, string>;
export const skyLore = LORE as unknown as Record<string, Record<string, T>>;
type Loose = ((k: string, v?: Record<string, string | number>) => string) & { has: (k: string) => boolean };
const MODE: Record<Sign, "cardinal" | "fixed" | "mutable"> = Object.fromEntries(SIGNS.map((s, i) => [s, (["cardinal", "fixed", "mutable"] as const)[i % 3]!])) as Record<Sign, "cardinal" | "fixed" | "mutable">;
const cap = (x: string) => x.replace(/^\p{L}/u, (c) => c.toUpperCase()), stop = (x: string) => (/[.!?…»”]$/.test(x) ? x : `${x}.`);

const sign = (v: unknown): Sign | null => ((SIGNS as readonly unknown[]).includes(v) ? (v as Sign) : null);
const int = (v: unknown, a: number, b: number) => (Number.isInteger(v) && (v as number) >= a && (v as number) <= b ? (v as number) : null);
export function cleanSky(v: unknown): SkyFacts | null {
  const f = (v ?? {}) as Partial<SkyFacts>, p = {} as Record<SkyBody, SkyPoint>, all: SkyBody[] = [...SKY_SEVEN, ...SKY_SLOW];
  for (const b of all) { const x = f.p?.[b], s = sign(x?.s), d = int(x?.d, 0, 29); if (!s || d === null) return null; p[b] = { s, d, h: int(x?.h, 1, 12), r: x?.r === true }; }
  const angle = (x: unknown) => { const a = x as { s?: unknown; d?: unknown } | null | undefined, s = sign(a?.s), d = int(a?.d, 0, 29); return s && d !== null ? { s, d } : null; };
  const aspects = (Array.isArray(f.aspects) ? f.aspects : []).slice(0, 21).filter((a) => Array.isArray(a) && PAIRS.some((q) => q[0] === a[0]) && (ASPECT_KINDS as readonly unknown[]).includes(a[1]) && typeof a[2] === "number" && a[2] >= 0 && a[2] < 10);
  const stars = (Array.isArray(f.stars) ? f.stars : []).slice(0, 9).filter((a) => Array.isArray(a) && Object.hasOwn(SKY_STARS, String(a[0])) && [...all, "asc", "mc"].includes(a[1]));
  return { p, asc: angle(f.asc), mc: angle(f.mc), aspects, stars, moon2: sign(f.moon2) };
}

export async function readSky(f: SkyFacts, couture: boolean, lang: Lang): Promise<Sheet> {
  const ns = async (namespace: string) => (await getTranslations({ locale: lang, namespace: namespace as "SheetSay" })) as unknown as Loose;
  const [say, sk, book, sr, rise, moon, merc, mars, mid, asp, houses, ts, tsi, s, patch] = await Promise.all([ns("SheetSay"), ns("Skies"), ns("SunRisingBook"), ns("SunRising"), ns("Rising"), ns("MoonIn.signs"), ns("MercuryIn.s"), ns("MarsIn.s"), ns("MidSky"), ns("Aspects"), ns("Houses.h"), ns("Signs"), ns("SignsIn"), getSettings(), lorePatchesBy("skylore")]);
  const names = (t: Loose) => Object.fromEntries(SIGNS.map((x) => [x, t(x)])) as Record<Sign, string>, signs = names(ts), signsIn = names(tsi);
  const lore = (g: string, k: string) => patch[g]?.[k]?.[lang]?.trim() || skyLore[g]?.[k]?.[lang] || "", side = couture ? "couture" : "classic", tint = tintsOf(s.venusTraits).core;
  const part = (k: string, text: string): SheetPart[] => (text ? [{ k, label: say(`part.${k}`), text: stop(cap(text)) }] : []);
  const wear = (x: Sign) => localTraits(s.venusTraits, x, lang);

  const read: Record<(typeof SKY_SEVEN)[number], (x: Sign) => [string, SheetPart[]]> = couture ? {
    Sun: (x) => [lore("sign-sun", `${x}.style`), []],
    Moon: (x) => [moon(`${x}.wear`), part("night", moon(`${x}.night`))],
    Mercury: (x) => [lore("sign-mercury", `${x}.style`), []],
    Venus: (x) => { const w = wear(x); return [w.text, [...part("fabric", w.fabrics.slice(0, 5).map((q, i) => (i ? q.name.toLowerCase() : q.name)).join(", ")), ...part("cut", w.silText)]]; },
    Mars: (x) => [mars(`${x}.shoes`), []],
    Jupiter: (x) => [lore("sign-jupiter", `${x}.style`), []],
    Saturn: (x) => [lore("sign-saturn", `${x}.style`), []],
  } : {
    Sun: (x) => [book(`sun.${x}.core`), [...part("gift", book(`sun.${x}.gift`)), ...part("shade", book(`sun.${x}.shadow`))]],
    Moon: (x) => [sr(`moon.${x}`), part("calm", moon(`${x}.calm`))],
    Mercury: (x) => [merc(`${x}.talk`), [...part("reply", merc(`${x}.reply`)), ...part("slip", merc(`${x}.slip`))]],
    Venus: (x) => [sr(`venus.${x}`), part("love", book(`sun.${x}.love`))],
    Mars: (x) => [mars(`${x}.anger`), part("energy", mars(`${x}.energy`))],
    Jupiter: (x) => [lore("sign-jupiter", `${x}.life`), []],
    Saturn: (x) => [lore("sign-saturn", `${x}.life`), []],
  };
  const main: SheetMain[] = SKY_SEVEN.map((b) => {
    const x = f.p[b], [text, parts] = read[b](x.s), low = b.toLowerCase();
    return {
      k: b, body: b, sign: x.s, n: x.d, label: sk(`planet.${b}`), title: signs[x.s], kw: "", hint: say("sky.at", { d: x.d, h: x.h ? `${sk("houseN", { n: x.h })}: ${sk(`house.${x.h}`)}` : say(`sky.role.${b}.${side}`) }), text: stop(text),
      parts: [...parts, ...(x.h ? part("house", couture ? houses(`${x.h}.style`) : lore(`house-${low}`, String(x.h))) : []), ...(x.r ? part("back", lore("retro", `${low}.${couture ? "style" : "life"}`)) : []), ...(b === "Moon" && f.moon2 ? part("maybe", say("sky.moon2", { sign: signsIn[f.moon2] })) : [])],
      ...(couture ? { swatch: [...tint[x.s]] } : {}),
    };
  });
  if (f.asc) main.splice(2, 0, { k: "asc", body: "asc", sign: f.asc.s, n: f.asc.d, label: say("sky.asc"), title: signs[f.asc.s], kw: "", hint: say("sky.at", { d: f.asc.d, h: say(`sky.role.asc.${side}`) }), text: stop(cap(rise(`${f.asc.s}.${couture ? "cut" : "seen"}`))), parts: couture ? [...part("day", rise(`${f.asc.s}.day`)), ...part("hair", rise(`${f.asc.s}.hair`)), ...part("face", rise(`${f.asc.s}.face`))] : [...part("heart", book(`rise.${f.asc.s}.heart`)), ...part("age", book(`rise.${f.asc.s}.age`))], ...(couture ? { swatch: [...tint[f.asc.s]] } : {}) });
  if (f.mc) main.push({ k: "mc", body: "mc", sign: f.mc.s, n: f.mc.d, label: say("sky.mc"), title: signs[f.mc.s], kw: "", hint: say("sky.at", { d: f.mc.d, h: say(`sky.role.mc.${side}`) }), text: stop(cap(mid(`${f.mc.s}.${couture ? "work" : "known"}`))), parts: couture ? [...part("talk", mid(`${f.mc.s}.talk`)), ...part("call", mid(`${f.mc.s}.call`))] : part("shade", mid(`${f.mc.s}.trap`)), ...(couture ? { swatch: [...tint[f.mc.s]] } : {}) });

  const who = (k: string) => (k === "asc" || k === "mc" ? say(`sky.${k}`) : sk(`planet.${k}`)), big = (x: string) => x[0]!.toUpperCase() + x.slice(1);
  const pairs: SheetRow[] = f.aspects.slice(0, couture ? 6 : 10).map(([pair, kind, orb]) => { const [, a, b] = PAIRS.find((q) => q[0] === pair)!; return { label: asp("name", { a: who(big(a)), asp: asp(`a.${kind}.link`), b: who(big(b)) }), note: say("sky.orb", { n: String(orb).replace(".", lang === "en" ? "." : ",") }), text: asp(`p.${pair}.${couture ? "w" : toneOf(kind)}`) }; });
  const seven = SKY_SEVEN.map((b) => f.p[b].s), el = (["fire", "earth", "air", "water"] as const).map((e) => [e, seven.filter((x) => ELEMENT_OF[x] === e).length] as const), md = (["cardinal", "fixed", "mutable"] as const).map((m) => [m, seven.filter((x) => MODE[x] === m).length] as const), lead = [...md].sort((a, b) => b[1] - a[1]);
  const balance: SheetRow[] = [...el.filter(([, n]) => n >= 3).map(([e, n]) => ({ label: `${say(`sky.el.${e}`)}: ${n}/7`, text: lore("balance", `${e}.much`) })), ...el.filter(([, n]) => n === 0).map(([e]) => ({ label: `${say(`sky.el.${e}`)}: 0/7`, text: lore("balance", `${e}.none`) })), ...(lead[0]![1] > lead[1]![1] ? [{ label: say(`sky.mode.${lead[0]![0]}`), text: lore("balance", lead[0]![0]) }] : [])];
  const q3 = f.asc ? threeKeys(f.p.Sun.s, f.p.Moon.s, f.asc.s) : null, three: SheetRow[] = !q3 ? [] : couture
    ? [{ label: say("sky.three.style"), text: lore("three-moon", `${f.p.Moon.s}.style`) }, { label: say("sky.three.wear"), text: lore("three-wear", q3.wear) }]
    : [{ label: say("sky.three.mix"), text: lore("three-mix", q3.mix) }, { label: say("sky.three.sun"), text: lore("three-link", q3.sun) }, { label: say("sky.three.asc"), text: lore("three-link", q3.asc) }, ...(q3.odd ? [{ label: say("sky.three.odd"), text: lore("three-odd", q3.odd) }] : []), { label: say("sky.three.mode"), text: lore("three-mode", q3.mode) }];
  const sections = ([
    { k: "three", kind: "rows", title: say("sky.three.t"), lead: say("sky.three.x"), rows: three },
    { k: "pairs", kind: "pairs", title: say(`sky.pairs.${side}`), lead: say(`sky.pairsLead.${side}`), rows: pairs },
    ...(couture ? [] : [
      { k: "name", kind: "rows", title: say("sky.balance"), lead: say("sky.balanceLead"), rows: balance },
      { k: "line", kind: "rows", title: say("sky.stars"), lead: say("sky.starsLead"), rows: f.stars.map(([st, b]) => ({ label: say("sky.starOn", { who: who(b) }), text: lore("stars", st) })) },
      { k: "months", kind: "rows", title: say("sky.age"), lead: say("sky.ageLead"), rows: SKY_SLOW.map((b) => ({ label: `${sk(`planet.${b}`)}: ${signs[f.p[b].s]}`, text: lore(`age-${b.toLowerCase()}`, f.p[b].s) })).filter((r) => r.text) },
    ]),
  ] as SheetSection[]).filter((x) => x.rows.length > 0);
  const sun = f.p.Sun.s, up = f.asc?.s, love = wear(f.p.Venus.s), low = (x: string) => x.replace(/^./, (c) => c.toLowerCase());
  const tip = (k: string, x: string) => say(`sky.step.${k}`, { x: low(x) });
  const most = couture ? (up ? sr("wear", { cut: low(rise(`${up}.cut`)), day: low(rise(`${up}.day`)) }) : say("sky.mostWear", { x: love.silText })) : up ? `${book(`p.${sun}.${up}.t`)}. ${book(`p.${sun}.${up}.x`)}` : say("sky.noAsc");
  const none = el.find(([, n]) => n === 0)?.[0], steps = couture ? (up ? [rise(`${up}.first`), rise(`${up}.entry`), rise(`${up}.trap`)] : [love.quote]) : [tip("mars", mars(`${f.p.Mars.s}.cool`)), tip("moon", moon(`${f.p.Moon.s}.storm`)), ...(up ? [tip("door", rise(`${up}.entry`))] : []), ...(none && !up ? [lore("balance", `${none}.none`)] : [])];
  return {
    about: "sky", couture, subject: `${say("sky.name")}: ${main.map((m) => `${m.label} ${m.title}`).join(", ")}`,
    open: say(up ? "sky.open3" : "sky.open2", { sun: signs[sun], moon: signs[f.p.Moon.s], asc: up ? signs[up] : "", venus: signs[f.p.Venus.s] }) + (up ? "" : ` ${say("sky.noTime")}`), master: couture ? love.quote : null, main, sections, most, steps,
  };
}
