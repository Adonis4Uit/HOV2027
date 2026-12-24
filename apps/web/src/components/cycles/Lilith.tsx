"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { bornAt, signAt } from "@/lib/born";
import { cn } from "@/lib/cn";
import { H2, lineOf, Night, useBorn } from "./kit";

type P = { sign: Sign; degree: number };
type Data = { lilith: P; chiron: P; pair: "close" | "tense" | "easy" | "free"; now: [Sign, Sign] };
const at = (lon: number): P => ({ sign: signAt(lon), degree: Math.floor(lon % 30) });

/** The black Moon: a dark disc with a thread of light; under it the crescent and the cross. */
const BlackMoon = ({ className }: { className?: string }) => <svg viewBox="0 0 120 120" className={className} aria-hidden="true"><defs><radialGradient id="lil" cx=".36" cy=".34" r=".8"><stop offset="0" stopColor="#3c2338" /><stop offset=".7" stopColor="#140a14" /><stop offset="1" stopColor="#07040a" /></radialGradient></defs><circle cx="60" cy="60" r="46" fill="url(#lil)" /><circle cx="60" cy="60" r="46" fill="none" stroke="#E8CB8F" strokeWidth=".7" opacity=".5" /><path d="M60 14a46 46 0 0 1 0 92a52 52 0 0 0 0-92Z" fill="#E8CB8F" opacity=".9" /></svg>;
/** Chiron's key: the ring and the K. */
const Key = ({ className }: { className?: string }) => <svg viewBox="0 0 120 120" className={className} aria-hidden="true" fill="none" stroke="#E8CB8F" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="60" cy="60" r="46" stroke="#fff" strokeOpacity=".12" strokeWidth="1" /><circle cx="60" cy="81" r="13" /><path d="M60 68V24M60 48l17-18M60 48l17 13" /></svg>;

/** Idea 15: Lilith and Chiron in the birth chart, in character and in style. */
export function Lilith({ signsIn, app }: { signsIn: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("Lilith"), b = useBorn(), [d, setD] = useState<Data | null>(null);
  useEffect(() => {
    if (!b.born) return setD(null);
    let off = false; const q = b.born;
    void import("@hov/astro/cycles").then(({ chiron, gap, lilith }) => {
      if (off) return;
      const when = bornAt(q), l = lilith(when), c = chiron(when), now = new Date(); if (c == null) return;
      const a = Math.abs(gap(l, c)), near = (x: number, o: number) => Math.abs(a - x) <= o;
      setD({ lilith: at(l), chiron: at(c), pair: near(0, 10) ? "close" : near(90, 7) || near(180, 8) ? "tense" : near(60, 5) || near(120, 7) ? "easy" : "free", now: [signAt(chiron(now) ?? 0), signAt(lilith(now))] });
    });
    return () => { off = true; };
  }, [b.born]);
  const line = lineOf(app);
  const half = (k: "lilith" | "chiron", p: P) => { const L = k === "lilith"; return (
    <article key={k} className="min-w-0">
      <p className="text-[16px] text-gold">{t(L ? "lilithWhat" : "chironWhat")}</p>
      <h2 className={cn(H2, "mt-2")}>{t(L ? "lilithIn" : "chironIn", { sign: signsIn[p.sign] })}</h2>
      <dl className="mt-7">{([[L ? "rebelT" : "tenderT", L ? `rebel.${p.sign}` : `tender.${p.sign}`], [L ? "styleT" : "careT", L ? `style.${p.sign}` : `care.${p.sign}`]] as const).map(([h, x]) => <div key={h} className={cn("border-t py-6", line)}><dt className="font-display text-2xl leading-tight">{t(h)}</dt><dd className="mt-2 text-[18px] leading-relaxed">{t(x)}</dd></div>)}</dl>
    </article>); };
  return (
    <div className="space-y-20 md:space-y-28">
      <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#2b0f2a" art={!d ? <div className="mx-auto grid w-full max-w-[380px] grid-cols-2 items-center gap-4"><BlackMoon className="w-full" /><Key className="w-full" /></div> : undefined}>
        {d && <ul className="mt-6 grid gap-8 sm:grid-cols-2 sm:gap-10">{([["lilith", d.lilith], ["chiron", d.chiron]] as const).map(([k, p]) => (
          <li key={k} className="grid min-w-0 grid-cols-[92px_minmax(0,1fr)] items-center gap-5 sm:block">{k === "lilith" ? <BlackMoon className="w-full sm:w-[190px]" /> : <Key className="w-full sm:w-[190px]" />}<div className="min-w-0">
            <p className="text-[15.5px] sm:mt-4 text-[#E8CB8F]">{t(k === "lilith" ? "lilithWhat" : "chironWhat")}</p>
            <p className="mt-1.5 flex items-start gap-3 font-display text-[clamp(1.9rem,5vw,2.9rem)] leading-[1.02]"><SignGlyph sign={p.sign} variant="line" className="mt-1.5 h-7 w-7 shrink-0 text-[#D9B36A]" /><span className="min-w-0">{t(k === "lilith" ? "lilithIn" : "chironIn", { sign: signsIn[p.sign] })}</span></p>
            <p className="mt-1.5 text-[15.5px] text-white/65">{p.degree}°</p></div></li>))}</ul>}
      </Night>
      {d && <>
        <div className="grid gap-14 md:grid-cols-2 md:gap-x-16">{half("lilith", d.lilith)}{half("chiron", d.chiron)}</div>
        <div className={cn("rounded-[22px] border p-6 sm:p-9", line)}><h2 className="font-display text-[clamp(1.7rem,4.6vw,2.5rem)] leading-tight">{t("together")}</h2><p className="mt-3 max-w-2xl text-[17.5px] leading-relaxed">{t(d.pair)}</p></div>
      </>}
      <section><h2 className={H2}>{t("what")}</h2><div className="mt-6 grid gap-x-14 gap-y-5 text-[17px] leading-relaxed opacity-85 md:grid-cols-2"><p>{t("whatL")}</p><p>{t("whatC")}</p></div>{d && <p className="mt-6 text-[16.5px] text-gold">{t("year", { sign: signsIn[d.now[0]], sign2: signsIn[d.now[1]] })}</p>}</section>
      <section><h2 className={H2}>{t("all")}</h2>
        <div className={cn("mt-7 border-b", line)}>{SIGNS.map((x) => <details key={x} name="lilith" className={cn("group border-t", line)}><summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 [&::-webkit-details-marker]:hidden"><SignGlyph sign={x} variant="line" className="h-6 w-6 shrink-0 text-gold" /><span className="min-w-0 flex-1 font-display text-xl first-letter:uppercase">{signsIn[x]}</span><Icon name="arrow" className="h-4 w-4 rotate-90 opacity-60 transition-transform group-open:-rotate-90" /></summary>
          <div className="grid gap-6 pb-8 text-[16.5px] leading-relaxed sm:pl-10 md:grid-cols-2 md:gap-x-12"><p><span className="block text-gold">{t("lilithWhat")}</span>{t(`rebel.${x}`)} {t(`style.${x}`)}</p><p><span className="block text-gold">{t("chironWhat")}</span>{t(`tender.${x}`)} {t(`care.${x}`)}</p></div></details>)}</div></section>
    </div>
  );
}
