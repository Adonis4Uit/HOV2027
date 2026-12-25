"use client";
// C18 (switch «marsAnger»): how the twelve Mars get angry, where their energy comes from, and a pair of comfortable shoes.
import type { Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Icon } from "@/components/icons/Icon";
import { PlanetGlobe } from "@/components/sky/PlanetGlobe";
import { Garment } from "@/components/venus/Garment";
import { SignRing, useNames } from "@/components/venus/rooms";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { COLOURS_OF } from "@/lib/planet-colours";
import { MARS_SHOES } from "@/lib/venus-rooms";
import { type InSignData, SkyLine, TwelveLines, useInSign, useSkyNow } from "./inSign";
import { H2, lineOf, Night } from "./kit";

const PARTS = ["anger", "energy", "cool", "near"] as const;
export function MarsIn({ signs, signsIn, app, fixed, pair }: InSignData & { /** The page «Venus and Mars together» is on. */ pair?: boolean }) {
  const t = useTranslations("MarsIn"), tp = useTranslations("Planets.globe"), { b, mine, pick, sign: s } = useInSign("Mars", "aries", fixed), now = useSkyNow("Mars"), n = useNames(), line = lineOf(app), shoe = MARS_SHOES[s];
  useEffect(() => { if (fixed) return; const q = new URLSearchParams(location.search).get("sign"); if (q && q in signs) pick(q as Sign); }, [fixed, pick, signs]);
  const globe = <PlanetGlobe planet="mars" colours={COLOURS_OF.Mars} phase={24} east className={cn("mx-auto", app ? "h-60 w-60" : "h-64 w-64 md:h-[24rem] md:w-[24rem]")} labels={{ zoomIn: tp("zoomIn"), zoomOut: tp("zoomOut"), hint: tp("hint") }} />;
  const head = <><p className="font-display text-[clamp(2.7rem,8.5vw,4.8rem)] leading-[0.95] text-balance">{t("of", { sign: signsIn[s] })}</p><p className="mt-5 max-w-xl text-[clamp(1.25rem,3.4vw,1.6rem)] leading-snug text-[#F3C9A8]">{t(`s.${s}.line`)}</p></>;
  return (
    <div className="space-y-14 md:space-y-20">
      <div>
        {fixed ? (
          <div className="grid items-center gap-8 overflow-hidden rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#5e1a12_0%,#170a0b_62%)] p-6 text-[#F3E9DD] sm:p-10 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:p-14"><div className="min-w-0"><h1 className="font-display text-[clamp(2.7rem,8.5vw,4.8rem)] leading-[0.95] text-balance">{t("of", { sign: signsIn[s] })}</h1><p className="mt-5 max-w-xl text-[clamp(1.25rem,3.4vw,1.6rem)] leading-snug text-[#F3C9A8]">{t(`s.${s}.line`)}</p><Link href="/astrology/mars" className="mt-7 inline-flex min-h-12 items-center gap-2.5 text-[16.5px] text-[#E8CB8F] underline underline-offset-[6px]">{t("go")}<Icon name="arrow" className="h-4 w-4" /></Link></div>{globe}</div>
        ) : <>
          <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#5e1a12" art={globe}>{mine && <div className="mt-4">{head}{s === mine && <p className="mt-4 text-[16px] text-white/70">{t("mine")}</p>}</div>}</Night>
          <div className="mt-4 rounded-[22px] bg-[#170a0b] p-3 sm:p-4"><SignRing now={s} pick={pick} names={signs} label={t("ring")} mine={mine} /></div>
        </>}
      </div>
      <section aria-live="polite" className="space-y-10">
        {!fixed && !mine && <div><h2 className={H2}>{t("of", { sign: signsIn[s] })}</h2><p className="mt-3 max-w-2xl text-[clamp(1.15rem,3vw,1.4rem)] leading-snug text-gold">{t(`s.${s}.line`)}</p></div>}
        <dl className="grid gap-x-14 md:grid-cols-2">{PARTS.map((k) => <div key={k} className={cn("border-t py-7", line)}><dt className="font-display text-[1.7rem] leading-tight">{t(`f.${k}`)}</dt><dd className="mt-2.5 text-[18px] leading-relaxed">{t(`s.${s}.${k}`)}</dd></div>)}</dl>
        <div className="grid items-center gap-6 rounded-[24px] bg-[#F4ECDF] p-6 text-[#2A1A20] sm:p-9 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] md:gap-14"><Garment key={s} p={shoe} className="mx-auto aspect-square w-full max-w-52" /><div className="min-w-0"><h3 className="font-display text-[clamp(1.8rem,5vw,2.6rem)] leading-[1.05]">{t("shoes")}</h3><p className="mt-1.5 text-[16px] text-[#8a5a2c]">{n.name(shoe)}, {n.cloth(shoe)}</p><p className="mt-4 max-w-xl text-[18px] leading-relaxed">{t(`s.${s}.shoes`)}</p></div></div>
        {pair && <Link href={`${app ? "/hovapp/venus-mars" : "/venus/mars"}?mars=${s}`} className="inline-flex min-h-12 items-center gap-2.5 text-[17px] text-gold underline underline-offset-[6px]">{t("venus")}<Icon name="arrow" className="h-4 w-4" /></Link>}
      </section>
      <SkyLine body="Mars" now={now} app={app} title={t("nowT")} text={(date) => t("now", { sign: signsIn[now!.sign], date })} extra={[now?.rx && t("nowRx"), now?.sign === mine && t("nowSame")].filter(Boolean).join(" ")} />
      <section><h2 className={H2}>{t("all")}</h2><div className="mt-7"><TwelveLines sign={s} app={app} pick={pick} href="/astrology/mars" name={(x) => t("of", { sign: signsIn[x] })} line={(x) => t(`s.${x}.line`)} /></div></section>
    </div>
  );
}
