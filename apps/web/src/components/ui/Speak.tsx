"use client";
// H45 (switch «speakNote»): under a field where you write, «say it aloud»: what you say arrives in the field, sentence by sentence.
import { useLocale, useTranslations } from "next-intl";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { joinSaid, useDictate } from "@/lib/dictate";

export function Speak({ value, onText, max, className }: { value: string; onText: (v: string) => void; max?: number; className?: string }) {
  const t = useTranslations("Speak"), on = useFeature("speakNote"), d = useDictate(useLocale(), (s) => { const v = joinSaid(value, s); onText(max ? v.slice(0, max) : v); });
  if (!on || !d.can) return null;
  return (
    <div className={cn("mt-2.5", className)} data-noprint>
      <button type="button" aria-pressed={d.on} onClick={() => (d.on ? d.stop() : d.start())} className={cn("inline-flex min-h-11 items-center gap-3 rounded-full border px-5 text-[16px] transition-colors", d.on ? "border-[#B3402E] bg-[#B3402E]/12" : "border-current/25 hover:border-[#C9A46A]")}>
        {d.on ? <span aria-hidden className="relative flex h-3 w-3"><span className="absolute inset-0 rounded-full bg-[#D2503A] motion-safe:animate-ping" /><span className="relative h-3 w-3 rounded-full bg-[#D2503A]" /></span>
          : <svg aria-hidden viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></svg>}
        {t(d.on ? "stop" : "start")}
      </button>
      {d.on && <p aria-live="polite" className="mt-2 min-h-6 text-[16px] leading-relaxed italic opacity-75">{d.now || t("listen")}</p>}
      {d.bad && <p role="alert" className="mt-2 text-[15.5px]">{t(d.bad)}</p>}
      {d.on && <p className="mt-1 text-[15px] opacity-65">{t("who")}</p>}
    </div>
  );
}
