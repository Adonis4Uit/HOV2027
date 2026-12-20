"use client";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useEffect } from "react";

const KEY = "hov-trail";
const read = (): string[] => { try { return JSON.parse(sessionStorage.getItem(KEY) || "[]"); } catch { return []; } };

/** Mounted once in the header: remembers the pages visited in this tab, so «Back» knows whether there is somewhere to go back to. */
export function NavTrail() {
  const path = usePathname();
  useEffect(() => {
    const t = read();
    if (t[t.length - 1] !== path) t.push(path);
    try { sessionStorage.setItem(KEY, JSON.stringify(t.slice(-30))); } catch {}
  }, [path]);
  return null;
}

/**
 * Small «Back» pill in the top-left corner of a page cover. It goes back to the previous page of the visit;
 * opened directly (no previous page), it goes up one level (/matrix/energy/3 → /matrix/energy) or home.
 */
export function HeroBack() {
  const t = useTranslations("Nav");
  const path = usePathname();
  const router = useRouter();
  const go = () => {
    const tr = read();
    const prev = tr.length > 1 && tr[tr.length - 1] === path ? tr[tr.length - 2] : null;
    if (prev && window.history.length > 1) {
      try { sessionStorage.setItem(KEY, JSON.stringify(tr.slice(0, -1))); } catch {}
      router.back();
      return;
    }
    const up = path.split("/").filter(Boolean).slice(0, -1);
    router.push(up.length ? `/${up.join("/")}` : "/");
  };
  return (
    <div className="pointer-events-none relative z-20">
      {/* In the flow (not floating): it takes its own row above the cover's texts, so it never covers them. */}
      <div className="mx-auto max-w-[1440px] px-4 pt-4 sm:px-6 md:pt-6">
        <button type="button" onClick={go} aria-label={t("back")} className="hov-back group pointer-events-auto relative inline-flex h-9 items-center gap-2 overflow-hidden rounded-full border border-[#EDE6DA]/25 bg-[#0C0B0D]/35 py-0 pr-4 pl-1 text-[10px] tracking-[0.26em] whitespace-nowrap text-[#EDE6DA] uppercase backdrop-blur-md transition-[border-color,background-color,box-shadow] duration-500 hover:border-[#C9A46A]/80 hover:bg-[#0C0B0D]/55 hover:shadow-[0_0_24px_-6px_rgba(201,164,106,.7)] focus-visible:outline-2 focus-visible:outline-[#C9A46A]">
          <span aria-hidden className="hov-back-shine pointer-events-none absolute inset-0" />
          <span aria-hidden className="relative grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#EDE6DA]/12 text-[#C9A46A] ring-1 ring-[#C9A46A]/40 transition-colors duration-500 group-hover:bg-[#C9A46A] group-hover:text-[#0C0B0D]">
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 transition-transform duration-500 ease-[cubic-bezier(.2,.9,.25,1.3)] group-hover:-translate-x-0.5"><path d="M10 3.5 5.5 8l4.5 4.5M5.8 8H13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <span className="relative">{t("back")}</span>
        </button>
      </div>
    </div>
  );
}
