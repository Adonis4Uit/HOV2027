"use client";
/** /matrix/programs (switch «matrixPrograms»): the groups of three numbers that a Matrix carries, read in the light and in the shadow; then the whole list. */
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Night, useBorn } from "@/components/cycles/kit";
import { Icon } from "@/components/icons/Icon";
import type { Program } from "@/lib/arc-cfg";
import { cn } from "@/lib/cn";
import { matrixPro, programsOf } from "@/lib/matrix-pro";
import type { Payment } from "@/lib/settings";
import { usePrograms } from "./hooks";
import { PackBar, PackGate } from "./PackGate";

const H = "font-display text-[clamp(2.1rem,5.2vw,3.4rem)] leading-[1.02] text-balance", KINDS = ["love", "family", "work", "money", "soul"] as const;
export function ProgramsPage({ list, payment, app }: { /** Names only, from the server. */ list: Program[]; payment: Payment; app?: boolean }) {
  const t = useTranslations("Programs"), b = useBorn(), line = app ? "border-white/15" : "border-hairline", [kind, setKind] = useState<"" | (typeof KINDS)[number]>("");
  const mine = useMemo(() => (b.born ? programsOf(matrixPro(b.born.date), list) : null), [b.born, list]), q = usePrograms((mine ?? []).map((x) => x.p.k.join("-"))), text = (p: Program) => q.v?.list.find((x) => x.k.join() === p.k.join()) ?? p, shown = kind ? list.filter((x) => x.b === kind) : list;
  const Row = ({ p, at }: { p: Program; at?: string[] }) => { const x = text(p); return (
    <li className={cn("border-t py-8", line)}>
      <p className="font-display text-[clamp(1.6rem,4vw,2.2rem)] leading-none text-gold tabular-nums">{p.k.join(" · ")}</p>
      <h3 className="mt-2 font-display text-[clamp(1.8rem,4.6vw,2.7rem)] leading-tight">{x.n}</h3>
      <p className="mt-1 text-[16px] opacity-75">{t(`b.${p.b}`)}{at?.length ? ` · ${t("found", { where: at.map((k) => t.has(`at.${k}`) ? t(`at.${k}`) : t("at.other")).filter((v, i, a) => a.indexOf(v) === i).join(", ") })}` : ""}</p>
      {x.p ? <div className="mt-5 grid gap-x-14 gap-y-5 md:grid-cols-2"><p className="text-[18px] leading-relaxed"><span className="block text-[16px] text-gold">{t("light")}</span>{x.p}</p><p className="text-[18px] leading-relaxed"><span className="block text-[16px] opacity-70">{t("shadow")}</span>{x.m}</p></div> : <a href="#pack" className="mt-4 inline-flex min-h-11 items-center gap-2.5 text-[16.5px] underline decoration-gold underline-offset-[6px]"><Icon name="lock" className="h-4 w-4 text-gold" />{t("shut")}</a>}
    </li>); };
  return (
    <div className="space-y-16 md:space-y-24">
      <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#3b1430" pic="tile.programs">
        {mine ? <><p className="mt-5 font-display text-[clamp(2.3rem,7vw,4.2rem)] leading-[1] text-balance">{mine.length ? t("count", { n: mine.length }) : t("none")}</p><p className="mt-4 max-w-xl text-[18px] leading-relaxed text-white/85">{t(mine.length ? "countX" : "noneX")}</p></> : undefined}
      </Night>
      <PackBar app={app} />
      {!!mine?.length && <ul className="hov-two-in">{mine.map((x) => <Row key={x.p.k.join("-")} p={x.p} at={x.at} />)}</ul>}
      {q.bad && <p role="alert" className="text-[17px]">{t("bad")} <button type="button" onClick={q.again} className="underline underline-offset-[6px] hover:text-gold">{t("again")}</button></p>}
      <section><h2 className={H}>{t("whatT")}</h2><div className="mt-5 grid gap-x-14 gap-y-5 text-[18px] leading-relaxed md:grid-cols-2"><p>{t("what1")}</p><p>{t("what2")}</p></div></section>
      <PackGate payment={payment} app={app} here={app ? "/hovapp/programs" : "/matrix/programs"} line={line} />
      <section>
        <h2 className={H}>{t("allT", { n: list.length })}</h2>
        <div role="group" aria-label={t("filter")} className="mt-6 flex flex-wrap gap-2.5">{(["", ...KINDS] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={cn("min-h-12 rounded-full border px-5 text-[16px] transition-colors", kind === k ? "border-gold bg-gold/15" : cn(line, "hover:border-gold"))}>{k ? t(`b.${k}`) : t("allK")}</button>)}</div>
        <ul className="mt-8">{shown.map((p) => <Row key={p.k.join("-")} p={p} />)}</ul>
      </section>
    </div>
  );
}
