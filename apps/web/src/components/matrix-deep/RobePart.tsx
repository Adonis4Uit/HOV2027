"use client";
// F35 (switch «matrixRobe»): the same arcanum in nine places. What it means depends on where it stands; the places where it stands in her Matrix are marked.
import { CardName } from "@/components/matrix/CardName";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { H2, lineOf } from "@/components/mine/kit";
import { cn } from "@/lib/cn";
import type { ProKey } from "@/lib/matrix-pro";
import { track } from "@/lib/track";
import { DoorCard, full, split, useArc } from "./bits";
import type { PartProps } from "./parts";

const PLACES: { k: string; f: string; at: ProKey[] }[] = [
  { k: "centre", f: "is", at: ["E"] }, { k: "face", f: "plus", at: ["A"] }, { k: "gift", f: "gift", at: ["B"] }, { k: "money", f: "mi", at: ["C", "C1", "C2", "money"] }, { k: "love", f: "li", at: ["D2", "balance", "love"] },
  { k: "work", f: "ro", at: ["C3", "D3"] }, { k: "tail", f: "lesson", at: ["D", "D1"] }, { k: "family", f: "family", at: ["F", "G", "H", "I"] }, { k: "aim", f: "purpose", at: ["personal", "social", "spiritual"] },
];
export function RobePart({ x, m, app }: PartProps) {
  const t = useTranslations("MatrixRobe"), arc = useArc(), line = lineOf(app), [n, setN] = useState(m.E), a = x.arc[n]!, mine = PLACES.filter((p) => p.at.some((k) => m[k] === n)).length;
  useEffect(() => setN(m.E), [m.E]);
  return (
    <section>
      <h2 className={H2}>{t("title")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("lead")}</p>
      <div role="group" aria-label={t("pick")} className="mt-8 flex flex-wrap gap-1.5">{Array.from({ length: 22 }, (_, i) => i + 1).map((i) => <button key={i} type="button" aria-pressed={i === n} aria-label={arc.label(i)} title={arc.label(i)} onClick={() => { setN(i); track("mdeep.robe2"); }} className={cn("h-11 min-w-11 rounded-full border px-2 font-display text-[1.15rem] leading-none tabular-nums transition-colors", i === n ? "border-gold bg-gold text-[#1A0A14]" : cn(line, "hover:border-gold"))}>{i}</button>)}</div>
      <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[210px_minmax(0,1fr)]">
        <div className="grid grid-cols-[110px_minmax(0,1fr)] items-center gap-5 self-start lg:sticky lg:top-28 lg:block"><DoorCard n={n} app={app} sizes="210px" /><div className="min-w-0 lg:mt-5"><h3 className="font-display text-[clamp(1.6rem,4vw,2.1rem)] leading-tight"><CardName t={arc.name(n)} /></h3><p className="mt-2 text-[16px] leading-snug opacity-75">{t("mine", { n: mine })}</p></div></div>
        <ol key={n} className={cn("hov-two-in min-w-0 border-b", line)}>{PLACES.map((p) => { const own = p.at.some((k) => m[k] === n), [, say] = split(a[p.f] ?? ""); return (
          <li key={p.k} className={cn("border-t py-6", line)}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1"><h4 className="font-display text-[1.45rem] leading-tight">{t(`p.${p.k}` as "p.centre")}</h4>{own && <span className="text-[15.5px] text-gold">{t("here")}</span>}</div>
            <p className="mt-1 text-[16px] leading-snug opacity-70">{t(`w.${p.k}` as "w.centre")}</p>
            <p className="mt-3 max-w-2xl text-[17.5px] leading-relaxed">{full(say)}</p>
          </li>); })}</ol>
      </div>
    </section>
  );
}
