"use client";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { useSiteUi } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";

const ROWS: [string, string, string, string, string, string, string][] = [
  ["XXS", "32", "36", "4", "0", "76–79", "58–61"],
  ["XS", "34", "38", "6", "2", "80–83", "62–65"],
  ["S", "36", "40", "8", "4", "84–87", "66–69"],
  ["M", "38", "42", "10", "6", "88–91", "70–73"],
  ["L", "40", "44", "12", "8", "92–96", "74–78"],
  ["XL", "42", "46", "14", "10", "97–101", "79–83"],
  ["XXL", "44", "48", "16", "12", "102–107", "84–89"],
];

/** Sizes across countries and decades, and how to measure yourself; the piece's own measurements count most. */
export function SizeGuide({ size, measurements }: { size?: string; measurements?: string }) {
  const t = useTranslations("SizeGuide");
  const { media } = useSiteUi();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", k);
    return () => {
      document.body.style.overflow = o;
      removeEventListener("keydown", k);
    };
  }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex h-11 items-center gap-2 rounded-full border border-hairline px-5 text-[11px] tracking-[0.2em] uppercase transition-colors hover:border-gold hover:text-gold">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M3 8h18v8H3zM7 8v3M11 8v4M15 8v3M19 8v4" /></svg>
        {t("open")}
      </button>
      {open && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[85] flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={t("title")}>
          <button type="button" aria-label={t("close")} onClick={() => setOpen(false)} className="absolute inset-0 animate-[hov-fade-in_.3s_both] bg-black/50 backdrop-blur-sm" />
          <div className="relative max-h-[90svh] w-full max-w-3xl animate-[hov-sheet-up_.45s_cubic-bezier(.2,.9,.25,1)_both] overflow-y-auto rounded-t-3xl bg-bg p-6 md:rounded-3xl md:p-10">
            <button type="button" onClick={() => setOpen(false)} aria-label={t("close")} className="absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-full border border-hairline hover:border-gold"><Icon name="close" className="h-4 w-4" /></button>
            <p className="text-[11px] tracking-[0.3em] text-muted uppercase">{t("kicker")}</p>
            <h2 className="mt-2 font-display text-4xl">{t("title")}</h2>
            {measurements && <p className="mt-4 rounded-2xl border border-gold/50 bg-gold/5 p-4 text-sm"><strong className="font-normal text-gold">{t("this")}:</strong> {measurements}</p>}
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="text-left text-[11px] tracking-[0.16em] text-muted uppercase">
                    {(t.raw("cols") as string[]).map((c) => <th key={c} className="border-b border-hairline py-2 pr-3 font-normal">{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map((r) => (
                    <tr key={r[0]} className={cn("border-b border-hairline", size?.toUpperCase() === r[0] && "bg-gold/10")}>
                      {r.map((c, i) => <td key={i} className={cn("py-2.5 pr-3", i === 0 ? "font-mono" : "")}>{c}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-8 grid items-center gap-6 md:grid-cols-[200px_1fr]">
              {media?.["decor.sizes"] && <span className="relative block aspect-[4/3] overflow-hidden rounded-2xl"><Image src={media["decor.sizes"]!} alt="" fill sizes="200px" className="object-cover" /></span>}
              <ul className="space-y-2 text-sm leading-relaxed">
                {(t.raw("how") as string[]).map((h) => <li key={h} className="flex gap-2"><span className="text-gold">✦</span>{h}</li>)}
              </ul>
            </div>
            <p className="mt-6 text-xs leading-relaxed text-muted">{t("vintage")}</p>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
