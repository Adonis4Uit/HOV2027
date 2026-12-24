"use client";
import type { Sign } from "@hov/astro/zodiac";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { rememberBirth, useBirth } from "@/components/auth/useBirth";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link, usePathname } from "@/i18n/navigation";
import { currentConsent } from "@/lib/consent";
import { natalChart } from "@/lib/offline/chart";
import { PALETTES } from "@/lib/venus-traits";

const KEY = "hov.welcome", DAYS = 30, WAIT = 14_000;
const PAGES = /^\/($|venus$|shop$|looks$|journal)/;
/**
 * A small welcome for who does not know their Venus yet (idea 30; switch: Features › welcomeVenus). It comes once, after a
 * while on the page and only when the cookie choice is made and nothing else is open; closed, it stays away for a month.
 */
export function WelcomeVenus() {
  const t = useTranslations("Welcome"), ts = useTranslations("SignsIn"), locale = useLocale(), path = usePathname();
  const birth = useBirth();
  const [open, setOpen] = useState(false), [date, setDate] = useState(""), [sign, setSign] = useState<Sign | null>(null), [state, setState] = useState<"" | "wait" | "bad">("");
  const box = useRef<HTMLDivElement>(null);
  const known = birth.ready && !!birth.date;
  useEffect(() => {
    if (!birth.ready || known || !PAGES.test(path)) return;
    try { if (Date.now() - Number(localStorage.getItem(KEY) ?? 0) < DAYS * 86_400_000) return; } catch { return; }
    let id = 0;
    const busy = () => !currentConsent() || !!document.querySelector('#hov-mobile-menu[data-open="1"], [data-tour-open], dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName ?? "") || document.documentElement.style.overflow === "hidden";
    const ask = () => { id = window.setTimeout(() => (busy() || document.hidden ? ask() : setOpen(true)), WAIT); };
    ask();
    return () => clearTimeout(id);
  }, [birth.ready, known, path]);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === "Escape" && close(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [open]);
  const close = () => { setOpen(false); try { localStorage.setItem(KEY, String(Date.now())); } catch { /* storage blocked */ } };
  if (!open) return null;
  const reveal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(date) || new Date(date) > new Date()) return setState("bad");
    setState("wait");
    try { const d = (await natalChart({ date })) as { chart?: { venus: { sign: Sign } } }; if (!d.chart) return setState("bad"); setSign(d.chart.venus.sign); setState(""); } catch { setState("bad"); }
  };
  return (
    <div ref={box} role="dialog" aria-labelledby="wv-t" lang={locale} className="hov-wv fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[60] mx-auto max-w-[430px] overflow-hidden rounded-[24px] border border-[#C9A46A]/40 bg-[#1A0A14] text-[#F3E9DD] shadow-[0_40px_90px_-30px_rgba(0,0,0,.75)] md:right-auto md:bottom-6 md:left-6 md:mx-0">
      <span aria-hidden className="absolute inset-0 bg-[radial-gradient(90%_70%_at_85%_0%,#5b1f47,transparent_70%)]" />
      <button type="button" onClick={close} aria-label={t("close")} className="absolute top-2 right-2 z-10 grid h-11 w-11 place-items-center rounded-full hover:bg-white/10"><Icon name="close" className="h-4 w-4" /></button>
      <div className="relative p-6">
        {sign ? (
          <>
            <SignGlyph sign={sign} large className="h-12 w-12 text-[#E3C287]" />
            <h2 id="wv-t" className="mt-3 font-display text-[1.9rem] leading-[1.05]">{t("result", { sign: ts(sign) })}</h2>
            <span className="mt-4 flex h-14 overflow-hidden rounded-xl">{PALETTES[sign].map((c) => <i key={c} className="flex-1" style={{ background: c }} />)}</span>
            <Link href={{ pathname: "/venus/style", query: { sign } }} onClick={() => { rememberBirth({ date }); close(); }} className="mt-5 inline-flex h-12 items-center rounded-full bg-[#C9A46A] px-6 text-[15px] text-[#1A0A14] hover:bg-[#d8b67e]">{t("sheet")}</Link>
          </>
        ) : (
          <form onSubmit={reveal}>
            <h2 id="wv-t" className="max-w-[17rem] font-display text-[1.9rem] leading-[1.05]">{t("title")}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-white/80">{t("lead")}</p>
            <label className="mt-4 block text-sm">{t("date")}<input type="date" value={date} min="1900-01-01" onChange={(e) => { setDate(e.target.value); setState(""); }} className="mt-1.5 h-12 w-full rounded-xl border border-white/25 bg-white/10 px-3 text-[16px] [color-scheme:dark] outline-none focus:border-[#C9A46A]" /></label>
            {state === "bad" && <p role="alert" className="mt-2 text-sm text-[#FFC2C2]">{t("bad")}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-3"><button type="submit" disabled={state === "wait"} className="inline-flex h-12 items-center rounded-full bg-[#C9A46A] px-6 text-[15px] text-[#1A0A14] hover:bg-[#d8b67e] disabled:opacity-60">{state === "wait" ? t("wait") : t("go")}</button><button type="button" onClick={close} className="min-h-11 px-2 text-[15px] underline underline-offset-4">{t("later")}</button></div>
            <p className="mt-3 text-[13px] leading-snug text-white/60">{t("privacy")}</p>
          </form>
        )}
      </div>
    </div>
  );
}
