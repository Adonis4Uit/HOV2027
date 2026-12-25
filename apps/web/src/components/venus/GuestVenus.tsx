"use client";
// C14 (switch «venusGuest»): Venus as a guest: how she arrives, what she brings, how she sits at the table, how she says thank you.
import { useTranslations } from "next-intl";
import { lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { type RoomData, RoomTop, usePick } from "./rooms";

const HOURS = ["arrive", "gift", "table", "thanks"] as const;
export function GuestVenus({ gifts, ...d }: RoomData & { gifts?: boolean }) {
  const t = useTranslations("GuestVenus"), [s, pick, mine, ready] = usePick(), line = lineOf(d.app);
  return (
    <div data-sign-wait={ready ? undefined : ""} className="space-y-14 md:space-y-20">
      <RoomTop title={t("title")} lead={t("lead")} d={d} sign={s} pick={pick} mine={mine} label={t("ring")} pic="still" />
      <section aria-live="polite">
        <h2 className={H2}>{t("for", { sign: d.signsIn[s] })}</h2>
        {/* One evening along a gold thread. */}
        <ol className="relative mt-9 before:absolute before:bottom-6 before:left-[9px] before:top-3 before:w-px before:bg-[linear-gradient(#C9A46A,#C9A46A55)] md:before:left-[8.5rem]">{HOURS.map((k) => (
          <li key={k} className="relative grid gap-x-12 gap-y-1 pb-10 pl-10 last:pb-0 md:grid-cols-[7rem_minmax(0,1fr)] md:pl-0">
            <span aria-hidden className="absolute left-[3px] top-2.5 h-[13px] w-[13px] rounded-full bg-[#C9A46A] ring-4 ring-[#C9A46A]/25 md:left-[8.13rem]" />
            <span className="text-[16px] text-gold md:pt-2 md:text-right">{t(`h.${k}.when`)}</span>
            <div className="min-w-0 md:pl-4"><h3 className="font-display text-[clamp(1.7rem,4.6vw,2.4rem)] leading-tight">{t(`h.${k}.n`)}</h3><p className="mt-2 max-w-2xl text-[18px] leading-relaxed">{t(`s.${s}.${k}`)}</p></div>
          </li>))}</ol>
      </section>
      <section className={cn("grid gap-6 border-t pt-10 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-14", line)}><h2 className={H2}>{t("hostT")}</h2><div className="max-w-2xl"><p className="text-[18px] leading-relaxed">{t("hostX")}</p>{gifts && <Link href="/gifts" className="mt-4 inline-flex min-h-12 items-center gap-2.5 text-[16.5px] text-gold underline underline-offset-[6px]">{t("gifts")}<Icon name="arrow" className="h-4 w-4" /></Link>}</div></section>
    </div>
  );
}
