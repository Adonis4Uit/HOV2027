"use client";
// N88: the cards and the person. E38 the Card of life and of the soul («lifeCards»), E42 the cards at home in her sky («homeCards»), E48 the card that keeps coming back («followCard»).
import type { AnyBody } from "@hov/astro/cycles";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { TEN, useChart } from "@/components/cycles/chart";
import { PlanetDot } from "@/components/cycles/HousesRing";
import { GOLD_BTN, H2, lineOf, Night, useBorn } from "@/components/cycles/kit";
import { Icon } from "@/components/icons/Icon";
import { Kept, MiniCard } from "@/components/mine/kit";
import { useFullDeck } from "@/components/tarot/useFullDeck";
import { useFeature } from "@/components/ui/SiteUi";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import type { YouTexts } from "@/lib/brain/tarot-you";
import { cn } from "@/lib/cn";
import { ARCANUM_SKY } from "@/lib/decks";
import { minorSky, SUITS } from "@/lib/minor";
import { useDrawn } from "@/lib/my-drawn";
import { pickLang } from "@/lib/tarot";

/** Day, month and year added together, then the digits, until the number fits the 22 cards; the soul goes on down to one digit. */
export function lifeAndSoul(date: string): { sum: number; steps: number[]; life: number; soul: number } {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number], sum = y + m + d, add = (n: number) => String(n).split("").reduce((a, x) => a + Number(x), 0), steps: number[] = [];
  let life = add(sum); steps.push(life); while (life > 22) { life = add(life); steps.push(life); }
  let soul = life; while (soul > 9) soul = add(soul);
  return { sum, steps, life, soul };
}
type Planet = Exclude<AnyBody, "NorthNode">;
/** Where every planet of the cards is in its own sign, exalted, or least at ease (the seven of the old tradition). */
const OWN: Record<string, Sign[]> = { sun: ["leo"], moon: ["cancer"], mercury: ["gemini", "virgo"], venus: ["taurus", "libra"], mars: ["aries", "scorpio"], jupiter: ["sagittarius", "pisces"], saturn: ["capricorn", "aquarius"] };
const HIGH: Record<string, Sign> = { sun: "aries", moon: "taurus", mercury: "virgo", venus: "pisces", mars: "capricorn", jupiter: "cancer", saturn: "libra" };
const opp = (s: Sign) => SIGNS[(SIGNS.indexOf(s) + 6) % 12]!;
/** The three slow planets and the cards the moderns gave them. */
const SLOW = [{ n: 22, p: "uranus" }, { n: 12, p: "neptune" }, { n: 20, p: "pluto" }];
const cap = (p: string) => (p[0]!.toUpperCase() + p.slice(1)) as Planet;
/** The card 2–10 that holds the ten degrees where a point of the sky falls. */
function decanCard(lon: number) {
  const sign = SIGNS[Math.floor(lon / 30) % 12]!, from = Math.floor((lon % 30) / 10) * 10;
  for (const [i, s] of SUITS.entries()) for (let r = 2; r <= 10; r++) { const k = minorSky(s, r); if (k && k.sign === sign && k.from === from) return 23 + i * 14 + r - 1; }
  return 0;
}

export function YouCards({ texts, signs, app }: { texts: YouTexts; signs: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("YouCards"), tk = useTranslations("Skies"), fmt = useFormatter(), lang = pickLang(useLocale()), { arcanum, load } = useFullDeck(lang), line = lineOf(app);
  const lifeOn = useFeature("lifeCards"), homeOn = useFeature("homeCards"), b = useBorn(), c = useChart(homeOn ? b.born : null), dr = useDrawn(), [all, setAll] = useState(false);
  useEffect(() => { void load(); }, [load]);
  const two = b.born ? lifeAndSoul(b.born.date) : null, same = !!two && two.life === two.soul, name = (n: number) => arcanum(n).title[lang], old = (n: number) => arcanum(n).name[lang], card = (n: number) => (app ? "/hovapp/library" : `/tarot/${n}`);
  const at = (p: string) => (c ? SIGNS[Math.floor(c.lon[cap(p) as AnyBody] / 30) % 12]! : null), asc = c?.asc != null ? SIGNS[Math.floor(c.asc / 30) % 12]! : null;
  const home = useMemo(() => {
    if (!c) return null;
    const sign = (x: number) => SIGNS[Math.floor(x / 30) % 12]!, up = c.asc != null ? sign(c.asc) : null;
    return Array.from({ length: 22 }, (_, i) => i + 1).flatMap((n) => { const s = ARCANUM_SKY[n]?.sign; if (!s) return []; const who = TEN.filter((x) => sign(c.lon[x]) === s), a = up === s; return who.length || a ? [{ n, who, asc: a, w: who.reduce((k, x) => k + (x === "Sun" || x === "Moon" ? 3 : ["Uranus", "Neptune", "Pluto"].includes(x) ? 1 : 2), a ? 3 : 0) }] : []; }).sort((x, y) => y.w - x.w);
  }, [c]);
  const minors = c ? ([["Sun", c.lon.Sun], ["Moon", c.lon.Moon], ["Venus", c.lon.Venus], ...(c.asc != null ? [["Asc", c.asc] as const] : [])] as const).map(([k, x]) => ({ k, n: decanCard(((x % 360) + 360) % 360) })).filter((x) => x.n) : [];
  // The seven planets of the old tradition by how they stand in her sky, then the three slow ones.
  const how = (p: string) => { const x = at(p)!; return OWN[p]!.includes(x) ? "own" : HIGH[p] === x ? "high" : OWN[p]!.some((o) => opp(o) === x) || opp(HIGH[p]!) === x ? "hard" : "guest"; };
  const rows = Array.from({ length: 22 }, (_, i) => i + 1), stand = c ? (["own", "high", "guest", "hard"] as const).map((k) => ({ k, text: texts.home[k], cards: rows.filter((n) => ARCANUM_SKY[n]?.planet && how(ARCANUM_SKY[n]!.planet!) === k).map((n) => ({ n, p: ARCANUM_SKY[n]!.planet! })) })).filter((x) => x.cards.length) : [];
  return (
    <div className="space-y-20 md:space-y-28">
      <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#4a2036"
        art={two && lifeOn
          ? <div className="mx-auto flex w-full max-w-[460px] items-end justify-center gap-5 sm:gap-7">{(same ? [two.life] : [two.life, two.soul]).map((n, i) => <Link key={i} href={card(n)} className={cn("group block min-w-0", same ? "w-[58%]" : i ? "w-[42%]" : "w-[52%]")}><MiniCard c={{ n }} sizes="260px" alt={false} className="hov-rise transition-transform duration-500 group-hover:-translate-y-1.5" /><span className="mt-3 block text-[15.5px] text-[#E8CB8F]">{t(same ? "both" : i ? "soul" : "life")}</span><span className="block font-display text-[1.35rem] leading-tight">{name(n)}</span><span className="block text-[15.5px] text-white/65">{old(n)}</span></Link>)}</div>
          : <div aria-hidden className="mx-auto hidden w-full max-w-[400px] justify-center lg:flex">{[19, 1, 17].map((n, i) => <span key={n} className={cn("block w-[40%]", i > 0 && "-ml-[9%]")} style={{ transform: `rotate(${(i - 1) * 8}deg) translateY(${Math.abs(i - 1) * 14}px)` }}><MiniCard c={{ n }} sizes="170px" alt={false} /></span>)}</div>}>
        {two && lifeOn ? <>
          <p className="mt-4 font-display text-[clamp(2.1rem,6vw,3.6rem)] leading-[1] text-balance">{same ? name(two.life) : t("pair", { a: name(two.life), b: name(two.soul) })}</p>
          <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-white/90">{texts.two[same ? String(two.life) : `${two.life}-${two.soul}`]}</p>
          <p className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-white/65">{t("how", { sum: two.sum, steps: two.steps.join(", "), life: two.life })}{!same && ` ${t("how2", { soul: two.soul })}`}</p>
        </> : undefined}
      </Night>

      {homeOn && <section id="home" className="scroll-mt-32">
        <h2 className={H2}>{t("homeT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t(home ? "homeX" : "homeAsk")}</p>
        {home && home.length > 0 && <>
          <ol className="mt-9 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">{home.slice(0, all ? undefined : 6).map(({ n, who, asc: up }) => { const s = ARCANUM_SKY[n]!.sign as Sign; return (
            <li key={n} className="grid grid-cols-[92px_minmax(0,1fr)] gap-5 sm:grid-cols-[104px_minmax(0,1fr)]"><Link href={card(n)} aria-label={name(n)}><MiniCard c={{ n }} sizes="110px" alt={false} /></Link>
              <div className="min-w-0"><h3 className="font-display text-[1.45rem] leading-tight">{name(n)}</h3><p className="text-[15.5px] opacity-70">{old(n)}</p><p className="mt-1 flex items-center gap-2 text-[16px] text-gold"><SignGlyph sign={s} className="h-4 w-4" />{signs[s]}</p>
                <p className="mt-2 text-[16.5px] leading-relaxed">{[who.length ? texts.home.sign.replace("{b}", fmt.list(who.map((x) => tk(`planet.${x}`)), { type: "conjunction" })) : "", up ? texts.home.asc : ""].filter(Boolean).join(" ")}</p></div></li>); })}</ol>
          {home.length > 6 && !all && <button type="button" onClick={() => setAll(true)} className={cn("mt-8 inline-flex min-h-12 items-center rounded-full border px-6 text-[16.5px] hover:border-gold", line)}>{t("more", { n: home.length })}</button>}
          {minors.length > 0 && <div className="mt-14"><h3 className="font-display text-[clamp(1.7rem,4vw,2.3rem)] leading-tight">{t("decT")}</h3><p className="mt-2 max-w-2xl text-[17px] leading-relaxed opacity-85">{t("decX")}</p>
            <ul className="mt-7 grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4">{minors.map(({ k, n }) => { const a = arcanum(n); return <li key={k} className="min-w-0"><MiniCard c={{ n }} sizes="(min-width: 1024px) 220px, 44vw" alt={false} /><p className="mt-3 text-[15.5px] text-gold">{k === "Asc" ? t("asc") : tk(`planet.${k}`)}</p><p className="font-display text-[1.35rem] leading-tight">{a.title[lang]}</p><p className="mt-1 text-[15.5px] leading-snug opacity-80">{a.keywords[lang].join(", ")}</p></li>; })}</ul></div>}
        </>}
        <div className="mt-14"><h3 className="font-display text-[clamp(1.7rem,4vw,2.3rem)] leading-tight">{t("skyT")}</h3><p className="mt-2 max-w-2xl text-[17px] leading-relaxed opacity-85">{t("skyX")}</p>
          {c ? <div className={cn("mt-8 border-b", line)}>{[...stand, { k: "slow" as const, text: t("st.slowX"), cards: SLOW }].map((g) => <section key={g.k} className={cn("grid gap-x-12 gap-y-6 border-t py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]", line)}><div><h4 className="font-display text-[1.55rem] leading-tight">{t(`st.${g.k}`)}</h4><p className="mt-2 max-w-md text-[16.5px] leading-relaxed opacity-85">{g.text}</p></div>
            <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2">{g.cards.map(({ n, p }) => <li key={n} className="grid grid-cols-[60px_minmax(0,1fr)] items-center gap-4"><MiniCard c={{ n }} sizes="64px" alt={false} className="rounded-[5px]" /><div className="min-w-0"><p className="font-display text-[1.3rem] leading-tight">{name(n)}</p><p className="text-[15.5px] opacity-70">{old(n)}</p><p className="mt-1.5 flex flex-wrap items-center gap-2 text-[16px]"><PlanetDot body={cap(p) as AnyBody} className="h-6 w-6 text-[12px]" />{tk(`planet.${cap(p) as "Sun"}`)} {t("inSign", { sign: signs[at(p)!] })}</p></div></li>)}</ul></section>)}</div>
          : <ul className={cn("mt-6 grid gap-x-14 border-b md:grid-cols-2", line)}>{rows.map((n) => { const x = ARCANUM_SKY[n]!, p = x.planet ? cap(x.planet) : null; return (
            <li key={n} className={cn("grid grid-cols-[56px_minmax(0,1fr)] items-center gap-4 border-t py-4", line)}><MiniCard c={{ n }} sizes="60px" alt={false} className="rounded-[5px]" /><div className="min-w-0"><p className="font-display text-[1.3rem] leading-tight">{name(n)}</p><p className="text-[15.5px] opacity-70">{old(n)}</p><p className="mt-1 flex flex-wrap items-center gap-2 text-[16px]">{p ? <PlanetDot body={p as AnyBody} className="h-6 w-6 text-[12px]" /> : x.sign ? <SignGlyph sign={x.sign as Sign} className="h-5 w-5 text-gold" /> : null}{p ? tk(`planet.${p as "Sun"}`) : x.sign ? signs[x.sign as Sign] : t(`el.${x.element as "air"}`)}</p></div></li>); })}</ul>}
        </div>
        {c && asc === null && <button type="button" onClick={() => { b.setEdit(true); window.scrollTo({ top: 0, behavior: "smooth" }); }} className={cn(GOLD_BTN, "mt-8")}>{tk("addTime")}</button>}
      </section>}

      {dr.on && <section id="follow" className="scroll-mt-32">
        <h2 className={H2}>{t("followT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("followX")}</p>
        {!dr.ready ? null : dr.found.length ? <div className="mt-9 space-y-6">{dr.found.slice(0, 3).map(({ n, days }) => { const w = n <= 22 ? texts.follow[n]! : texts.suit[SUITS[Math.floor((n - 23) / 14)]!]!; return (
          <article key={n} className="grid items-center gap-x-12 gap-y-7 rounded-[26px] bg-[#21101c] p-6 text-[#F3E9DD] sm:p-10 md:grid-cols-[minmax(0,240px)_minmax(0,1fr)]"><MiniCard c={{ n }} sizes="240px" alt={false} className="mx-auto max-w-[210px] md:max-w-none" />
            <div className="min-w-0"><p className="text-[16px] text-[#E8CB8F]">{t("times", { n: days.length })}</p><h3 className="mt-1 font-display text-[clamp(1.9rem,5vw,3rem)] leading-[1.02]">{name(n)}</h3><p className="mt-5 text-[19px] leading-relaxed">{w[0]}</p><p className="mt-3 text-[17.5px] leading-relaxed text-white/85">{w[1]}</p>
              <p className="mt-5 text-[15.5px] text-white/65">{t("on", { days: fmt.list([...new Set(days)].slice(-5).map((d) => fmt.dateTime(new Date(`${d}T12:00:00Z`), { day: "numeric", month: "long" })), { type: "conjunction" }) })}</p>
              <Link href={app ? "/hovapp/oracle#tarot" : "/tarot#room"} className={cn(GOLD_BTN, "mt-6")}>{t("askIt")}<Icon name="arrow" className="h-4 w-4" /></Link></div></article>); })}</div>
          : <p className={cn("mt-7 rounded-[22px] border p-6 text-[17px] leading-relaxed", line)}>{t(dr.may ? "none" : "noneOff")}</p>}
        {dr.list.length > 0 && <div className="mt-5 flex flex-wrap items-center gap-x-7"><Kept signed={dr.signed} where={dr.where} app={app} here={app ? "/hovapp/you" : "/tarot/you"} /><button type="button" onClick={() => void dr.forget()} className="min-h-12 text-[15.5px] underline underline-offset-[6px] opacity-75 hover:text-gold">{t("forget")}</button></div>}
      </section>}
    </div>
  );
}
