"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { okBirth, signAt } from "@/lib/born";
import { cn } from "@/lib/cn";
import { GODDESSES, type Goddess, GODDESS_COLOURS, GoddessArt } from "./GoddessArt";
import { lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";

/** A game of the house: the goddess nearest to each Venus sign. */
const FOR: Record<Sign, Goddess> = { aries: "inanna", taurus: "hathor", gemini: "turan", cancer: "oshun", leo: "freyja", virgo: "xochiquetzal", libra: "aphrodite", scorpio: "inanna", sagittarius: "astarte", capricorn: "venus", aquarius: "turan", pisces: "lakshmi" };
/** B6: ten goddesses of love, their myth, signs, colours and how to wear them (switch «venusGoddesses»). */
export function Goddesses({ signsIn, app }: { signsIn: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("Goddesses"), birth = useBirth(), [sign, setSign] = useState<Sign | null>(null), line = lineOf(app);
  useEffect(() => { if (!birth.ready || !okBirth(birth.date)) return; let off = false; void import("@hov/astro").then(({ eclipticLongitude }) => { if (!off) setSign((s) => s ?? signAt(eclipticLongitude("Venus", new Date(`${birth.date}T12:00:00Z`)))); }); return () => { off = true; }; }, [birth.ready, birth.date]);
  const mine = sign ? FOR[sign] : null, name = (k: Goddess) => t(`g.${k}.n`);
  return (
    <div className="space-y-20 md:space-y-32">
      <header className="grid items-end gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <div><h1 className="max-w-3xl font-display text-[clamp(3rem,10vw,6.4rem)] leading-[0.9] text-balance">{t("title")}</h1><p className="mt-6 max-w-xl text-[18px] leading-relaxed opacity-85">{t("lead")}</p></div>
        <nav aria-label={t("index")}><ol className="grid grid-cols-5 gap-2.5">{GODDESSES.map((k) => <li key={k}><a href={`#${k}`} className="group block"><GoddessArt k={k} className="block w-full rounded-lg transition-transform duration-500 group-hover:-translate-y-1 motion-reduce:transition-none" /><span className="sr-only">{name(k)}</span></a></li>)}</ol></nav>
      </header>
      <section className={cn("border-y py-10", line)}>
        <h2 className="font-display text-[clamp(1.8rem,5vw,2.8rem)] leading-tight">{t("yoursT")}</h2><p className="mt-2 text-[16.5px] opacity-75">{t("yoursX")}</p>
        <div role="group" aria-label={t("yoursT")} className="mt-6 grid grid-cols-6 gap-2 sm:flex sm:flex-wrap">{SIGNS.map((s) => <button key={s} type="button" aria-pressed={sign === s} aria-label={signsIn[s]} onClick={() => setSign(s)} className={cn("grid aspect-square min-h-12 place-items-center rounded-full border transition-colors sm:h-14 sm:w-14", sign === s ? "border-gold bg-gold/20 text-gold" : cn(line, "hover:border-gold"))}><SignGlyph sign={s} variant="line" className="h-6 w-6" /></button>)}</div>
        <div aria-live="polite">{mine && sign && <p className="mt-6 font-display text-[clamp(1.6rem,4.6vw,2.3rem)] leading-tight">{t("yours", { sign: signsIn[sign], name: name(mine) })} <a href={`#${mine}`} className="inline-block font-sans text-[16.5px] sm:ml-1 underline underline-offset-[6px] hover:text-gold">{t("go")}</a></p>}</div>
      </section>
      {GODDESSES.map((k, i) => (
        <article key={k} id={k} className="grid scroll-mt-28 gap-8 md:grid-cols-12 md:gap-14">
          <GoddessArt k={k} className={cn("block w-full rounded-[22px] md:sticky md:top-28 md:col-span-5 md:self-start", i % 2 > 0 && "md:order-2 md:col-start-8")} />
          <div className={cn("min-w-0 md:col-span-7 md:py-4", i % 2 > 0 && "md:order-1")}>
            <p className="text-[16px] text-gold">{t(`g.${k}.where`)}</p>
            <h2 className={cn(H2, "mt-2 text-[clamp(2.6rem,8vw,4.8rem)]")}>{name(k)}</h2>
            <p className="mt-5 max-w-2xl font-display text-[clamp(1.4rem,3.8vw,1.9rem)] leading-snug">{t(`g.${k}.who`)}</p>
            <p className="mt-5 max-w-2xl text-[18px] leading-relaxed opacity-90">{t(`g.${k}.myth`)}</p>
            <dl className="mt-8 max-w-2xl text-[16.5px]">
              <div className={cn("grid gap-x-6 gap-y-1 border-t py-4 sm:grid-cols-[8rem_minmax(0,1fr)]", line)}><dt className="text-gold">{t("signs")}</dt><dd className="first-letter:uppercase">{t(`g.${k}.signs`)}</dd></div>
              <div className={cn("grid items-center gap-x-6 gap-y-2 border-t py-4 sm:grid-cols-[8rem_minmax(0,1fr)]", line)}><dt className="text-gold">{t("colours")}</dt><dd className="flex flex-wrap items-center gap-x-4 gap-y-2"><span aria-hidden="true" className="flex overflow-hidden rounded-full ring-1 ring-current/15">{GODDESS_COLOURS[k].map((c) => <i key={c} className="h-7 w-10" style={{ background: c }} />)}</span><span className="first-letter:uppercase">{t(`g.${k}.col`)}</span></dd></div>
              <div className={cn("grid gap-x-6 gap-y-1 border-y py-4 sm:grid-cols-[8rem_minmax(0,1fr)]", line)}><dt className="text-gold">{t("wear")}</dt><dd className="leading-relaxed">{t(`g.${k}.wear`)}</dd></div>
            </dl>
          </div>
        </article>))}
      <section className={cn("grid gap-6 border-t pt-10 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-14", line)}><h2 className={H2}>{t("ladaT")}</h2><div className="max-w-2xl"><p className="text-[18px] leading-relaxed">{t("lada")}</p><p className="mt-5 text-[15.5px] leading-relaxed opacity-70">{t("live")}</p></div></section>
    </div>
  );
}
