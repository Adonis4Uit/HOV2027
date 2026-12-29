"use client";
import { useLocale, useTranslations } from "next-intl";
import { say3 } from "@/lib/app-brand";
import { cn } from "@/lib/cn";
import { useAppConfig } from "./AppConfig";

/**
 * The app's own signature: the house mark (the S that ends in the Venus cross, the official file) set like a jewel
 * on a small badge with HOV under it, and "HOV · APP / House of Venus" beside it. A picture from the dashboard replaces the mark.
 */
export function AppLogo({ size = "md", className, compact }: { size?: "md" | "lg"; className?: string; /** Centred header: smaller words. */ compact?: boolean }) {
  const t = useTranslations("HovApp");
  const locale = useLocale();
  const { logo, brand } = useAppConfig();
  const top = say3(brand.name, locale) || t("logoTop");
  const sub = say3(brand.sub, locale) || t("logoSub");
  const big = size === "lg";
  return (
    <span className={cn("flex min-w-0 items-center", big ? "gap-4" : "gap-2.5", className)}>
      <span className={cn("relative flex shrink-0 flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_30%_22%,var(--app-orb1),var(--app-orb2)_55%,var(--app-orb3))] shadow-[0_0_22px_rgb(var(--app-halo)/.55),inset_0_1px_0_rgba(255,255,255,.35)] ring-1 ring-white/25", big ? "h-20 w-20 rounded-[1.5rem]" : compact ? "h-8 w-8 rounded-[0.7rem]" : "h-10 w-10 rounded-[0.85rem]")}>
        <span aria-hidden className="absolute inset-0 bg-[linear-gradient(140deg,rgba(255,255,255,.35),transparent_38%)]" />
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" className="relative h-full w-full object-cover" />
        ) : (
          <>
            <span aria-hidden className={cn("relative block bg-[color:var(--app-glow)] drop-shadow-[0_1px_2px_rgba(0,0,0,.5)]", big ? "h-11 w-11" : compact ? "h-[18px] w-[18px]" : "h-[22px] w-[22px]")} style={{ WebkitMask: "url(/brand/mark.svg) center / contain no-repeat", mask: "url(/brand/mark.svg) center / contain no-repeat" }} />
            <span aria-hidden className={cn("relative font-display leading-none tracking-[0.22em] text-[color:var(--app-glow)]", big ? "mt-1 pl-[0.22em] text-[11px]" : compact ? "mt-px pl-[0.22em] text-[4.5px]" : "mt-px pl-[0.22em] text-[5.5px]")}>HOV</span>
          </>
        )}
      </span>
      <span className="min-w-0 leading-none">
        <span className={cn("block truncate font-display tracking-[0.06em]", big ? "text-4xl" : compact ? "text-[15px]" : "text-[19px] max-[429px]:text-[17px] max-[429px]:tracking-[0.02em]")}>{top}</span>
        {sub && <span data-caps="" className={cn("block truncate tracking-[0.34em] text-[color:var(--app-gold)] uppercase", big ? "mt-2 text-[11px]" : compact ? "mt-1 text-[10px] max-[429px]:text-[9px] max-[429px]:tracking-[0.1em]" : "mt-1 text-[10px] max-[429px]:tracking-[0.12em]")}>{sub}</span>}
      </span>
    </span>
  );
}
