"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/cn";

/** Share this page: the phone's share sheet where there is one, otherwise the link is copied. */
export function ShareButton({ title, text, className, tone = "light" }: { title?: string; text?: string; className?: string; tone?: "light" | "dark" }) {
  const t = useTranslations("Share");
  const [done, setDone] = useState(false);
  const D = tone === "dark";
  return (
    <button
      type="button"
      onClick={async () => {
        const url = location.href;
        try {
          if (navigator.share) await navigator.share({ title: title ?? document.title, text, url });
          else {
            await navigator.clipboard.writeText(url);
            setDone(true);
            setTimeout(() => setDone(false), 2200);
          }
        } catch { /* closed by the visitor */ }
      }}
      className={cn("inline-flex h-11 items-center gap-2 rounded-full border px-5 text-[11px] tracking-[0.2em] uppercase transition-colors", D ? "border-white/25 text-[#EDE6DA] hover:border-[#C9A46A]" : "border-hairline hover:border-gold hover:text-gold", className)}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>
      {done ? t("copied") : t("share")}
    </button>
  );
}
