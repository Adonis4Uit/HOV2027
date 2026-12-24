"use client";
import type { Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { bornAt, placeOf, signAt } from "@/lib/born";
import { cn } from "@/lib/cn";
import { BornForm, H2, lineOf, useBorn } from "./kit";

type Point = "sun" | "rising" | "venus";
/** Idea 20: three horoscopes for one person: Sun, Ascendant, Venus. `here` = the sign of the page we are on (then it is one compact row). */
export function HoroThree({ signs, here, app, base = "/horoscope", className }: { signs: Record<Sign, string>; here?: Sign; app?: boolean; base?: string; className?: string }) {
  const t = useTranslations("HoroThree"), tb = useTranslations("Born"), on = useFeature("horoscopeThree"), b = useBorn(), [d, setD] = useState<Record<Point, Sign | null> | null>(null), line = lineOf(app);
  useEffect(() => {
    if (!b.born) return setD(null);
    let off = false; const q = b.born;
    void (async () => {
      const [{ ascendant, eclipticLongitude }, place] = await Promise.all([import("@hov/astro"), q.time && q.city ? placeOf(q.city.id) : null]);
      if (off) return; const at = bornAt(q);
      setD({ sun: signAt(eclipticLongitude("Sun", at)), rising: place ? signAt(ascendant(at, place.latitude, place.longitude)) : null, venus: signAt(eclipticLongitude("Venus", at)) });
    })();
    return () => { off = true; };
  }, [b.born]);
  if (!on || (here && !d)) return null;
  const P: Point[] = ["sun", "rising", "venus"], mine = here && d ? P.filter((p) => d[p] === here) : [];
  if (here) return (
    <nav aria-label={t("title")} className={cn("border-y py-5", line, className)}>
      {!!mine.length && <p className="mb-3 text-[16px] text-gold">{mine.map((p) => t("you", { point: t(p) })).join(" ")}</p>}
      <ul className="flex flex-wrap gap-2.5">{P.filter((p) => d![p] && d![p] !== here).map((p) => <li key={p}><Link href={`${base}/${d![p]}`} className={cn("inline-flex min-h-12 items-center gap-2.5 rounded-full border px-5 text-[16px] transition-colors hover:border-gold", line)}><SignGlyph sign={d![p]!} variant="line" className="h-5 w-5 text-gold" />{t(p)}: {signs[d![p]!]}</Link></li>)}</ul>
    </nav>
  );
  return (
    <section className={cn("overflow-hidden rounded-[26px] bg-[#160d14] p-6 text-[#F3E9DD] sm:p-10 lg:p-12", "bg-[radial-gradient(120%_90%_at_85%_0%,#3a1230_0%,#160d14_60%)]", className)}>
      <h2 className={H2}>{t("title")}</h2><p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-white/80">{t("lead")}</p>
      {!d ? <BornForm b={b} button={t("go")} /> : <>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">{P.map((p) => { const s = d[p], card = "flex h-full min-h-[11rem] flex-col rounded-[20px] border border-white/18 p-5 sm:p-6"; const body = <><span className="flex items-center justify-between gap-3 text-[16px] text-[#E8CB8F]">{t(p)}{s && <SignGlyph sign={s} variant="line" className="h-8 w-8" />}</span>{s && <span className="mt-2 font-display text-[1.9rem] leading-tight">{signs[s]}</span>}<span className="mt-2 text-[16px] leading-relaxed text-white/75">{t(`${p}X`)}</span><span className="mt-auto flex items-center gap-2 pt-5 text-[16px] text-[#E8CB8F]">{s ? <>{t("read", { sign: signs[s] })}<Icon name="arrow" className="h-4 w-4" /></> : t("need")}</span></>; return <li key={p}>{s ? <Link href={`${base}/${s}`} className={cn(card, "transition-colors hover:border-[#C9A46A]")}>{body}</Link> : <button type="button" onClick={() => b.setEdit(true)} className={cn(card, "w-full text-left transition-colors hover:border-[#C9A46A]")}>{body}</button>}</li>; })}</ul>
        {b.edit ? <BornForm b={b} button={t("go")} /> : <button type="button" onClick={() => b.setEdit(true)} className="mt-6 inline-flex min-h-12 items-center text-[16px] text-[#E8CB8F] underline underline-offset-[6px]">{tb("change")}</button>}
      </>}
    </section>
  );
}
