"use client";
import { useLocale } from "next-intl";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { emergencyWords } from "@/lib/control";
import { useSiteUi } from "./SiteUi";

/** What to say when payments or new accounts are closed for a moment (Admin, Control, Emergency switch); an empty text when they are open. */
export const useClosed = (k: "pay" | "join") => emergencyWords(useSiteUi().emergency, k, useLocale());
export function EmergencyNote({ k, className, app }: { k: "pay" | "join"; className?: string; app?: boolean }) {
  const text = useClosed(k);
  return !text ? null : <p role="alert" className={cn("flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-[15px] leading-relaxed", app ? "border-white/25 bg-white/10" : "border-gold/45 bg-gold/8", className)}><Icon name="shield" className="mt-0.5 h-5 w-5 shrink-0 text-gold" /><span>{text}</span></p>;
}
