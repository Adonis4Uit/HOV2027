"use client";
/** Under the Matrix (N103): the style of the number that has been touched, with its light and its shadow. The portrait and the centre are the two that dress a person. */
import { useTranslations } from "next-intl";
import { Icon } from "@/components/icons/Icon";
import { useSiteUi } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { MatrixPointKey } from "@/lib/numerology";
import { Shot } from "./ArcStyle";
import { useArcStyle } from "./hooks";

export function LookOf({ n, point, app, className }: { n: number; point: MatrixPointKey; app?: boolean; className?: string }) {
  const t = useTranslations("Matrix.lookOf"), on = (useSiteUi().features as Record<string, boolean>).arcStyle !== false, { v } = useArcStyle(on ? n : null), href = `${app ? "/hovapp/arc-style" : "/matrix/style"}/${n}`, line = app ? "border-white/15" : "border-hairline";
  if (!on || !v) return null;
  return (
    <section key={n} className={cn("hov-two-in border-t pt-10", line, className)} aria-label={t("title")}>
      <div className={cn("grid items-center gap-8", !app && "md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-14")}>
        <Link href={href} className="group block"><Shot src={v.look} alt={v.name} sizes="(min-width: 768px) 480px, 92vw" className="aspect-[4/5] w-full rounded-[24px]" /></Link>
        <div className="min-w-0">
          <h3 className="font-display text-[clamp(2rem,5vw,3.2rem)] leading-[1.02] text-balance">{t("title")}</h3>
          <p className="mt-2 text-[18px] text-gold">{v.words}</p>
          <p className="mt-4 max-w-xl text-[17.5px] leading-relaxed">{v.line} {t(point === "personality" ? "textA" : point === "core" ? "textE" : "text")}</p>
          <ul className="mt-6 flex max-w-md overflow-hidden rounded-full" aria-hidden>{v.palette.map((c) => <li key={c.hex} className="h-10 flex-1" style={{ background: c.hex }} />)}</ul>
          <dl className="mt-7 grid gap-x-10 gap-y-5 sm:grid-cols-2">{(["plus", "minus"] as const).map((k) => <div key={k}><dt className={cn("text-[16.5px]", k === "plus" ? "text-gold" : "opacity-70")}>{t(k === "plus" ? "light" : "shadow")}</dt><dd className="mt-1 text-[17px] leading-relaxed">{v[k]}</dd></div>)}</dl>
          <Link href={href} className="mt-8 inline-flex min-h-13 items-center gap-3 rounded-full border border-gold px-6 text-[17px] transition-colors hover:bg-gold/15">{t("open")}<Icon name="arrow" className="h-4 w-4" /></Link>
        </div>
      </div>
    </section>
  );
}
