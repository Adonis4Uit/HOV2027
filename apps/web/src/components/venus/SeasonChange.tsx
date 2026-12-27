"use client";
// B12 of N50 (switch «seasonChange»): four times a year every piece is asked whether it stays: three questions, five answers, kept for the next season.
import type { Stay } from "@hov/astro/skies";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { GOLD_BTN, INPUT, lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { Icon } from "@/components/icons/Icon";
import { Kept, Opening } from "@/components/mine/kit";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import type { ClosetKind } from "@/lib/closet";
import { garmentOf, maskOf } from "@/lib/garments";
import { newRef, useItems } from "@/lib/my-items";
import { type Season, seasonFromRef, seasonOf, seasonYear } from "@/lib/season-of";
import { track } from "@/lib/track";

const DAY = 86_400_000, KINDS = ["dress", "top", "bottom", "outer", "shoes", "bag", "accessory"] as const, VERDICTS = ["keep", "front", "mend", "house", "go"] as const, Q = ["worn", "good", "love"] as const;
type Verdict = (typeof VERDICTS)[number]; type Kind = (typeof KINDS)[number]; type Piece = { s: string; k: Kind; n?: string; v: Verdict };
const INK: Record<Verdict, string> = { keep: "#C9A46A", front: "#E9A08B", mend: "#7FA8B8", house: "#B784A7", go: "#8f8782" }, GLOW = { 1: "#3d4a2c", 2: "#6a3d17", 3: "#5b2320", 4: "#1f3050" } as const;
const verdict = (a: Record<(typeof Q)[number], boolean>): Verdict => (a.love ? (!a.good ? "mend" : a.worn ? "keep" : "front") : a.good ? "house" : "go");
const Shape = ({ k, ink, className }: { k: Kind; ink: string; className?: string }) => { const d = garmentOf(null, k as ClosetKind), m = maskOf(d); return <span aria-hidden="true" className={cn("relative block", className)}><span className="absolute inset-0 transition-colors duration-500 motion-reduce:transition-none" style={{ background: ink, maskImage: m, WebkitMaskImage: m, maskSize: "100% 100%", WebkitMaskSize: "100% 100%" }} /><svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full"><path d={d.l} fill="none" stroke="#160d14" strokeOpacity=".55" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></span>; };

/** `tradeIn`, `stain`: those pages are open. */
export function SeasonChange({ signs, tradeIn, stain, app }: { signs: Record<Sign, string>; tradeIn?: boolean; stain?: boolean; app?: boolean }) {
  const t = useTranslations("SeasonChange"), mend = useFeature("mendAdvice"), tk = useTranslations("Closet.kinds"), tm = useTranslations("Mine"), fmt = useFormatter(), id = useId(), { items, put, drop, where, signed } = useItems<Piece>("changeover"), line = lineOf(app), verdictBox = useRef<HTMLDivElement>(null);
  const [s, setS] = useState<Season | null>(null), [moon, setMoon] = useState<{ from: Date; to: Date; now: boolean } | null>(null), [path, setPath] = useState<Stay[]>([]), [k, setK] = useState<Kind | null>(null), [n, setN] = useState(""), [a, setA] = useState<Partial<Record<(typeof Q)[number], boolean>>>({}), [bad, setBad] = useState<"" | "pickKind" | "answer" | "failed">(""), [done, setDone] = useState<{ v: Verdict; k: Kind; n: string } | null>(null);
  useEffect(() => {
    const now = new Date(), q = seasonOf(now); setS(q);
    let off = false;
    void Promise.all([import("@hov/astro"), import("@hov/astro/skies")]).then(([{ moonPhase }, { stays }]) => {
      if (off) return;
      // The next waning Moon: from full (180°) to new (360°).
      const at = (h: number) => moonPhase(new Date(now.getTime() + h * 3_600_000)).angle, wan = at(0) >= 180; let h = 0, from = 0; if (!wan) { while (at(h) < 180) h += 6; from = h; } while (at(h) >= 180) h += 6;
      setMoon({ from: new Date(now.getTime() + from * 3_600_000), to: new Date(now.getTime() + (h - 6) * 3_600_000), now: wan });
      setPath(stays("Venus", now, q.to, 2));
    });
    return () => { off = true; };
  }, []);
  const mine = s && items ? items.filter((x) => x.data.s === s.ref) : [], old = s && items ? items.filter((x) => x.data.s !== s.ref && x.data.v === "front" && seasonFromRef(x.data.s)) : [], lastRef = old.map((x) => x.data.s).sort().at(-1), before = old.filter((x) => x.data.s === lastRef);
  const day = (d: Date) => fmt.dateTime(d, { day: "numeric", month: "long" }), title = s ? t("now", { season: t(`s.${s.n}`), year: seasonYear(s) }) : "", by = s ? new Date(Math.min(s.to.getTime(), Date.now() + 30 * DAY)) : null, nm = (p: { n?: string; k: Kind }) => p.n || tk(p.k);
  const decide = async () => {
    if (!k) return setBad("pickKind"); if (Q.some((q) => a[q] === undefined)) return setBad("answer"); if (!s) return;
    const v = verdict(a as Record<(typeof Q)[number], boolean>), ok = await put(newRef(), { s: s.ref, k, v, ...(n.trim() ? { n: n.trim().slice(0, 60) } : {}) });
    if (!ok) return setBad("failed");
    setBad(""); setDone({ v, k, n: n.trim() }); track("season.piece"); requestAnimationFrame(() => verdictBox.current?.focus({ preventScroll: true }));
  };
  const next = () => { setDone(null); setK(null); setN(""); setA({}); };
  const yes = (q: (typeof Q)[number], x: boolean) => <button key={String(x)} type="button" aria-pressed={a[q] === x} onClick={() => { setA((o) => ({ ...o, [q]: x })); setBad(""); }} className={cn("min-h-12 flex-1 rounded-full border px-5 text-[16.5px] transition-colors sm:min-w-20", a[q] === x ? "border-[#D9B36A] bg-[#D9B36A] text-[#1A0A14]" : "border-white/30 hover:border-white/60")}>{t(x ? "yes" : "no")}</button>;
  return (
    <div className="space-y-16 md:space-y-24">
      <Opening pic="change" wide title={t("title")} lead={t("lead")} glow={s ? GLOW[s.n] : "#3a1230"}>
        <div className="mt-9 border-t border-white/15 pt-7">
          {s && <p className="font-display text-[clamp(1.5rem,4vw,2rem)] leading-tight text-[#E8CB8F]">{title}. <span className="font-sans text-[16px] text-white/70">{t("until", { date: day(s.to) })}</span></p>}
          {done ? (
            <div ref={verdictBox} tabIndex={-1} className="mt-6 grid gap-6 outline-none sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-center">
              <Shape k={done.k} ink={INK[done.v]} className="h-32 w-32 sm:h-36 sm:w-36" />
              <div><p className="text-[16.5px] text-white/75 first-letter:uppercase">{nm(done)}</p><p className="font-display text-[clamp(2.2rem,7vw,3.6rem)] leading-none">{done.v === "mend" && !mend ? t("v.mend.offN") : t(`v.${done.v}.n`)}</p><p className="mt-4 max-w-xl text-[17.5px] leading-relaxed text-white/85">{done.v === "mend" && !mend ? t("v.mend.offD") : done.v === "house" && !tradeIn ? t("v.house.off") : t(`v.${done.v}.d`, { date: by ? day(by) : "" })}</p>
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><button type="button" onClick={next} className={GOLD_BTN}>{t("next")}</button>{done.v === "house" && tradeIn && <Link href="/trade-in" className="min-h-11 content-center text-[16.5px] text-[#E8CB8F] underline underline-offset-[6px]">{t("toHouse")}</Link>}{done.v === "mend" && <Link href="/care" className="min-h-11 content-center text-[16.5px] text-[#E8CB8F] underline underline-offset-[6px]">{t("toMend")}</Link>}</div></div>
            </div>
          ) : (
            <form className="mt-6 grid gap-x-16 lg:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void decide(); }}>
              <div className="min-w-0"><fieldset><legend className="font-display text-[clamp(1.9rem,5.4vw,2.8rem)] leading-tight">{t("addT")}</legend>
                <div role="group" aria-label={t("kindT")} className="mt-5 grid grid-cols-4 gap-1.5 sm:grid-cols-7 sm:gap-2 lg:grid-cols-[repeat(auto-fill,minmax(92px,1fr))]">{KINDS.map((x) => <button key={x} type="button" aria-pressed={k === x} onClick={() => { setK(x); setBad(""); }} className={cn("flex min-h-24 flex-col items-center justify-between gap-2 rounded-2xl border px-0.5 py-3 text-[12px] leading-tight transition-colors sm:text-[14px]", k === x ? "border-[#D9B36A] bg-white/10" : "border-white/20 hover:border-white/45")}><Shape k={x} ink={k === x ? "#D9B36A" : "#cfc4b6"} className="h-11 w-11" />{tk(x)}</button>)}</div></fieldset>
              <div className="mt-5 max-w-xl"><label htmlFor={`${id}n`} className="block text-[15px] text-white/75">{t("name")}</label><input id={`${id}n`} value={n} maxLength={60} placeholder={t("namePh")} onChange={(e) => setN(e.target.value)} className={INPUT} /></div></div>
              <div className="min-w-0"><div className="mt-6 divide-y lg:mt-2 divide-white/12 border-y border-white/12">{Q.map((q) => <div key={q} role="group" aria-label={t(`q.${q}`)} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4"><span className="text-[17px]">{t(`q.${q}`)}</span><span className="flex w-full gap-2.5 sm:w-auto">{yes(q, true)}{yes(q, false)}</span></div>)}</div>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><button type="submit" disabled={!items || !s} className={GOLD_BTN}>{t("put")}</button>{bad && <p role="alert" className="text-[16px] text-[#F0A79A]">{bad === "failed" ? tm("failed") : t(bad)}</p>}</div></div>
            </form>
          )}
          {items && <Kept signed={signed} where={where} app={app} here={app ? "/hovapp/change" : "/venus/season"} className="mt-6" />}
        </div>
      </Opening>
      {items && <section>
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1"><h2 className={H2}>{t("rail")}</h2>{mine.length > 0 && <p className="text-[17px] opacity-75">{t("railX", { n: mine.length })}</p>}</div>
        {/* The rail: everything decided this season, by answer. */}
        <div aria-hidden="true" className="mt-9 h-2 rounded-full bg-linear-to-r from-[#8d6430] via-[#E8CB8F] to-[#8d6430]" />
        {mine.length === 0 ? <p className="mt-6 max-w-xl text-[17px] leading-relaxed opacity-85">{t("empty")}</p> : <div className="grid gap-x-10 sm:grid-cols-2 lg:flex lg:gap-x-8">{VERDICTS.map((v) => { const l = mine.filter((x) => x.data.v === v); return l.length ? (
          <div key={v} className="flex min-w-0 flex-col pt-1 max-sm:mt-6 lg:max-w-60 lg:flex-1"><ul>{l.map((x) => <li key={x.ref} className="group relative flex items-center gap-4 border-l-2 border-[#C9A46A]/40 py-3 pl-4 lg:flex-col lg:items-start lg:gap-1 lg:border-l-0 lg:pl-0"><Shape k={x.data.k} ink={INK[v]} className="h-16 w-16 shrink-0 lg:-mt-1 lg:h-24 lg:w-24" /><span className="min-w-0 flex-1 text-[16px] leading-snug break-words first-letter:uppercase lg:flex-none">{nm(x.data)}</span><button type="button" onClick={() => void drop(x.ref)} aria-label={`${t("remove")}: ${nm(x.data)}`} className="grid h-11 w-11 shrink-0 place-items-center opacity-55 hover:opacity-100 lg:absolute lg:top-2 lg:left-24"><Icon name="trash" className="h-4.5 w-4.5" /></button></li>)}</ul>
            <div className={cn("order-first pb-2 lg:order-none lg:mt-2 lg:border-t lg:pt-3 lg:pb-0", line)}><h3 className="font-display text-2xl leading-tight"><i aria-hidden="true" className="mr-2.5 inline-block h-3 w-3 rounded-full align-middle" style={{ background: INK[v] }} />{v === "mend" && !mend ? t("v.mend.offN") : t(`v.${v}.n`)}</h3>
            {v === "house" && tradeIn && <Link href="/trade-in" className="mt-1 inline-block min-h-11 content-center text-[15.5px] underline underline-offset-[5px] hover:text-gold">{t("toHouse")}</Link>}{v === "mend" && mend && <Link href={stain ? "/care/stains" : "/care"} className="mt-1 inline-block min-h-11 content-center text-[15.5px] underline underline-offset-[5px] hover:text-gold">{t(stain ? "toStain" : "toMend")}</Link>}</div></div>) : null; })}</div>}
      </section>}
      {before.length > 0 && <section className={cn("rounded-[22px] border p-6 sm:p-9", line)}><h2 className="font-display text-[clamp(1.8rem,4.6vw,2.6rem)] leading-tight">{t("beforeT")}</h2><p className="mt-3 max-w-2xl text-[17.5px] leading-relaxed">{t("before", { list: fmt.list(before.map((x) => nm(x.data))) })}</p></section>}
      {s && <>
        <section className="grid gap-x-16 gap-y-12 md:grid-cols-2">
          <div><h2 className={H2}>{t("whenT")}</h2>{moon && <p className="mt-5 text-[18px] leading-relaxed">{moon.now ? t("whenNow", { to: day(moon.to) }) : t("when", { from: day(moon.from), to: day(moon.to) })}</p>}
            <dl className="mt-8 text-[17px]">{([["in", "bring"], ["out", "away"]] as const).map(([h, x]) => <div key={h} className={cn("grid gap-x-6 gap-y-1 border-t py-5 sm:grid-cols-[7rem_minmax(0,1fr)]", line)}><dt className="text-gold">{t(h)}</dt><dd className="leading-relaxed">{t(`${x}.${s.n}`)}</dd></div>)}</dl></div>
          <div><h2 className={H2}>{t("storeT")}</h2><ul className={cn("mt-5 border-b", line)}>{(["1", "2", "3", "4"] as const).map((x) => <li key={x} className={cn("border-t py-4.5 text-[17px] leading-relaxed", line)}>{t(`tip.${x}`)}</li>)}</ul></div>
        </section>
        {path.length > 0 && <section><h2 className={H2}>{t("venusT")}</h2><p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("venusX")}</p>
          <ol className="mt-8 grid gap-x-14 md:grid-cols-2">{path.map((x, i) => { const g = SIGNS[x.sign]!; return <li key={i} className={cn("flex gap-5 border-t py-6", line)}><SignGlyph sign={g} variant="line" className="mt-1 h-8 w-8 shrink-0 text-gold" /><div><p className="font-display text-2xl leading-tight">{signs[g]}</p><p className="mt-0.5 text-[15.5px] tabular-nums opacity-70">{day(x.from)} – {day(x.to)}</p><p className="mt-2 text-[17px] leading-relaxed">{t(`venus.${g}`)}</p></div></li>; })}</ol></section>}
      </>}
    </div>
  );
}
