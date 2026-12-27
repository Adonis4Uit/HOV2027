"use client";
// G42 (switch «plainPortrait»): the Matrix for those who do not believe in it: a portrait of a character in plain words, to be checked line by line.
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Night, useBorn } from "@/components/cycles/kit";
import { useArcTexts } from "@/components/matrix/Side";
import { H2, lineOf } from "@/components/mine/kit";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { matrixPro, type ProKey } from "@/lib/matrix-pro";
import { track } from "@/lib/track";
import { full } from "./bits";

/** Part → where it is read in the Matrix and which texts it takes; none of these names a card. */
const PARTS = [["core", "E", []], ["talent", "B", ["gift"]], ["work", "C", ["ro", "pa"]], ["money", "money", ["mi", "mo"]], ["near", "love", ["li", "lo"]], ["loop", "D", ["kn", "un"]], ["step", "personal", ["pd"]]] as const satisfies readonly (readonly [string, ProKey, readonly string[]])[];
type Fit = "yes" | "half" | "no";
export function PlainPortrait({ app }: { app?: boolean }) {
  const t = useTranslations("PlainPortrait"), b = useBorn(), book = useArcTexts(), line = lineOf(app), [fit, setFit] = useState<Partial<Record<string, Fit>>>({}), m = useMemo(() => (b.born ? matrixPro(b.born.date) : null), [b.born]);
  const say = (n: number, k: string) => full(book?.[n]?.[k] ?? "…"), low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1), /** With its space, and in Polish the comma before «że» and «żeby». */ bare = (n: number, k: string) => { const x = low(book?.[n]?.[k] ?? "…").replace(/[.]$/, ""); return `${/^że(by)? /.test(x) ? "," : ""} ${x}`; }, done = PARTS.filter(([k]) => fit[k]).length, hits = PARTS.reduce((a, [k]) => a + (fit[k] === "yes" ? 1 : fit[k] === "half" ? 0.5 : 0), 0);
  return (
    <div className="space-y-14 md:space-y-20">
      <Night pic="portrait" b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#26343f">
        {m ? <div className="mt-6 max-w-3xl"><p className="font-display text-[clamp(1.7rem,4.6vw,2.9rem)] leading-[1.12] text-balance">{t("core", { wa: bare(m.E, "wa"), fe: bare(m.E, "fe") })}</p><p className="mt-6 text-[17.5px] leading-relaxed text-white/80">{t("sub")}</p></div> : undefined}
      </Night>
      {m && <section className="mx-auto max-w-4xl">
        <div>{PARTS.map(([k, p, texts]) => { const n = m[p]; return (
          <article key={k} className={cn("grid gap-x-10 gap-y-3 border-t py-9 md:grid-cols-[13rem_minmax(0,1fr)]", line)}><h2 className="font-display text-[1.75rem] leading-tight">{t(`h.${k}`)}</h2>
            <div className="min-w-0"><p className="text-[18.5px] leading-[1.7]">{k === "core" ? m.A === m.E ? t("coreSame") : t("coreX", { wa: bare(m.A, "wa"), fe: bare(m.A, "fe") }) : texts.map((x) => (x === "ro" || x === "pa" ? `${t(x)} ${low(say(n, x))}` : say(n, x))).join(" ")}</p>
              <div role="group" aria-label={t("isIt")} className="mt-5 flex flex-wrap gap-2">{(["yes", "half", "no"] as const).map((v) => <button key={v} type="button" aria-pressed={fit[k] === v} onClick={() => { setFit((f) => ({ ...f, [k]: v })); track("plain.fit"); }} className={cn("min-h-11 rounded-full border px-4.5 text-[16px] transition-colors", fit[k] === v ? "border-gold bg-gold/18" : cn(line, "hover:border-gold/60"))}>{t(`fit.${v}`)}</button>)}</div></div></article>); })}</div>
        {done === PARTS.length && <p role="status" className={cn("border-t pt-9 font-display text-[clamp(1.6rem,4.4vw,2.4rem)] leading-snug text-balance", line)}>{t(hits >= 5 ? "much" : hits >= 3 ? "some" : "little", { n: hits, of: PARTS.length })}</p>}
      </section>}
      <section className={cn("grid gap-x-14 gap-y-5 border-t pt-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]", line)}><h2 className={H2}>{t("howT")}</h2><div className="space-y-4 text-[17.5px] leading-relaxed"><p>{t("how1")}</p><p>{t("how2")}</p><p><Link href={app ? "/hovapp/my-matrix" : "/matrix"} className="text-gold underline underline-offset-[6px]">{t("more")}</Link></p></div></section>
    </div>
  );
}
