"use client";
// C11 (switch «venusMother»): two birth dates, two Venuses: what you took from her taste and what you refused. The dates are not sent and not kept.
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { GOLD_BTN, INPUT, lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { okBirth, signAt } from "@/lib/born";
import { cn } from "@/lib/cn";
import { lightImg } from "@/lib/light-img";
import { meet, signGap } from "@/lib/venus-rooms";
import { type LocalSwatch, swatchStyle } from "@/lib/venus-traits";
import type { RoomData } from "./rooms";

const signOn = async (date: string) => { const { eclipticLongitude } = await import("@hov/astro"); return signAt(eclipticLongitude("Venus", new Date(`${date}T12:00:00Z`))); };
export function MotherVenus(d: RoomData) {
  const t = useTranslations("MotherVenus"), birth = useBirth(), id = useId(), line = lineOf(d.app), box = useRef<HTMLDivElement>(null);
  const [me, setMe] = useState(""), [her, setHer] = useState(""), [bad, setBad] = useState(false), [pair, setPair] = useState<[Sign, Sign] | null>(null);
  useEffect(() => { if (birth.ready && okBirth(birth.date)) setMe((x) => x || birth.date); }, [birth.ready, birth.date]);
  const go = async () => {
    if (!okBirth(me) || !okBirth(her)) return setBad(true);
    setBad(false); setPair([await signOn(her), await signOn(me)]);
    requestAnimationFrame(() => { box.current?.focus({ preventScroll: true }); box.current?.scrollIntoView({ block: "start", behavior: "smooth" }); });
  };
  const max = new Date().toISOString().slice(0, 10), field = (k: "her" | "me", v: string, set: (x: string) => void) => <div><label htmlFor={id + k} className="block text-[16px] text-white/80">{t(`${k}Date`)}</label><input id={id + k} type="date" min="1920-01-01" max={max} value={v} aria-invalid={bad && !okBirth(v)} onChange={(e) => { set(e.target.value); setBad(false); }} className={INPUT} /></div>;
  const m = pair?.[0], y = pair?.[1], c = m && y ? meet<LocalSwatch>(d.traits[m].colours.slice(0, 6), d.traits[y].colours.slice(0, 6)) : null, gap = m && y ? signGap(SIGNS.indexOf(m), SIGNS.indexOf(y)) : 0, cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  const chip = (x: LocalSwatch) => <span className="flex items-center gap-3"><span aria-hidden className="h-12 w-12 shrink-0 rounded-full ring-1 ring-current/20" style={swatchStyle(x)} /><span className="min-w-0 text-[17px] leading-tight first-letter:uppercase">{x.name}</span></span>;
  return (
    <div className="space-y-14 md:space-y-20">
      <div className="rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#4a1f22_0%,#160d14_60%)] p-6 text-[#F3E9DD] sm:p-10 lg:p-14">
        <h1 className="max-w-3xl font-display text-[clamp(2.7rem,8vw,4.9rem)] leading-[0.95] text-balance">{t("title")}</h1><p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{t("lead")}</p>
        <form className="mt-8 max-w-2xl" onSubmit={(e) => { e.preventDefault(); void go(); }}><div className="grid gap-5 sm:grid-cols-2">{field("her", her, setHer)}{field("me", me, setMe)}</div>{bad && <p role="alert" className="mt-4 text-[16px] text-[#F0A79A]">{t("bad")}</p>}<button type="submit" className={cn(GOLD_BTN, "mt-7")}>{t("go")}</button><p className="mt-5 text-[15px] text-white/65">{t("private")}</p></form>
      </div>
      {m && y && c && (
        <div ref={box} tabIndex={-1} className="scroll-mt-28 space-y-14 outline-none md:space-y-20">
          <section>
            <div className="grid grid-cols-2 gap-3 sm:gap-6">{([["her", m], ["me", y]] as const).map(([k, s]) => <figure key={k} className="min-w-0"><span className="block overflow-hidden rounded-[22px] bg-current/[0.05]">{/* eslint-disable-next-line @next/next/no-img-element */}<img {...lightImg(d.pics[s].portrait, 640)} alt="" className="aspect-[4/5] w-full object-cover object-top" /></span><figcaption className="mt-4"><span className="block text-[16px] text-gold">{t(`${k}T`)}</span><span className="font-display text-[clamp(1.45rem,5vw,2.8rem)] leading-tight">{t("venusIn", { sign: d.signsIn[s] })}</span></figcaption></figure>)}</div>
            <p className="mt-8 max-w-3xl font-display text-[clamp(1.5rem,4.2vw,2.2rem)] leading-snug">{t(`gap.${gap}`)}</p>
          </section>
          <section className="grid gap-x-14 md:grid-cols-2">
            <div className={cn("border-t py-7", line)}><h2 className="font-display text-[clamp(1.8rem,5vw,2.6rem)] leading-tight">{t("tookT")}</h2><p className="mt-3 text-[18px] leading-relaxed">{t("took", { text: t(`s.${m}.gives`) })}</p></div>
            <div className={cn("border-t py-7", line)}><h2 className="font-display text-[clamp(1.8rem,5vw,2.6rem)] leading-tight">{t("leftT")}</h2><p className="mt-3 text-[18px] leading-relaxed">{t("left", { text: t(`s.${m}.leaves`) })}</p></div>
            <div className={cn("border-t py-7", line)}><h2 className="font-display text-[clamp(1.8rem,5vw,2.6rem)] leading-tight">{t("yoursT")}</h2><p className="mt-3 text-[18px] leading-relaxed">{t(gap === 0 ? "yoursSame" : "yours", { text: t(`s.${y}.gives`) })}</p></div>
            <div className={cn("border-t py-7", line)}><h2 className="font-display text-[clamp(1.8rem,5vw,2.6rem)] leading-tight">{t("askT")}</h2><p className="mt-3 font-display text-[clamp(1.4rem,3.8vw,1.8rem)] leading-snug text-gold italic">{cap(t(`s.${m}.ask`))}</p></div>
          </section>
          <section><h2 className={H2}>{t("coloursT")}</h2><div className="mt-7 grid gap-8 md:grid-cols-3"><div><h3 className="text-[16px] opacity-75">{t("onlyHer")}</h3><div className="mt-3">{chip(gap === 0 ? d.traits[m].colours[1]! : c.a)}</div></div><div><h3 className="text-[16px] opacity-75">{t("both")}</h3><div className="mt-3 space-y-3">{chip(c.shared[0])}{gap > 0 && c.shared[1].hex !== c.shared[0].hex && chip(c.shared[1])}</div></div><div><h3 className="text-[16px] opacity-75">{t("onlyMe")}</h3><div className="mt-3">{chip(gap === 0 ? d.traits[y].colours[2]! : c.b)}</div></div></div>
            <h3 className="mt-10 font-display text-[clamp(1.6rem,4.4vw,2.2rem)] leading-tight">{t("clothT")}</h3><dl className="mt-4 grid gap-x-14 md:grid-cols-2">{([["her", m], ["me", y]] as const).map(([k, s]) => <div key={k} className={cn("border-t py-5", line)}><dt className="text-[16px] text-gold">{t(`${k}T`)}</dt><dd className="mt-1.5 text-[17.5px] leading-relaxed">{d.traits[s].fabrics.slice(0, 4).map((f) => f.name).join(", ")}</dd></div>)}</dl></section>
          <p className="max-w-2xl text-[17px] leading-relaxed opacity-80">{t("end")}</p>
        </div>
      )}
    </div>
  );
}
