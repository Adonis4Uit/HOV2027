"use client";
// Idea 48: a report ordered a year ago waits here with its old date, the details already filled in and a lower price.
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { lightImg } from "@/lib/light-img";

export type YearLaterItem = { id: string; at: string; percent: number; title: string; image?: string | null; was: string | null; now: string | null; open: () => void };

export function YearLater({ list, app }: { list: YearLaterItem[]; app?: boolean }) {
  const t = useTranslations("Reports.again"), locale = useLocale();
  if (!list.length) return null;
  const mute = app ? "text-[color:var(--app-ink)]/70" : "text-muted";
  return (
    <section id="again" className={cn("mb-10 scroll-mt-32 overflow-hidden p-5 md:p-8", app ? "rounded-3xl border border-[color:var(--app-gold)]/40 bg-[rgb(var(--app-deep)/.7)]" : "border border-gold/50 bg-surface")}>
      <h2 className="font-display text-[clamp(1.8rem,3.6vw,2.6rem)] leading-[1.02]">{t("title")}</h2>
      <p className={cn("mt-2 max-w-2xl text-[16px] leading-relaxed", mute)}>{t("lead")}</p>
      <ul className={cn("mt-6 grid gap-4", !app && list.length > 1 && "lg:grid-cols-2")}>
        {list.map((x) => (
          <li key={x.id} className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {x.image && <img {...lightImg(x.image, 220)} alt="" className={cn("aspect-[16/10] w-full shrink-0 object-cover sm:w-44", app && "rounded-2xl")} onError={(e) => { e.currentTarget.style.display = "none"; }} />}
            <div className="min-w-0 flex-1">
              <p className="font-display text-[22px] leading-tight">{x.title}</p>
              <p className={cn("mt-1 text-[15px]", mute)}>{t("last", { date: new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(x.at)) })}</p>
              {x.now && <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 text-[16px]"><span className="font-display text-[24px]">{x.now}</span><span className={cn("line-through", mute)}>{x.was}</span><span className="rounded-full bg-[#C6A15B] px-2.5 py-0.5 text-[13px] text-[#1c1424]">−{x.percent}%</span></p>}
              <button type="button" onClick={x.open} className={cn("mt-3 inline-flex min-h-12 items-center gap-2 px-6 text-[15px]", app ? "rounded-xl bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] text-[#1A0410]" : "bg-ink text-bg transition-colors hover:bg-plum")}>{t("btn")} <Icon name="arrow" className="h-4 w-4" /></button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
