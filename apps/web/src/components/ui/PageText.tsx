"use client";
// H48 (switch «pageText»): «A− A+» on the pages one reads at length. Every page remembers its own size on this device.
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { keepSize, type PageSize, readSizes, sizePath, wearSize } from "@/lib/page-size";

/** In the layouts: puts on the size of the page one arrives at. */
export function PageTextKeeper() { const on = useFeature("pageText"), path = usePathname(); useEffect(() => { if (on) wearSize(path); else document.documentElement.removeAttribute("data-page-text"); }, [on, path]); return null; }

export function PageText({ className }: { className?: string }) {
  const t = useTranslations("PageText"), on = useFeature("pageText"), path = usePathname(), [s, setS] = useState<PageSize | null>(null);
  useEffect(() => setS(readSizes()[sizePath(path)] ?? 0), [path]);
  if (!on || s === null) return null;
  const go = (n: number) => { const v = Math.min(3, Math.max(0, n)) as PageSize; setS(v); keepSize(path, v); }, b = "grid h-11 w-12 place-items-center font-display leading-none transition-colors hover:text-gold disabled:opacity-30";
  return (
    <div role="group" aria-label={t("title")} data-noprint className={cn("inline-flex items-center rounded-full border border-current/20", className)}>
      <button type="button" disabled={!s} onClick={() => go(s - 1)} aria-label={t("less")} title={t("less")} className={cn(b, "text-[15px]")}>A</button>
      <span aria-hidden className="flex gap-1">{[1, 2, 3].map((i) => <i key={i} className={cn("h-1 w-3 rounded-full", i <= s ? "bg-gold" : "bg-current/20")} />)}</span>
      <button type="button" disabled={s === 3} onClick={() => go(s + 1)} aria-label={t("more")} title={t("more")} className={cn(b, "text-[23px]")}>A</button>
      <span role="status" className="sr-only">{t("now", { n: s + 1 })}</span>
    </div>
  );
}
