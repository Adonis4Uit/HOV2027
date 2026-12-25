"use client";
// C13 (switch «venusCabin»): Venus in hand luggage: three days, eight pieces, ten looks for each sign, with the list to tick.
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { cabinOf, DAYS3, LOOKS10 } from "@/lib/venus-rooms";
import { Garment } from "./Garment";
import { type RoomData, RoomTop, useNames, usePick } from "./rooms";

const KEY = "hov.cabin.v1";
export function CabinCase({ suitcase, ...d }: RoomData & { suitcase?: boolean }) {
  const t = useTranslations("CabinCase"), n = useNames(), [s, pick, mine, ready] = usePick(), line = lineOf(d.app), eight = cabinOf(s, d.traits[s].colours.slice(0, 6)), shoes = eight[7]!, [done, setDone] = useState<string[]>([]);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as { s: string; done: string[] } | null; setDone(v?.s === s ? v.done : []); } catch { setDone([]); } }, [s]);
  const flip = (id: string) => setDone((x) => { const next = x.includes(id) ? x.filter((y) => y !== id) : [...x, id]; try { localStorage.setItem(KEY, JSON.stringify({ s, done: next })); } catch { /* storage blocked */ } return next; });
  const count = eight.filter((p) => done.includes(p.id)).length;
  return (
    <div data-sign-wait={ready ? undefined : ""} className="space-y-14 md:space-y-20">
      <RoomTop title={t("title")} lead={t("lead")} d={d} sign={s} pick={pick} mine={mine} label={t("ring")} />
      <section>
        <h2 className={H2}>{t("for", { sign: d.signsIn[s] })}</h2><p className="mt-4 max-w-2xl text-[18px] leading-relaxed">{t(`s.${s}.case`)}</p>
        <div className="mt-8 rounded-[26px] border-[3px] border-[#7A3B2A] bg-[#E9DCC6] p-4 text-[#2A1A20] shadow-[inset_0_0_0_6px_#c9a27c55] sm:p-7">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">{eight.map((p) => { const yes = done.includes(p.id); return <li key={p.id}><button type="button" aria-pressed={yes} onClick={() => flip(p.id)} className={cn("relative block h-full w-full rounded-[18px] border-2 p-3 pb-4 text-center transition-colors", yes ? "border-[#8A5E1F] bg-white" : "border-transparent bg-white/55 hover:border-[#8A5E1F]/50")}><Garment p={p} className="mx-auto h-24 w-24 sm:h-28 sm:w-28" /><span className="mt-2 block text-[16px] leading-tight">{n.name(p)}</span><span className="mt-0.5 block text-[14.5px] text-[#5b4550]">{n.cloth(p)}</span>{yes && <span aria-hidden className="absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-full bg-[#8A5E1F] text-white"><Icon name="check" className="h-4 w-4" /></span>}</button></li>; })}</ul>
          <p aria-live="polite" className="mt-5 text-center text-[16.5px]">{count === 8 ? t("ready") : t("count", { n: count })}</p>
        </div>
      </section>
      <section><h2 className={H2}>{t("tenT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("tenX", { shoes: n.type(shoes) })}</p>
        <div className="mt-9 space-y-10">{DAYS3.map((day, i) => <div key={i}><h3 className="font-display text-[clamp(1.6rem,4.4vw,2.2rem)] leading-tight">{t("day", { n: i + 1 })}</h3><ul className={cn("mt-4 grid grid-cols-2 gap-x-4 gap-y-7 md:gap-x-6", day.length === 4 ? "md:grid-cols-4" : "md:grid-cols-3")}>{day.map((k) => { const look = LOOKS10[k].map((x) => eight[x]!); return <li key={k} className={cn("border-t pt-4", line, day.length === 3 && "last:col-span-2 md:last:col-span-1")}><span className="flex h-32 items-center justify-center rounded-2xl bg-[#F4ECDF] px-2">{look.map((p, j) => <Garment key={p.id} p={p} className={cn("h-20 w-20 shrink-0 sm:h-24 sm:w-24", j > 0 && "-ml-7")} />)}</span><span className="mt-3 block font-display text-[clamp(1.25rem,3.6vw,1.6rem)] leading-tight">{t(`m.${k}`)}</span><span className="mt-1 block text-[15.5px] leading-snug opacity-75 first-letter:uppercase">{look.map((p) => n.type(p)).join(", ")}</span></li>; })}</ul></div>)}</div></section>
      <section className={cn("grid gap-6 border-t pt-10 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-14", line)}><h2 className={H2}>{t("tipsT")}</h2><div className="max-w-2xl"><p className="font-display text-[clamp(1.4rem,3.8vw,1.8rem)] leading-snug text-gold">{t(`s.${s}.extra`)}</p><ul className="mt-5">{(["1", "2", "3"] as const).map((x) => <li key={x} className={cn("border-t py-4 text-[17.5px] leading-relaxed", line)}>{t(`tips.${x}`)}</li>)}</ul>{suitcase && <Link href={d.app ? "/hovapp/suitcase" : "/wardrobe#suitcase"} className="mt-2 inline-flex min-h-12 items-center gap-2.5 text-[16.5px] text-gold underline underline-offset-[6px]">{t("long")}<Icon name="arrow" className="h-4 w-4" /></Link>}</div></section>
    </div>
  );
}
