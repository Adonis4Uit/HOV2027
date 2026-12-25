"use client";
// HOV APP › The sky (22/12): the live pieces of the sky in one room, one at a time so that the phone stays light. Everything is worked
// out on the phone, so it also works without internet (only the real maps of the planets need it).
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { SIGNS, type Element, type Sign } from "@hov/astro/zodiac";
import { eclipticLongitude, moonPhase } from "@hov/astro";
import { ElementSpheres } from "@/components/astrology/ElementSpheres";
import { HouseRooms } from "@/components/astrology/HouseRooms";
import { SignMemory } from "@/components/astrology/SignMemory";
import { PlanetBoard } from "@/components/astrology/PlanetBoard";
import { AstralClock } from "@/components/sky/AstralClock";
import { RetroLoop } from "@/components/sky/RetroLoop";
import { SeasonOrbit } from "@/components/sky/SeasonOrbit";
import { SkyDomeButton } from "@/components/sky/SkyDome";
import { VenusStar } from "@/components/sky/VenusStar";
import { VoidMoon } from "@/components/cycles/VoidMoon";
import { useFeature } from "@/components/ui/SiteUi";
import { StainedChart } from "@/components/astrology/StainedChart";
import { Kaleidoscope } from "@/components/venus/Kaleidoscope";
import { Constellation } from "@/components/venus/Constellation";
import { cn } from "@/lib/cn";
import { HOUSES, naturalSign, signOfHouse, visitors } from "@/lib/houses";
import { BODY, COLOURS, GLYPH, PLANETS, RULES, type PlanetSlug } from "@/lib/planets";
import { PALETTES } from "@/lib/style";
import { venusStarYear } from "@/lib/venus-star";
import { SiteLink } from "./SiteLink";
import { useMyChart } from "./useMyChart";

const TABS = ["clock", "venus", "mine", "stars", "glass", "seasons", "retro", "game"] as const;
type Tab = (typeof TABS)[number];
type Full = { elementScores?: Record<Element, number>; ascendant?: { sign: Sign } | null } & Partial<Record<PlanetSlug, { sign: Sign }>>;

export function AppSky() {
  const t = useTranslations("AppSky");
  const ts = useTranslations("Signs");
  const tin = useTranslations("SignsIn");
  const tb = useTranslations("Astrology.bodies");
  const th = useTranslations("Houses");
  const tr = useTranslations("HouseRooms");
  const tc = useTranslations("Constellation");
  const te = useTranslations("Calculator.elements");
  const board = useTranslations("Scenes2.board");
  const glass = useFeature("kaleidoscope"), memory = useFeature("signMemory"), window3d = useFeature("stainedChart");
  const clock = useFeature("astralClock"), dome = useFeature("skyDome"), venusStar = useFeature("venusStar"), balls = useFeature("elementSpheres"), roomsOn = useFeature("houseRooms"), stars = useFeature("constellation"), seasons = useFeature("seasonOrbit"), retro = useFeature("retroLoop"), boardOn = useFeature("planetBoard");
  // A tab with nothing switched on in it is not shown.
  const has: Record<Tab, boolean> = { clock: clock || dome, venus: venusStar, mine: window3d || balls || roomsOn, stars, glass, seasons, retro, game: boardOn || memory };
  const tabs = TABS.filter((k) => has[k]);
  const { chart, ready } = useMyChart();
  const [picked, setTab] = useState<Tab>("clock"), tab = has[picked] ? picked : (tabs[0] ?? "clock");
  // The sky is read on the phone after the page opens: the saved page may be days old.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); }, []);
  const signs = Object.fromEntries(SIGNS.map((s) => [s, ts(s)])), signsIn = Object.fromEntries(SIGNS.map((s) => [s, tin(s)]));
  const mine = chart as unknown as Full | null, asc = mine?.ascendant?.sign ?? null;
  const year = useMemo(() => (now && tab === "venus" ? venusStarYear(now) : null), [now, tab]);
  const who = (l: PlanetSlug[]) => l.map((p) => ({ glyph: GLYPH[p], name: tb(BODY[p] as "Sun"), colour: COLOURS[p][p === "saturn" ? 1 : 0] }));
  const from = asc ?? mine?.sun?.sign ?? null;
  const rooms = tab === "mine" ? HOUSES.map((n) => { const s = from ? signOfHouse(from, n) : naturalSign(n); return { n, name: th(`h.${n}.name` as "h.1.name"), tag: th(`h.${n}.tag` as "h.1.tag"), sign: signs[s] ?? s, colour: PALETTES[s][1], mine: asc ? who(PLANETS.filter((p) => mine?.[p]?.sign === s)) : [], now: who(visitors(s).map((x) => x.slug)) }; }) : [];
  const star = mine?.venus?.sign ?? "libra";
  return (
    <div data-sign-wait={ready ? undefined : ""} className="space-y-5">
      <div role="tablist" aria-label={t("title")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {tabs.map((k) => <button key={k} type="button" role="tab" aria-selected={k === tab} onClick={() => setTab(k)} className={cn("min-h-11 shrink-0 rounded-full border px-4 text-[14px] transition-colors", k === tab ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)] text-[#120C10]" : "border-white/20")}>{t(`tab.${k}`)}</button>)}
      </div>
      <div role="tabpanel" key={tab} className="space-y-5">
        {tab === "clock" && now && <>{clock && <AstralClock signsIn={signsIn} first={{ sun: eclipticLongitude("Sun", now), moon: eclipticLongitude("Moon", now), angle: moonPhase(now).angle }} />}{dome && <SkyDomeButton signs={signs} className="flex min-h-14 w-full items-center justify-center rounded-2xl border border-[color:var(--app-gold)]/60 bg-[color:var(--app-gold)]/10 px-5 text-[15px]" />}</>}
        {tab === "venus" && venusStar && now && year && <VenusStar year={year} from={now.toISOString()} />}
        {tab === "mine" && <>
          {window3d && <StainedChart />}
          {balls && (mine?.elementScores ? <ElementSpheres scores={mine.elementScores} names={{ fire: te("fire"), earth: te("earth"), air: te("air"), water: te("water") }} label={t("elements")} /> : <p className="rounded-2xl border border-white/15 p-5 text-[15px] leading-relaxed">{t("noBirth")}</p>)}
          {roomsOn && <HouseRooms key={from ?? "none"} rooms={rooms} link={false} labels={{ title: tr("title"), lead: tr("lead"), hint: tr("hint"), mine: tr("mine"), now: tr("now"), house: tr("house"), empty: tr("empty"), open: tr("open") }} />}
        </>}
        {tab === "stars" && stars && <Constellation sign={star} name={signs[star] ?? star} labels={{ kicker: tc("kicker"), title: tc("title", { sign: signs[star] ?? star }), lead: tc("lead"), draw: tc("draw"), again: tc("again"), done: tc("done"), count: tc("count") }} />}
        {tab === "glass" && glass && <Kaleidoscope app sign={star} name={signs[star] ?? star} />}
        {tab === "seasons" && seasons && now && <SeasonOrbit start={now.toISOString()} signs={signs} signsIn={signsIn} colours={SIGNS.map((s) => PALETTES[s][1])} />}
        {tab === "retro" && retro && <RetroLoop />}
        {tab === "game" && boardOn && <PlanetBoard pawns={PLANETS.map((p) => ({ slug: p, name: tb(BODY[p] as "Sun"), glyph: GLYPH[p], colour: COLOURS[p][p === "saturn" ? 1 : 0], homes: RULES[p] }))} signs={signs} labels={{ title: board("title"), lead: board("lead"), pick: board("pick"), put: board("put"), wrong: board.raw("wrong") as string, right: board.raw("right") as string, done: board.raw("done") as string, again: board("again"), moves: board("moves") }} />}
        {tab === "game" && memory && <div className="border-t border-white/10 pt-8"><SignMemory /></div>}
      </div>
      <VoidMoon app signsIn={signsIn as Record<Sign, string>} />
      <div className="grid gap-2 sm:grid-cols-2">
        <SiteLink href="/account/sky" className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-white/15 px-5 text-[15px]">{t("overTime")} <span aria-hidden>→</span></SiteLink>
        <SiteLink href="/astrology/together" className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-white/15 px-5 text-[15px]">{t("together")} <span aria-hidden>→</span></SiteLink>
      </div>
    </div>
  );
}
