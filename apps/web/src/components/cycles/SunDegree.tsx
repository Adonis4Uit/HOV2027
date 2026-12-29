"use client";
import type { Sign } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { degreeOf, sunDegree } from "@/lib/sun-degree";
import { useChart } from "./chart";
import { H2, lineOf, Night, useBorn } from "./kit";

type Twin = { name: string; date: string };
/** The wheel of the 360 degrees with one lit. */
function Wheel({ n, label }: { n: number; label: string }) {
  const at = (d: number, r: number) => { const a = ((180 - d) * Math.PI) / 180; return [(200 + r * Math.cos(a)).toFixed(1), (200 - r * Math.sin(a)).toFixed(1)] as const; }, [x, y] = at(n - 0.5, 158);
  return <svg viewBox="0 0 400 400" role="img" aria-label={label} className="mx-auto block w-full max-w-[420px]"><circle cx="200" cy="200" r="186" fill="none" stroke="#C9A46A" strokeOpacity=".35" />{Array.from({ length: 360 }, (_, i) => { const big = i % 30 === 0, mid = i % 10 === 0, [a, b] = at(i, 186), [c, d] = at(i, big ? 160 : mid ? 172 : 179); return <line key={i} x1={a} y1={b} x2={c} y2={d} stroke="#E8CB8F" strokeOpacity={big ? 0.8 : mid ? 0.45 : 0.2} strokeWidth={big ? 1.4 : 0.8} />; })}<line x1="200" y1="200" x2={x} y2={y} stroke="#E8CB8F" strokeOpacity=".6" /><circle cx={x} cy={y} r="15" fill="#E8CB8F" opacity=".18" /><circle cx={x} cy={y} r="7" fill="#F4DFB4" /><circle cx="200" cy="200" r="4" fill="#E8CB8F" /></svg>;
}

/** H20 (switch «sunDegree»): the exact degree of the Sun, one page for each of the 360. Without `n` it looks for the visitor's own. */
export function SunDegree({ n: fixed, signs, signsIn, app }: { n?: number; signs: Record<Sign, string>; signsIn: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("SunDegree"), fmt = useFormatter(), b = useBorn(), c = useChart(b.born), line = lineOf(app), mine = c ? degreeOf(c.lon.Sun) : null, n = fixed ?? mine, g = useMemo(() => (n ? sunDegree(n) : null), [n]), [twins, setTwins] = useState<Twin[] | null>(null);
  useEffect(() => {
    if (!n) return; let off = false; setTwins(null);
    void Promise.all([import("@/lib/famous"), import("@hov/astro/cycles")]).then(([{ FAMOUS }, { longitudeOf }]) => {
      if (off || !g) return; setTwins(FAMOUS.filter((f) => f.sun === g.sign && degreeOf(longitudeOf("Sun", new Date(`${f.date}T12:00:00Z`))) === n).slice(0, 8));
    });
    return () => { off = true; };
  }, [n, g]);
  const base = app ? "/hovapp/degree" : "/astrology/degree", name = (k: number) => { const x = sunDegree(k); return t("name", { sign: signsIn[x.sign], n: x.deg }); }, prev = n ? ((n + 358) % 360) + 1 : 1, next = n ? (n % 360) + 1 : 1;
  const text = g && <><p className="mt-4 font-display text-[clamp(2.3rem,7vw,4.6rem)] leading-[0.98] text-balance">{t(`step.${g.deg as 1}.t`)}</p><p className="mt-5 max-w-xl text-[18.5px] leading-relaxed text-[#F0DDBB]">{t(`step.${g.deg as 1}.x`)}</p></>;
  const head = g ? name(g.n) : "";
  return (
    <div className="space-y-16 md:space-y-24">
      {fixed && g ? <div className="grid items-center gap-10 overflow-hidden rounded-[26px] p-6 text-[#F3E9DD] sm:p-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:p-14" style={{ background: "radial-gradient(120% 90% at 85% 0%, #4a3414 0%, #160d14 60%)" }}><div><h1 className="flex items-center gap-3 text-[18px] text-white/80"><SignGlyph sign={g.sign} variant="line" className="h-7 w-7 text-[#E8CB8F]" />{head}</h1>{text}{mine === n && <p className="mt-6 text-[16.5px] text-[#E8CB8F]">{t("isYours")}</p>}</div><Wheel n={g.n} label={head} /></div>
        : <Night pic="tile.degree" b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#4a3414" art={g ? <Wheel n={g.n} label={head} /> : undefined}>{g && <><p className="mt-4 flex items-center gap-3 text-[18px] text-white/80"><SignGlyph sign={g.sign} variant="line" className="h-7 w-7 text-[#E8CB8F]" />{head}</p>{text}<p className="mt-6"><Link href={`${base}/${g.n}`} className="text-[16.5px] text-[#E8CB8F] underline underline-offset-[6px]">{t("page")}</Link></p></>}</Night>}
      {g && <section className="grid gap-x-14 gap-y-10 md:grid-cols-3">
        <div className={cn("border-t pt-7", line)}><h2 className="flex items-center gap-3 font-display text-[1.7rem] leading-tight"><SignGlyph sign={g.sign} variant="line" className="h-7 w-7 text-gold" />{signs[g.sign]}</h2><p className="mt-3 text-[17.5px] leading-relaxed">{t(`sign.${g.sign}`)}</p></div>
        <div className={cn("border-t pt-7", line)}><h2 className="font-display text-[1.7rem] leading-tight">{t(`decan${g.decanN}`)}</h2><p className="mt-3 text-[17.5px] leading-relaxed">{g.decan === g.sign ? t("pure") : t("tint", { sign: signs[g.decan] })} {t(`tone.${g.decan}`)}</p></div>
        <div className={cn("border-t pt-7", line)}><h2 className="font-display text-[1.7rem] leading-tight">{t("voiceT", { sign: signs[g.voice] })}</h2><p className="mt-3 text-[17.5px] leading-relaxed">{t(`voice.${g.voice}`)}</p></div>
      </section>}
      {g && twins && <section className={cn("border-t pt-9", line)}><h2 className={H2}>{t("twinsT")}</h2>{twins.length ? <ul className="mt-6 flex flex-wrap gap-x-10 gap-y-4">{twins.map((x) => <li key={x.name}><span className="block font-display text-[1.4rem] leading-tight">{x.name}</span><span className="text-[15.5px] opacity-70">{fmt.dateTime(new Date(`${x.date}T12:00:00Z`), { day: "numeric", month: "long", year: "numeric" })}</span></li>)}</ul> : <p className="mt-4 text-[17px] opacity-80">{t("noTwins")}</p>}</section>}
      {g && <nav aria-label={t("near")} className={cn("flex flex-wrap items-center justify-between gap-4 border-t pt-7 text-[16.5px]", line)}><Link href={`${base}/${prev}`} className="min-h-12 underline underline-offset-[6px]">← {name(prev)}</Link>{fixed && mine !== n && <Link href={base} className="min-h-12 text-gold underline underline-offset-[6px]">{t("mine")}</Link>}<Link href={`${base}/${next}`} className="min-h-12 underline underline-offset-[6px]">{name(next)} →</Link></nav>}
      <section className={cn("grid gap-x-14 gap-y-5 border-t pt-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]", line)}><h2 className={H2}>{t("howT")}</h2><p className="text-[17.5px] leading-relaxed">{t("how")}</p></section>
    </div>
  );
}
