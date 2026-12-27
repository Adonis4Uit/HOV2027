"use client";
// N57: what the visitor's own sky says about the pair Sun × Ascendant: the form on the first page, and «your sky» inside the page of a pair.
import { RULER_OF, SIGNS, type Sign, toZodiac } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { BornForm, GOLD_BTN, H2, Night, Rows, useBorn } from "@/components/cycles/kit";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { type Born, bornAt, placeOf } from "@/lib/born";
import { cn } from "@/lib/cn";
import { balance, decanSign, pairSlug } from "@/lib/sun-rising";

type Pos = { sign: Sign; degree: number };
type Sky = { sun: Pos; moon: Pos; mercury: Pos; venus: Pos; mars: Pos; rising: Pos | null; guide: Pos | null };
export const homeOf = (app?: boolean) => (app ? "/hovapp/sun-rising" : "/astrology/sun-rising");

export function useSky(born: Born | null) {
  const [sky, setSky] = useState<Sky | null>(null);
  useEffect(() => {
    if (!born) return setSky(null);
    let off = false;
    void (async () => {
      const [{ ascendant, eclipticLongitude }, place] = await Promise.all([import("@hov/astro"), born.time && born.city ? placeOf(born.city.id) : null]);
      if (off) return;
      const at = bornAt(born), of = (b: "Sun" | "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn"): Pos => { const z = toZodiac(eclipticLongitude(b, at)); return { sign: z.sign, degree: z.degree }; };
      const a = place ? toZodiac(ascendant(at, place.latitude, place.longitude)) : null;
      setSky({ sun: of("Sun"), moon: of("Moon"), mercury: of("Mercury"), venus: of("Venus"), mars: of("Mars"), rising: a && { sign: a.sign, degree: a.degree }, guide: a && of(RULER_OF[a.sign]) });
    })();
    return () => { off = true; };
  }, [born]);
  return sky;
}

type Names = Record<Sign, string>;
/** The dark opening of /astrology/sun-rising. */
export function FindPair({ signs, titles, app }: { signs: Names; titles: Record<string, string>; app?: boolean }) {
  const t = useTranslations("SunRising"), b = useBorn(), sky = useSky(b.born), a = sky?.rising;
  return (
    <Night pic="rising" b={b} title={t("title")} lead={t("lead")} button={t("go")}>
      {!sky ? undefined : a ? (
        <div className="mt-4">
          <p className="flex items-center gap-4 text-[#E8CB8F]"><SignGlyph sign={sky.sun.sign} variant="line" className="h-10 w-10" /><span aria-hidden className="text-2xl opacity-60">×</span><SignGlyph sign={a.sign} variant="line" className="h-10 w-10" /></p>
          <p className="mt-5 max-w-3xl font-display text-[clamp(2.5rem,8vw,4.6rem)] leading-[0.97] text-balance">{titles[pairSlug(sky.sun.sign, a.sign)]}</p>
          <p className="mt-4 text-[clamp(1.1rem,3vw,1.35rem)] text-white/85">{t("pair", { sun: signs[sky.sun.sign], rising: signs[a.sign] })}</p>
          <Link href={`${homeOf(app)}/${pairSlug(sky.sun.sign, a.sign)}`} className={cn(GOLD_BTN, "mt-8")}>{t("read")}<Icon name="arrow" className="h-4 w-4" /></Link>
        </div>
      ) : (
        <div className="mt-4">
          <p className="max-w-3xl font-display text-[clamp(2.2rem,7vw,4rem)] leading-[1] text-balance">{t("noTime", { sun: signs[sky.sun.sign] })}</p>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-white/80">{t("noTimeX")}</p>
          <div className="mt-7 flex flex-wrap gap-3"><button type="button" onClick={() => b.setEdit(true)} className={GOLD_BTN}>{t("addTime")}</button><a href={`#sun-${sky.sun.sign}`} className="inline-flex min-h-14 items-center rounded-full border border-white/30 px-7 text-[17px] transition-colors hover:border-[#C9A46A]">{t("chooseBelow")}</a></div>
        </div>
      )}
    </Night>
  );
}

/** «Your sky», under the portrait of a pair: the degree and the decan of the Sun, who wins, the Moon, Venus, the guide of the Ascendant. */
export function YourSky({ sun, rising, signs, signsIn, app }: { sun: Sign; rising: Sign; signs: Names; signsIn: Names; app?: boolean }) {
  const t = useTranslations("SunRising"), tg = useTranslations("ChartRuler"), tb = useTranslations("Born"), b = useBorn(), sky = useSky(b.born), a = sky?.rising ?? null, mine = Boolean(sky && a && sky.sun.sign === sun && a.sign === rising), venusOn = useFeature("chartRuler");
  const box = "rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#3a1230_0%,#160d14_60%)] p-6 text-[#F3E9DD] sm:p-10 lg:p-12", change = <button type="button" onClick={() => b.setEdit(true)} className="mt-6 inline-flex min-h-12 items-center text-[16px] text-[#E8CB8F] underline underline-offset-[6px]">{tb("change")}</button>;
  if (!sky || !a) return <section className={box}><h2 className={H2}>{t("yoursAsk")}</h2><p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-white/80">{t(sky ? "noTimeX" : "yoursAskX")}</p><BornForm b={b} button={t("go")} /></section>;
  if (!mine) return (
    <section className={box}>
      <h2 className={H2}>{t("other")}</h2><p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-white/80">{t("otherX", { pair: t("pair", { sun: signs[sky.sun.sign], rising: signs[a.sign] }) })}</p>
      <Link href={`${homeOf(app)}/${pairSlug(sky.sun.sign, a.sign)}`} className={cn(GOLD_BTN, "mt-7")}>{t("goMine")}<Icon name="arrow" className="h-4 w-4" /></Link>
      {b.edit ? <BornForm b={b} button={t("go")} /> : <div>{change}</div>}
    </section>
  );
  const dec = Math.min(2, Math.floor(sky.sun.degree / 10)), part = sky.sun.degree < 10 ? "start" : sky.sun.degree < 20 ? "middle" : "end", who = balance(sun, rising, [sky.sun, sky.moon, sky.mercury, sky.venus, sky.mars].map((x) => x.sign)), guide = RULER_OF[rising];
  const edge = a.degree < 2 ? -1 : a.degree >= 28 ? 1 : 0, near = edge ? SIGNS[(SIGNS.indexOf(rising) + edge + 12) % 12]! : null, inn = (x: Sign) => signsIn[x];
  const rows: [React.ReactNode, React.ReactNode][] = [
    [t("row.sun", { n: Math.floor(sky.sun.degree), sign: signs[sun] }), <>{t(`part.${part}`)} {t("decIs", { n: dec + 1, who: t(`dec.${RULER_OF[decanSign(sun, dec)]}` as "dec.Sun") })}</>],
    [t("row.who"), t(`who.${who.who}`, { n: who.n })],
    [t("row.moon", { sign: inn(sky.moon.sign) }), <>{t(`moon.${sky.moon.sign}`)}{guide === "Moon" ? ` ${t("moonGuide")}` : ""}</>],
    [t("row.venus", { sign: inn(sky.venus.sign) }), <>{t(`venus.${sky.venus.sign}`)} <Link href={app ? `/hovapp/venus/${sky.venus.sign}` : `/venus/${sky.venus.sign}`} className="text-[#E8CB8F] underline underline-offset-4">{t("venusMore")}</Link></>],
    ...(guide !== "Moon" && sky.guide ? [[t("row.guide", { body: t(`body.${guide}` as "body.Sun"), sign: inn(sky.guide.sign) }), <>{tg(`who.${guide}` as "who.Sun")}{venusOn && <> <Link href={app ? "/hovapp/ruler" : "/astrology/ruler"} className="text-[#E8CB8F] underline underline-offset-4">{t("guideMore")}</Link></>}</>] as [React.ReactNode, React.ReactNode]] : []),
    ...(near ? [[t("row.edge", { n: Math.floor(a.degree) }), <>{t("edge", { sign: signs[near] })} <Link href={`${homeOf(app)}/${pairSlug(sun, near)}`} className="text-[#E8CB8F] underline underline-offset-4">{t("pair", { sun: signs[sun], rising: signs[near] })}</Link></>] as [React.ReactNode, React.ReactNode]] : []),
  ];
  return <section className={box}><h2 className={H2}>{t("yours")}</h2><p className="mt-4 mb-8 max-w-2xl text-[17px] leading-relaxed text-white/80">{t("yoursX")}</p><Rows app rows={rows} />{b.edit ? <BornForm b={b} button={t("go")} /> : change}</section>;
}

/** The twelve Suns, each with its twelve Ascendants. */
export function AllPairs({ signs, titles, app, first = "aries" }: { signs: Names; titles: Record<string, string>; app?: boolean; first?: Sign }) {
  const t = useTranslations("SunRising"), b = useBorn(), sky = useSky(b.born), [sun, setSun] = useState<Sign | null>(null), now = sun ?? sky?.sun.sign ?? first, line = app ? "border-white/15" : "border-hairline";
  // «Choose below» jumps to #sun-<sign>.
  return (
    <section>
      <h2 className={H2}>{t("allT")}</h2><p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("allX")}</p>
      <div className="@container mt-8"><div role="tablist" aria-label={t("sunIs")} className="grid grid-cols-4 gap-2 @lg:grid-cols-6 @min-[1040px]:grid-cols-12">{SIGNS.map((x) => <button key={x} type="button" role="tab" id={`sun-${x}`} aria-selected={x === now} aria-controls={`pairs-${x}`} onClick={() => setSun(x)} className={cn("flex min-h-[5.25rem] scroll-mt-32 flex-col items-center justify-center gap-2 rounded-2xl border px-1 text-[13.5px] leading-tight transition-colors", x === now ? "border-gold bg-gold/12 text-gold" : `${line} hover:border-gold`)}><SignGlyph sign={x} variant="line" className="h-7 w-7" /><span className="max-w-full truncate">{signs[x]}</span></button>)}</div></div>
      {SIGNS.map((x) => (
        <div key={x} id={`pairs-${x}`} role="tabpanel" aria-labelledby={`sun-${x}`} hidden={x !== now} className="mt-8">
          <p className="text-[16px] text-gold">{t("sunWith", { sign: signs[x] })}</p>
          <ul className={cn("mt-3 grid border-b md:grid-cols-2 md:gap-x-12", line)}>{SIGNS.map((r) => <li key={r} className={cn("border-t", line)}><Link href={`${homeOf(app)}/${pairSlug(x, r)}`} className="group flex min-h-[4.5rem] items-center gap-4 py-3"><SignGlyph sign={r} variant="line" className="h-6 w-6 shrink-0 text-gold" /><span className="min-w-0 flex-1"><span className="block text-[15px] opacity-70">{t("risingIs", { sign: signs[r] })}</span><span className="block font-display text-[clamp(1.25rem,4vw,1.5rem)] leading-tight transition-colors group-hover:text-gold">{titles[pairSlug(x, r)]}</span></span><Icon name="arrow" className="h-4 w-4 shrink-0 opacity-50 transition-transform group-hover:translate-x-1" /></Link></li>)}</ul>
        </div>
      ))}
    </section>
  );
}

/** One line towards the visitor's own pair, for the pages that already know the birth date (Portrait, Calculator). */
export function PairLink({ sun, rising, app, className }: { sun: Sign; rising: Sign; app?: boolean; className?: string }) {
  const t = useTranslations("SunRising"), ts = useTranslations("Signs"), on = useFeature("sunRising");
  if (!on) return null;
  return (
    <Link href={`${homeOf(app)}/${pairSlug(sun, rising)}`} className={cn("group flex items-center gap-4 rounded-[20px] border border-gold/45 p-4 transition-colors hover:border-gold sm:gap-5 sm:p-5", className)}>
      <span className="flex shrink-0 items-center gap-2 text-gold"><SignGlyph sign={sun} variant="line" className="h-7 w-7" /><SignGlyph sign={rising} variant="line" className="h-7 w-7" /></span>
      <span className="min-w-0 flex-1"><span className="block font-display text-[clamp(1.2rem,4vw,1.5rem)] leading-tight">{t("pair", { sun: ts(sun), rising: ts(rising) })}</span><span className="mt-1 block text-[15px] leading-snug opacity-75">{t("linkX")}</span></span>
      <Icon name="arrow" className="h-4 w-4 shrink-0 text-gold transition-transform group-hover:translate-x-1" />
    </Link>
  );
}
