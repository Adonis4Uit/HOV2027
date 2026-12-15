"use client";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";

/** Prints (or saves as PDF) only the part of the page marked data-print-area. */
export function PrintButton({ className }: { className?: string }) {
  const t = useTranslations("Share");
  const go = () => {
    const html = document.documentElement;
    html.classList.add("hov-print");
    const done = () => {
      html.classList.remove("hov-print");
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    window.print();
    setTimeout(done, 60_000);
  };
  return (
    <button type="button" onClick={go} data-print-hide className={cn("inline-flex h-11 items-center gap-2 rounded-full border border-hairline px-5 text-[11px] tracking-[0.2em] uppercase transition-colors hover:border-gold hover:text-gold", className)}>
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z" /></svg>
      {t("print")}
    </button>
  );
}
