"use client";
import type { Sign } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { bornAt, signAt } from "@/lib/born";
import { cn } from "@/lib/cn";
import { H2, lineOf, Night, useBorn } from "./kit";

const HAN = "鼠牛虎兔龍蛇馬羊猴雞狗豬", EL_COLOUR = ["#7FA36B", "#D9603F", "#C99A45", "#D9D5C8", "#5E7FA6"];
type C = { year: number; animal: number; element: number; yang: boolean; begins: string };
type Data = { me: C; before: Date | null; venus: Sign; rel: "same" | "gets" | "gives" | "rules" | "ruled"; vEl: number; now: C; next: Date };
/** Fire, earth, air and water of the west in the five phases: air is metal, the breath. */
const PHASE: Record<string, number> = { fire: 1, earth: 2, air: 3, water: 4 };
const EL = (s: Sign) => (["fire", "earth", "air", "water"] as const)[(["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"] as Sign[]).indexOf(s) % 4]!;

/** The seal: the character of the animal, carved in cinnabar. */
export function Seal({ n, className }: { n: number; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true"><defs><filter id="carve" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed={n + 3} /><feDisplacementMap in="SourceGraphic" scale="5" /></filter></defs>
      <g filter="url(#carve)"><rect x="12" y="12" width="176" height="176" rx="20" fill="#A92A1E" /><rect x="24" y="24" width="152" height="152" rx="11" fill="none" stroke="#FBEBD3" strokeWidth="4.5" /><text x="100" y="142" textAnchor="middle" fontSize="118" fill="#FBEBD3" fontFamily='"Songti SC","Noto Serif CJK SC","Noto Serif SC","SimSun","PMingLiU",serif'>{HAN[n]}</text></g></svg>
  );
}

/** Idea 23: the Chinese animal and element of the birth, with the birth Venus. */
export function Chinese({ signsIn, app }: { signsIn: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("Chinese"), fmt = useFormatter(), b = useBorn(), [d, setD] = useState<Data | null>(null), line = lineOf(app);
  useEffect(() => {
    if (!b.born) return setD(null);
    let off = false; const q = b.born;
    void import("@hov/astro/cycles").then(({ chineseNewYear, chineseSign, longitudeOf }) => {
      if (off) return;
      const me = chineseSign(q.date), civil = Number(q.date.slice(0, 4)), venus = signAt(longitudeOf("Venus", bornAt(q))), vEl = PHASE[EL(venus)]!, now = chineseSign(new Date().toISOString().slice(0, 10)), step = (vEl - me.element + 5) % 5;
      setD({ me, before: me.year < civil ? chineseNewYear(civil) : null, venus, vEl, rel: (["same", "gets", "ruled", "rules", "gives"] as const)[step]!, now, next: chineseNewYear(now.year + 1) });
    });
    return () => { off = true; };
  }, [b.born]);
  const an = (n: number, k: "name" | "who" | "style" | "piece") => t(`animals.a${n}.${k}` as "animals.a0.name"), el = (n: number, k: "name" | "colours" | "text") => t(`elements.e${n}.${k}` as "elements.e0.name"), day = (x: Date) => fmt.dateTime(x, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const m = d?.me, yearsOf = (n: number) => Array.from({ length: 7 }, (_, i) => 1948 + ((n - ((1948 - 4) % 12) + 12) % 12) + i * 12).filter((y) => y <= new Date().getFullYear() + 1).join(", ");
  return (
    <div className="space-y-20 md:space-y-28">
      <Night b={b} dateOnly title={t("title")} lead={t("lead")} button={t("go")} glow="#5a1510" art={<Seal n={m?.animal ?? 4} className="mx-auto w-[min(56vw,300px)] lg:w-full lg:max-w-[360px]" />}>
        {d && m && <>
          <p className="mt-4 font-display text-[clamp(3rem,10vw,5.6rem)] leading-[0.95]">{an(m.animal, "name")}</p>
          <p className="mt-4 text-[17.5px] text-[#E8CB8F]">{t("year", { year: m.year, element: el(m.element, "name"), animal: an(m.animal, "name") })}</p>
          <p className="mt-2 max-w-lg text-[16px] leading-relaxed text-white/75">{d.before ? t("before", { date: day(d.before), year: m.year }) : t("after", { date: day(new Date(m.begins)) })} {t(m.yang ? "yang" : "yin")}.</p>
          <p className="mt-6 max-w-lg font-display text-[clamp(1.35rem,3.4vw,1.75rem)] leading-snug">{an(m.animal, "who")}</p>
        </>}
      </Night>
      {d && m && <>
        <dl className="grid gap-x-14 md:grid-cols-2">
          {([[t("styleT"), an(m.animal, "style")], [t("pieceT"), an(m.animal, "piece")]] as const).map(([k, x]) => <div key={k} className={cn("border-t py-7", line)}><dt className="font-display text-2xl leading-tight">{k}</dt><dd className="mt-2 text-[18px] leading-relaxed">{x}</dd></div>)}
          <div className={cn("border-t py-7", line)}><dt className="flex items-center gap-3 font-display text-2xl leading-tight"><i aria-hidden className="h-5 w-5 rounded-full" style={{ background: EL_COLOUR[m.element] }} />{t("elementT", { element: el(m.element, "name") })}</dt><dd className="mt-2 text-[18px] leading-relaxed">{t("elementX", { colours: el(m.element, "colours"), text: el(m.element, "text") })}</dd></div>
          <div className={cn("border-t py-7", line)}><dt className="font-display text-2xl leading-tight">{t("friends")}</dt><dd className="mt-3 flex flex-wrap gap-x-6 gap-y-3 text-[18px]">{[4, 8].map((k) => { const n = (m.animal + k) % 12; return <span key={k} className="flex items-center gap-2.5"><Seal n={n} className="h-9 w-9" />{an(n, "name")}</span>; })}</dd></div>
        </dl>
        <section className={cn("grid gap-8 rounded-[22px] border p-6 sm:p-9 md:grid-cols-2 md:gap-14", line)}>
          <div><h2 className="font-display text-[clamp(1.8rem,4.6vw,2.6rem)] leading-tight">{t("venusT")}</h2><p className="mt-3 text-[17px] leading-relaxed opacity-80">{t("venusX", { sign: signsIn[d.venus], element: el(d.vEl, "name") })}</p><p className="mt-4 text-[18px] leading-relaxed">{t(`rel.${d.rel}`)}</p></div>
          <div><h3 className="font-display text-2xl leading-tight">{t("opposite")}</h3><p className="mt-4 flex items-center gap-4"><Seal n={(m.animal + 6) % 12} className="h-16 w-16 shrink-0" /><span className="font-display text-3xl">{an((m.animal + 6) % 12, "name")}</span></p><p className="mt-4 text-[17px] leading-relaxed opacity-80">{t("oppositeX")}</p></div>
        </section>
        <p className="text-[17px] text-gold">{t("now", { animal: an(d.now.animal, "name"), next: an((d.now.animal + 1) % 12, "name"), date: day(d.next) })}</p>
      </>}
      <section><h2 className={H2}>{t("all")}</h2>
        <div className={cn("mt-7 border-b", line)}>{Array.from({ length: 12 }, (_, n) => <details key={n} name="animals" className={cn("group border-t", line)}><summary className="flex min-h-[4.5rem] cursor-pointer list-none items-center gap-4 [&::-webkit-details-marker]:hidden"><Seal n={n} className="h-11 w-11 shrink-0" /><span className="min-w-0 flex-1 font-display text-[1.4rem]">{an(n, "name")}</span><Icon name="arrow" className="h-4 w-4 rotate-90 opacity-60 transition-transform group-open:-rotate-90" /></summary><div className="pb-8 text-[16.5px] leading-relaxed sm:pl-[3.75rem]"><p>{an(n, "who")}</p><p className="mt-2">{an(n, "style")}</p><p className="mt-2 text-[15px] tabular-nums opacity-70">{t("years", { list: yearsOf(n) })}</p></div></details>)}</div>
        <p className="mt-6 max-w-2xl text-[15px] opacity-65">{t("note")}</p>
      </section>
    </div>
  );
}
