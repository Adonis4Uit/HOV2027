"use client";
// D40 + D46: the choice «how much to read» and the one-touch «easy reading», for the comfort panel of the site and for Me in the HOV APP;
// and the keeper that applies the level to the page: in short = long paragraphs close at three lines and open with a tap; everything = all
// the drawers of the page are open. Logic and list of pages in lib/level.ts, look in globals.css (data-level).
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { isEasy, type Level, LEVEL_NOT, LEVEL_PAGES, readLevel, saveLevel, setEasy } from "@/lib/level";

const LONG = 190, NOT = "a, button, summary, label, form, dialog, [role=dialog], table, [data-full]";

export function LevelKeeper() {
  const on = useFeature("readLevel"), path = usePathname(), t = useTranslations("ReadLevel"), [level, setLevel] = useState<Level>("");
  useEffect(() => { const f = () => setLevel(readLevel()); f(); window.addEventListener("hov:level", f); return () => window.removeEventListener("hov:level", f); }, []);
  const here = on && LEVEL_PAGES.test(path) && !LEVEL_NOT.test(path) ? level : "";
  useEffect(() => {
    const h = document.documentElement;
    if (!here) { h.removeAttribute("data-level"); return; }
    h.setAttribute("data-level", here);
    const main = document.querySelector("main") ?? document.body, more = t("more");
    const mark = () => {
      if (here === "full") { main.querySelectorAll<HTMLDetailsElement>("details:not([open]):not([data-seen])").forEach((d) => { if (d.closest("nav, form, [data-full]")) return; d.setAttribute("data-seen", ""); d.open = true; }); return; }
      main.querySelectorAll<HTMLParagraphElement>("p:not([data-long])").forEach((p) => {
        if ((p.textContent?.length ?? 0) < LONG || p.closest(NOT) || p.querySelector("a, button, input")) return;
        p.setAttribute("data-long", ""); p.tabIndex = 0; p.title = more;
      });
    };
    let id = 0;
    const later = () => { window.clearTimeout(id); id = window.setTimeout(mark, 180); };
    const flip = (e: Event) => { const p = (e.target as HTMLElement).closest?.<HTMLElement>("p[data-long]"); if (!p || window.getSelection()?.toString()) return; p.toggleAttribute("data-open"); };
    const key = (e: KeyboardEvent) => { if (e.key === "Enter" && (e.target as HTMLElement).matches?.("p[data-long]")) flip(e); };
    mark();
    const eye = new MutationObserver(later); eye.observe(main, { childList: true, subtree: true });
    if (here === "short") { document.addEventListener("click", flip); document.addEventListener("keydown", key); }
    return () => {
      eye.disconnect(); window.clearTimeout(id); document.removeEventListener("click", flip); document.removeEventListener("keydown", key); h.removeAttribute("data-level");
      main.querySelectorAll<HTMLElement>("p[data-long]").forEach((p) => { p.removeAttribute("data-long"); p.removeAttribute("data-open"); p.removeAttribute("tabindex"); p.removeAttribute("title"); });
    };
  }, [here, path, t]);
  return null;
}

/** Three buttons and the one-touch switch. `app` = the skin of the HOV APP. */
export function LevelChoice({ app }: { app?: boolean }) {
  const t = useTranslations("ReadLevel"), levels = useFeature("readLevel"), easyOn = useFeature("easyReading"), [l, setL] = useState<Level>(""), [easy, setE] = useState(false);
  useEffect(() => { const f = () => { setL(readLevel()); setE(isEasy()); }; f(); window.addEventListener("hov:level", f); return () => window.removeEventListener("hov:level", f); }, []);
  if (!levels && !easyOn) return null;
  const lit = app ? "border-transparent bg-[color:var(--app-gold)] text-[color:var(--app-bg)]" : "border-transparent bg-[#7A1E4E] text-white", dim = app ? "border-white/20" : "border-current/20";
  return (
    <div className="space-y-6">
      {easyOn && (
        <button type="button" role="switch" aria-checked={easy} onClick={() => setEasy(!easy)} className={cn("flex w-full items-center gap-5 rounded-2xl border p-4 text-left", easy ? lit : dim)}>
          <span aria-hidden className="font-display text-[2.6rem] leading-none">A</span>
          <span className="min-w-0 flex-1"><span className="block text-[18px] leading-snug">{t(easy ? "easyOff" : "easy")}</span><span className="mt-0.5 block text-[15px] leading-snug opacity-80">{t("easyX")}</span></span>
        </button>)}
      {levels && (
        <div role="group" aria-label={t("label")}>
          <p className="text-[16px]">{t("label")}</p>
          <div className="mt-2.5 grid grid-cols-3 gap-2">{(["short", "", "full"] as Level[]).map((k) => <button key={k || "mid"} type="button" aria-pressed={l === k} onClick={() => { setL(k); saveLevel(k); }} className={cn("min-h-12 rounded-xl border px-1.5 text-[15.5px] leading-tight", l === k ? lit : dim)}>{t(k || "mid")}</button>)}</div>
          <p className="mt-2.5 text-[15px] leading-snug opacity-75">{t(`${l || "mid"}X` as "midX")}</p>
        </div>)}
    </div>
  );
}
