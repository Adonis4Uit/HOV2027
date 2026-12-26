"use client";
// E100 (switch «threeTongues»): one date read by the numbers, the Matrix and the Arcana. First what all three say, then each in its own words, then who speaks of what.
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { BornForm, useBorn } from "@/components/cycles/kit";
import { GOLD_BTN, H2, lineOf } from "@/components/mine/kit";
import { lifeAndSoul } from "@/components/tarot/YouCards";
import { ShareButton } from "@/components/ui/ShareButton";
import { Link } from "@/i18n/navigation";
import type { DeepTexts } from "@/lib/brain/matrix-deep";
import type { NumTexts } from "@/lib/brain/number-deep";
import { cn } from "@/lib/cn";
import { matrixPro } from "@/lib/matrix-pro";
import { threeTongues } from "@/lib/number-deep";
import { numerology } from "@/lib/numerology";
import { escSheet, printSheet } from "@/lib/print-sheet";
import { track } from "@/lib/track";
import { DoorCard, useArc, useDay } from "./bits";

type Tongue = "num" | "mat" | "arc";
const INK: Record<Tongue, string> = { num: "#8fb4d9", mat: "#d9788a", arc: "#C9A46A" }, WHO: Tongue[] = ["num", "mat", "arc"];
const CSS = "@page{size:A4;margin:15mm}h1{font-weight:400;font-size:28px;margin:0}.d{margin:4px 0 16px;font-size:15px}.m{font-size:19px;line-height:1.45;border-top:1px solid #999;border-bottom:1px solid #999;padding:12px 0}.r{padding:13px 0;font-size:14px;line-height:1.55;break-inside:avoid}.r h2{font-weight:400;font-size:21px;margin:0 0 5px}.r p{margin:0 0 6px}.f{margin-top:18px;font-size:12px}";
export function ThreeTongues({ texts, num, app }: { texts: DeepTexts; num: NumTexts; app?: boolean }) {
  const t = useTranslations("ThreeTongues"), tb = useTranslations("Born"), b = useBorn(), date = b.born?.date ?? "", line = lineOf(app), day = useDay(), arc = useArc();
  const r = useMemo(() => {
    if (!date) return null;
    const n = numerology(date), m = matrixPro(date), a = lifeAndSoul(date), s = threeTongues([n.lifePath, n.birthday], [m.E, m.A, m.D], [a.life, a.soul]);
    return { n, m, a, s };
  }, [date]);
  const name = (k: string) => num.say[`theme.${k}.t`] ?? "", cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
  const parts = r && ([
    { k: "num", big: String(r.n.lifePath), sub: t("numSub", { a: r.n.lifePath, b: r.n.birthday }), p: [num.n[r.n.lifePath]?.is, num.n[r.n.birthday]?.gift], href: app ? "/hovapp/number-chart" : "/numerology/chart" },
    { k: "mat", big: "", sub: t("matSub", { a: arc.label(r.m.E) }), p: [texts.arc[r.m.E]?.is, texts.arc[r.m.A]?.gift], href: app ? "/hovapp/matrix-deep" : "/matrix/deep", card: r.m.E },
    { k: "arc", big: "", sub: r.a.life === r.a.soul ? t("arcOne", { a: arc.label(r.a.life) }) : t("arcSub", { a: arc.label(r.a.life), b: arc.label(r.a.soul) }), p: [texts.arc[r.a.life]?.purpose, texts.arc[r.a.soul]?.lesson], href: app ? "/hovapp/you" : "/tarot/you", card: r.a.life },
  ] as { k: Tongue; big: string; sub: string; p: (string | undefined)[]; href: string; card?: number }[]);
  const all = r?.s.all ?? [], two = r ? r.s.two.slice(0, all.length ? 3 : 4) : [], pair = (q: { a: number; b: number; c: number }) => t(`pair.${q.a ? (q.b ? "nm" : "na") : "ma"}`);
  const print = () => { if (!r || !parts) return; track("mthree.print"); printSheet(`<h1>${escSheet(t("title"))}</h1><p class="d">${escSheet(day(date))}</p><div class="m">${all.length ? all.slice(0, 2).map((q) => `<p><b>${escSheet(cap(name(q.k)))}.</b> ${escSheet(num.say[`theme.${q.k}.x`] ?? "")}</p>`).join("") : `<p>${escSheet(t("noneX"))}</p>`}${two.map((q) => `<p>${escSheet(pair(q))}: ${escSheet(name(q.k))}</p>`).join("")}</div>${parts.map((q) => `<div class="r"><h2>${escSheet(t(q.k))}</h2><p>${escSheet(q.sub)}</p>${q.p.filter(Boolean).map((s) => `<p>${escSheet(s!)}</p>`).join("")}</div>`).join("")}<p class="f">House of Venus · houseofvenus.pl</p>`, CSS); };
  return (
    <div className="space-y-16 md:space-y-24">
      <div className="relative overflow-hidden rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#3a1a33_0%,#160d14_62%)] p-6 text-[#F3E9DD] sm:p-10 lg:p-14">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]"><div className="min-w-0"><h1 className="font-display text-[clamp(2.7rem,8.5vw,5rem)] leading-[0.95] text-balance">{t("title")}</h1><p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{t("lead")}</p>
          {!r || b.edit ? <BornForm b={b} button={t("go")} dateOnly /> : <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-1"><p className="font-display text-[1.7rem] leading-tight">{day(date)}</p><button type="button" onClick={() => b.setEdit(true)} className="min-h-12 text-[16px] text-[#E8CB8F] underline underline-offset-[6px]">{tb("change")}</button></div>}</div>
          <Rings label={{ num: t("num"), mat: t("mat"), arc: t("arc") }} v={r ? [`${r.n.lifePath}`, `${r.m.E}`, `${r.a.life}`] : ["", "", ""]} mid={r ? all.length || two.length : 0} full={!!all.length} /></div>
      </div>
      {r && parts && <>
        <section aria-live="polite"><h2 className={H2}>{t(all.length ? "allT" : "noneT")}</h2>
          {all.length ? <div className={cn("mt-8 border-b", line)}>{all.slice(0, 2).map((q) => <div key={q.k} className={cn("grid gap-x-12 gap-y-3 border-t py-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]", line)}><h3 className="font-display text-[clamp(2rem,5vw,3.2rem)] leading-[1.02] text-gold text-balance">{cap(name(q.k))}</h3><p className="max-w-2xl text-[clamp(1.12rem,2vw,1.35rem)] leading-[1.6]">{num.say[`theme.${q.k}.x`]}</p></div>)}</div>
            : <p className="mt-5 max-w-2xl text-[18px] leading-[1.65]">{t("noneX")}</p>}
          {two.length > 0 && <div className="mt-9"><h3 className="font-display text-[1.6rem] leading-tight">{t("twoT")}</h3><ul className="mt-4 max-w-3xl">{two.map((q) => <li key={q.k} className={cn("flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 border-t py-4 text-[18px]", line)}><span>{cap(name(q.k))}</span><span className="text-[16px] opacity-75">{pair(q)}</span></li>)}</ul></div>}
        </section>
        <section><h2 className={H2}>{t("ownT")}</h2><div className={cn("mt-8 border-b", line)}>{parts.map((q) => (
          <article key={q.k} className={cn("grid grid-cols-[84px_minmax(0,1fr)] items-start gap-x-6 gap-y-5 border-t py-9 sm:grid-cols-[130px_minmax(0,1fr)] sm:gap-x-10", line)}>
            {q.card ? <DoorCard n={q.card} app={app} sizes="130px" /> : <p className="font-display text-[5.2rem] leading-[0.8] text-gold sm:text-[8rem]">{q.big}</p>}
            <div className="min-w-0"><h3 className="font-display text-[clamp(1.6rem,3.6vw,2.2rem)] leading-tight">{t(q.k)}</h3><p className="mt-1.5 text-[16.5px] leading-snug opacity-75">{q.sub}</p><div className="mt-4 max-w-2xl space-y-3 text-[18px] leading-[1.65]">{q.p.map((s, i) => s && <p key={i}>{s}</p>)}</div><Link href={q.href} className="mt-3 inline-flex min-h-12 items-center text-[17px] underline underline-offset-[6px] hover:text-gold">{t(`${q.k}Go`)}</Link></div>
          </article>))}</div></section>
        <section><h2 className={H2}>{t("mapT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("mapX")}</p>
          <table className="mt-7 w-full max-w-4xl border-collapse text-left"><thead><tr><th scope="col"><span className="sr-only">{t("theme")}</span></th>{WHO.map((k) => <th key={k} scope="col" className="w-[21%] pb-3 text-center text-[15.5px] leading-tight font-normal sm:w-[17%] sm:text-[16.5px]">{t(k)}</th>)}</tr></thead>
            <tbody>{r.s.list.map((q) => <tr key={q.k} className={cn("border-t", line)}><th scope="row" className={cn("py-3.5 pr-3 text-[16.5px] leading-snug font-normal sm:text-[18px]", !q.who && "opacity-55")}>{cap(name(q.k))}</th>{([q.a, q.b, q.c]).map((v, i) => <td key={i} className="py-3.5 text-center align-middle">{v > 0 ? <span role="img" aria-label={t("says")} className="inline-block rounded-full align-middle" style={{ width: 9 + Math.min(v, 3.5) * 6, height: 9 + Math.min(v, 3.5) * 6, background: INK[WHO[i]!] }} /> : <span className="sr-only">{t("silent")}</span>}</td>)}</tr>)}</tbody></table>
          <div className="mt-10 flex flex-wrap items-center gap-4"><button type="button" onClick={print} className={GOLD_BTN}>{t("print")}</button><ShareButton title={t("title")} className="min-h-14" /></div>
          <p className="mt-6 max-w-2xl text-[15.5px] leading-relaxed opacity-70">{t("here")}</p></section>
      </>}
    </div>
  );
}
/** Three rings that meet: the numbers above, the Matrix and the Arcana below; the light in the middle is what they share. */
function Rings({ label, v, mid, full }: { label: Record<Tongue, string>; v: string[]; mid: number; full: boolean }) {
  const at: [number, number][] = [[200, 142], [142, 242], [258, 242]], num: [number, number][] = [[200, 92], [98, 272], [302, 272]], lab: [number, number][] = [[200, 20], [98, 382], [302, 382]];
  return <svg viewBox="0 0 400 400" aria-hidden className="mx-auto w-full max-w-[400px]">{at.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="108" fill={INK[WHO[i]!]} fillOpacity=".2" stroke={INK[WHO[i]!]} strokeWidth="1.6" />)}{mid > 0 && <circle cx="200" cy="209" r={full ? 34 : 13} fill="#F6E3B8" opacity={full ? 0.95 : 0.5} className="transition-all duration-700" />}{num.map(([x, y], i) => <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="50" fill="#F3E9DD" className="font-display">{v[i]}</text>)}{lab.map(([x, y], i) => <text key={i} x={x} y={y} textAnchor="middle" fontSize="17" fill="#F3E9DD">{label[WHO[i]!]}</text>)}</svg>;
}
