"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { awayDate, awayState, awayWords, type AwayPlace } from "@/lib/away";
import { cn } from "@/lib/cn";
import { useSiteUi } from "./SiteUi";

/** Are we away right now? Read in the browser: the pages may be older than midnight. */
export function useAway() {
  const cfg = useSiteUi().away, [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const id = setInterval(() => setNow(new Date()), 300_000); return () => clearInterval(id); }, []);
  return { cfg, state: now ? awayState(cfg, now) : null };
}
/** What must not be promised while we are away (parcels within 24 hours). */
export function NotAway({ children }: { children: React.ReactNode }) { return useAway().state === "now" ? null : children; }
/** The holiday notice (Admin › Settings › Holiday mode, idea E26) in one of its places. */
export function AwayNote({ place, className }: { place: AwayPlace; className?: string }) {
  const { cfg, state } = useAway(), t = useTranslations("Away"), locale = useLocale();
  if (!cfg || !state || !cfg.places[place] || (state === "soon" && place === "reply")) return null;
  const own = cfg.words[place], dates = { from: awayDate(cfg.from, locale), to: awayDate(cfg.to, locale), ship: awayDate(cfg.ship, locale) };
  const text = state === "now" && (own?.[locale as "pl"] || own?.pl || own?.en || own?.it) ? awayWords((own?.[locale as "pl"] || own?.pl || own?.en || own?.it)!, cfg, locale) : t(`${place}.${state}`, dates);
  if (place === "strip") return <div role="note" className={cn("bg-ink px-5 py-2.5 text-center text-[15px] leading-snug text-bg", className)}>{text}</div>;
  return <p role="note" className={cn("flex items-start gap-3 rounded-2xl border border-gold/45 bg-gold/8 px-4 py-3.5 text-[15px] leading-relaxed", className)}><Icon name="sun" className="mt-0.5 h-5 w-5 shrink-0 text-gold" /><span>{text}</span></p>;
}
