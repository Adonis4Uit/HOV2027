"use client";
/** /matrix/complete (switch «matrixPack»): everything that the pack opens, in one reading: the story of the person, her two styles, twelve years, her programs, the couple. Who pays is brought here. */
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { GOLD_BTN, Night, useBorn } from "@/components/cycles/kit";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import type { Program, StyleCfg } from "@/lib/arc-cfg";
import { cn } from "@/lib/cn";
import { ageOn, matrixPro, programsOf, yearCode } from "@/lib/matrix-pro";
import type { Payment } from "@/lib/settings";
import { Shot } from "./ArcStyle";
import { PACK_EVENT, usePrograms, useYear } from "./hooks";
import { PackGate } from "./PackGate";
import { PersonSpeech } from "./PersonSpeech";

type Wall = { n: number; name: string; words: string; img: string; hex: string[] }[];
const H = "font-display text-[clamp(2.2rem,5.6vw,3.8rem)] leading-[1] text-balance", ROWS = ["speech", "years", "couple", "programs", "occ", "top"] as const;
export function WholeMatrix({ wall, list, payment, free, app }: { wall: Wall; /** Names only, from the server. */ list: Program[]; payment: Payment; free: StyleCfg["free"]; app?: boolean }) {
  const t = useTranslations("WholeMatrix"), tp = useTranslations("Programs"), ty = useTranslations("YearCode"), b = useBorn(), line = app ? "border-white/15" : "border-hairline", [fresh, setFresh] = useState(false);
  const m = useMemo(() => (b.born ? matrixPro(b.born.date) : null), [b.born]), mine = useMemo(() => (m ? programsOf(m, list) : []), [m, list]), age = b.born ? ageOn(b.born.date) : 0, years = useMemo(() => (m ? Array.from({ length: 12 }, (_, i) => yearCode(m, age + i)) : []), [m, age]);
  const pr = usePrograms(mine.map((x) => x.p.k.join("-"))), yr = useYear(years.flatMap((y) => [y.what, y.sum])), full = !!pr.v?.full, T = yr.v?.t, from = b.born ? Number(b.born.date.slice(0, 4)) : 0, to = (site: string, inApp: string) => (app ? inApp : site), nm = (n: number) => wall[n - 1]!;
  useEffect(() => { if (new URLSearchParams(window.location.search).has("opened")) { setFresh(true); window.dispatchEvent(new Event(PACK_EVENT)); } }, []);
  const count: Record<(typeof ROWS)[number], number> = { speech: 2, couple: 0, years: free.years, programs: free.programs, occ: free.occ, top: free.top };
  const gate = <PackGate payment={payment} app={app} here={to("/matrix/complete", "/hovapp/matrix-complete")} line={line} img={nm(m?.A ?? 3).img} quiet />;
  return (
    <div className="space-y-16 md:space-y-24">
      <div>
        {fresh && full && <p role="status" className="hov-two-in mb-5 flex items-center gap-3 rounded-[18px] border border-gold bg-gold/15 px-5 py-4 text-[18px]"><Icon name="check" className="h-5 w-5 shrink-0 text-gold" />{t("thanks")}</p>}
        <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#4a3110" pic="tile.arcstyle">
          {m ? <>
            <p className="mt-5 font-display text-[clamp(2.4rem,7.4vw,4.6rem)] leading-[0.98] text-balance">{t("big", { a: m.A, e: m.E })}</p>
            <nav aria-label={t("index")} className="mt-7 flex flex-wrap gap-2.5">{(["speech", "look", "years", ...(mine.length ? ["programs" as const] : []), "couple"] as const).map((k) => <a key={k} href={`#wm-${k}`} className="inline-flex min-h-12 items-center rounded-full border border-white/30 px-5 text-[16.5px] transition-colors hover:border-[#E8CB8F] hover:text-[#E8CB8F]">{t(`c.${k}`)}</a>)}</nav>
          </> : undefined}
        </Night>
      </div>

      {pr.v && !full && <>
        {gate}
        <section>
          <h2 className={H}>{t("cmpT")}</h2>
          <table className="mt-8 w-full table-fixed border-collapse text-left text-[16.5px] sm:text-[18px]">
            <thead><tr><td className="w-[40%] sm:w-1/2" /><th scope="col" className="pb-3 pr-2 font-normal opacity-75">{t("cmpFree")}</th><th scope="col" className="rounded-t-[16px] bg-gold/15 px-3 pt-3 pb-3 font-normal text-gold sm:px-5">{t("cmpFull")}</th></tr></thead>
            <tbody>{ROWS.map((k) => <tr key={k} className={cn("border-t align-top", line)}><th scope="row" className="py-4 pr-3 font-normal leading-snug">{t(`r.${k}`)}</th><td className="py-4 pr-2 leading-snug opacity-75">{t(`f.${k}`, { n: count[k] })}</td><td className="bg-gold/15 px-3 py-4 leading-snug sm:px-5">{t(`w.${k}`)}</td></tr>)}</tbody>
          </table>
        </section>
      </>}

      {m && b.born && <>
        <div id="wm-speech" className="scroll-mt-28"><PersonSpeech date={b.born.date} app={app} /></div>

        <section id="wm-look" className="scroll-mt-28">
          <h2 className={H}>{t("c.look")}</h2><p className="mt-4 max-w-2xl text-[18px] leading-relaxed">{t("lookX")}</p>
          <div className="mt-9 grid gap-x-8 gap-y-12 sm:grid-cols-2">{[...new Set([m.A, m.E])].map((n) => (
            <Link key={n} href={`${to("/matrix/style", "/hovapp/arc-style")}/${n}`} className="group block min-w-0">
              <Shot src={nm(n).img} alt={nm(n).name} sizes="(min-width: 640px) 560px, 92vw" className="aspect-[4/5] w-full rounded-[24px]" />
              <span className="mt-3 flex h-2.5 overflow-hidden rounded-full" aria-hidden>{nm(n).hex.map((c, i) => <span key={i} className="flex-1" style={{ background: c }} />)}</span>
              <span className="mt-4 block font-display text-[clamp(1.9rem,4.6vw,2.8rem)] leading-tight">{n} · {nm(n).name}</span><span className="mt-1 block text-[17px] text-gold">{nm(n).words}</span>
              <span className="mt-4 inline-flex min-h-12 items-center gap-3 rounded-full border border-gold px-6 text-[17px] transition-colors group-hover:bg-gold/15">{t("lookGo")}<Icon name="arrow" className="h-4 w-4" /></span>
            </Link>))}</div>
        </section>

        <section id="wm-years" className="scroll-mt-28">
          <h2 className={H}>{t("c.years")}</h2><p className="mt-4 max-w-2xl text-[18px] leading-relaxed">{t("yearsX")}</p>
          {yr.bad && !T ? <p role="alert" className="mt-6 text-[17px]">{t("bad")} <button type="button" onClick={yr.again} className="underline underline-offset-[6px] hover:text-gold">{t("again")}</button></p> : (
            <ol className="mt-9">{years.map((y, i) => { const open = full || i < free.years; return (
              <li key={y.age} className={cn("grid gap-x-14 gap-y-3 border-t py-7 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]", line)}>
                <div><p className="text-[16.5px] text-gold">{from + y.age}–{from + y.age + 1} · {ty("age", { n: y.age })}{i === 0 ? ` · ${t("now")}` : ""}</p><p className="mt-1 font-display text-[2rem] leading-none tabular-nums">{y.what} <span className="opacity-40">+</span> {y.why} <span className="opacity-40">=</span> {y.sum}</p></div>
                {open ? <div className="max-w-2xl text-[17.5px] leading-relaxed"><p className="font-display text-[1.55rem] leading-tight">{T?.[y.sum]?.name ?? "…"}</p><p className="mt-2.5">{T?.[y.what]?.a}</p><p className="mt-2 opacity-85">{T?.[y.sum]?.o}</p></div> : <a href="#pack" className="inline-flex min-h-11 items-center gap-2.5 self-center text-[16.5px] underline decoration-gold underline-offset-[6px]"><Icon name="lock" className="h-4 w-4 shrink-0 text-gold" />{tp("shut")}</a>}
              </li>); })}</ol>)}
        </section>

        {mine.length > 0 && <section id="wm-programs" className="scroll-mt-28">
          <h2 className={H}>{t("c.programs")}</h2>
          <ul className="mt-9">{mine.map((x) => { const p = pr.v?.list.find((z) => z.k.join() === x.p.k.join()) ?? x.p; return (
            <li key={p.k.join("-")} className={cn("border-t py-8", line)}>
              <p className="font-display text-[1.8rem] leading-none text-gold tabular-nums">{p.k.join(" · ")}</p><h3 className="mt-2 font-display text-[clamp(1.8rem,4.4vw,2.5rem)] leading-tight">{p.n}</h3>
              {p.p ? <div className="mt-5 grid gap-x-14 gap-y-5 md:grid-cols-2"><p className="text-[18px] leading-relaxed"><span className="block text-[16px] text-gold">{tp("light")}</span>{p.p}</p><p className="text-[18px] leading-relaxed"><span className="block text-[16px] opacity-70">{tp("shadow")}</span>{p.m}</p></div> : <a href="#pack" className="mt-4 inline-flex min-h-11 items-center gap-2.5 text-[16.5px] underline decoration-gold underline-offset-[6px]"><Icon name="lock" className="h-4 w-4 text-gold" />{tp("shut")}</a>}
            </li>); })}</ul>
        </section>}

        <section id="wm-couple" className={cn("grid scroll-mt-28 items-center gap-6 rounded-[26px] border p-7 sm:p-10 md:grid-cols-[minmax(0,1fr)_auto]", line)}>
          <div><h2 className="font-display text-[clamp(1.9rem,4.6vw,2.8rem)] leading-tight">{t("c.couple")}</h2><p className="mt-2 max-w-xl text-[17.5px] leading-relaxed">{t("coupleX")}</p></div>
          <Link href={`${to("/matrix/year-code", "/hovapp/year-code")}#two`} className={GOLD_BTN}>{t("coupleGo")}</Link>
        </section>
        {full && !app && <button type="button" onClick={() => window.print()} className="inline-flex min-h-13 items-center gap-3 rounded-full border border-gold px-6 text-[17px] transition-colors hover:bg-gold/15 print:hidden">{t("print")}</button>}
      </>}
    </div>
  );
}
