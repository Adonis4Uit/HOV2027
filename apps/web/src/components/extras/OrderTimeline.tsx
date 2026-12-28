"use client";
import { useLocale, useTranslations } from "next-intl";
import { Icon, type IconName } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";

const STEPS: [string, IconName][] = [["pending", "bag"], ["paid", "check"], ["shipped", "truck"], ["delivered", "heart"]];

/**
 * The life of an order on one line: a little parcel travels to the step it has reached.
 * Off (Admin › Features › "Animated order status") = the plain four bars.
 */
export function OrderTimeline({ status, labels, deliverOn }: { status: string; labels: Record<string, string>; deliverOn?: string | null }) {
  const on = useFeature("orderTimeline");
  const t = useTranslations("Extras.order");
  const locale = useLocale();
  const at = Math.max(0, STEPS.findIndex(([s]) => s === status));
  if (!on)
    return (
      <ol className="grid grid-cols-4 gap-1 px-6 pt-5">
        {STEPS.map(([st], i) => (
          <li key={st} className="min-w-0">
            <span className={cn("block h-1 rounded-full", at >= i ? "bg-gold" : "bg-ink/10")} />
            <span className={cn("mt-2 block text-[13px] leading-snug [overflow-wrap:anywhere] sm:text-[15px]", at >= i ? "text-ink" : "text-muted")}>{labels[st]}</span>
          </li>
        ))}
      </ol>
    );
  const pct = (at / (STEPS.length - 1)) * 100;
  return (
    <div className="px-3 pt-6 sm:px-6">
      {/* The four circles stand exactly over their four words. */}
      <div className="relative mx-[12.5%] h-10">
        <span className="absolute top-1/2 right-0 left-0 h-[2px] -translate-y-1/2 rounded-full bg-ink/10" />
        <span className="absolute top-1/2 left-0 h-[2px] -translate-y-1/2 rounded-full bg-gold transition-[width] duration-[1600ms] ease-out motion-safe:animate-[hov-grow_1.6s_ease-out]" style={{ width: `${pct}%` }} />
        {STEPS.map(([st, icon], i) => (
          <span key={st} className={cn("absolute top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 bg-bg transition-colors", at >= i ? "border-gold text-gold" : "border-ink/15 text-muted")} style={{ left: `${(i / (STEPS.length - 1)) * 100}%` }}>
            <Icon name={icon} className="h-3.5 w-3.5" />
            {i === at && status !== "delivered" && <span className="absolute inset-0 rounded-full border-2 border-gold motion-safe:animate-ping" />}
          </span>
        ))}
      </div>
      <ol className="mt-1 grid grid-cols-4 gap-1 text-center">
        {STEPS.map(([st], i) => (
          <li key={st} className={cn("min-w-0 px-0.5 text-[13px] leading-snug text-balance [overflow-wrap:anywhere] sm:text-[15px]", at >= i ? "text-ink" : "text-muted")}>{labels[st]}</li>
        ))}
      </ol>
      <p className="mt-3 text-center text-[15px] leading-relaxed text-muted">{t(`now.${STEPS[at]![0]}`)}{deliverOn ? ` · ${t("gift", { date: new Date(`${deliverOn}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long" }) })}` : ""}</p>
    </div>
  );
}
