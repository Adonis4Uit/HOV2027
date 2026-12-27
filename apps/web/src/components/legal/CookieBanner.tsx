"use client";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link, usePathname } from "@/i18n/navigation";
import { currentConsent, initConsent, saveConsent } from "@/lib/consent";
import { bannerText, catDesc, catName, cookieRows, OPTIONAL_CATS, pickL3, type CookieCat, type LegalSettings, type OptionalCat } from "@/lib/legal";
import { supabaseBrowser } from "@/lib/supabase/client";

type Choice = Record<OptionalCat, boolean>;
const NONE: Choice = { preferences: false, analytics: false, external: false, marketing: false };

/**
 * The cookie banner (Polish law: Prawo komunikacji elektronicznej art. 399; GDPR; EDPB 03/2022 and 2/2023).
 * Nothing optional before a yes, «Reject all» exactly as visible as «Accept all», no box ticked in advance,
 * a choice per category, the settings open again at any time (round button and footer link), and every
 * choice kept as anonymous proof (consent_record). Everything here is edited in Admin › Legal & cookies.
 */
export function CookieBanner({ cfg, locale }: { cfg: LegalSettings; locale: string }) {
  const c = cfg.cookies;
  const path = usePathname();
  const cats = useMemo(() => OPTIONAL_CATS.filter((k) => c.cats[k]), [c.cats]);
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState(false);
  const [decided, setDecided] = useState(true);
  const [choice, setChoice] = useState<Choice>(NONE);
  const [gpcNote, setGpcNote] = useState(false);
  const [list, setList] = useState<CookieCat | null>(null);
  const T = (k: Parameters<typeof bannerText>[1]) => bannerText(cfg, k, locale);

  useEffect(() => {
    initConsent(c.version, c.on);
    if (!c.on) return;
    const cur = currentConsent();
    if (cur) {
      setDecided(true);
      setChoice({ preferences: cur.p, analytics: cur.a, external: cur.e, marketing: cur.m });
      return;
    }
    // Global Privacy Control in the browser counts as «reject all», without asking.
    if (c.gpc && (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) {
      commit(NONE, "gpc", true);
      return;
    }
    setDecided(false);
    setOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.version, c.on]);

  useEffect(() => {
    const show = () => {
      const cur = currentConsent();
      if (cur) setChoice({ preferences: cur.p, analytics: cur.a, external: cur.e, marketing: cur.m });
      setGpcNote(!!(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl && c.gpc);
      setPanel(true);
      setOpen(true);
    };
    window.addEventListener("hov:cookie-settings", show);
    return () => window.removeEventListener("hov:cookie-settings", show);
  }, [c.gpc]);

  function commit(ch: Choice, action: "accept_all" | "reject_all" | "custom" | "gpc" | "withdraw", quiet = false) {
    const full: Choice = { ...NONE, ...Object.fromEntries(cats.map((k) => [k, ch[k]])) } as Choice;
    const saved = saveConsent(full, c.months);
    setChoice(full);
    setDecided(true);
    if (!quiet) { setOpen(false); setPanel(false); }
    if (c.log) {
      supabaseBrowser().rpc("consent_record", { p_cid: saved.id, p_version: c.version, p_choice: { p: full.preferences, a: full.analytics, e: full.external, m: full.marketing }, p_action: action, p_locale: locale }).then(() => {}, () => {});
    }
  }

  if (!c.on || path.startsWith("/admin") || path.startsWith("/desk")) return null;
  const all = Object.fromEntries(cats.map((k) => [k, true])) as Choice;
  const btn = "inline-flex min-h-11 flex-1 items-center justify-center rounded-full px-4 py-2.5 text-center text-[11px] font-medium tracking-[0.1em] uppercase transition-colors";
  // The two answers look exactly alike: neither is pushed.
  const answer = `${btn} bg-[#C9A46A] text-[#0C0B0D] hover:bg-[#d8b67f]`;

  const floating = c.floating && decided && !open && (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("hov:cookie-settings"))}
      aria-label={T("floating")}
      title={T("floating")}
      // On phones a small tab on the edge, as wide as the page margin, so it never covers the text; a round button on computers.
      className={`fixed z-[65] flex h-12 w-5 items-center justify-center bg-[#0C0B0D]/85 text-[#C9A46A] shadow-lg ring-1 ring-[#C9A46A]/40 backdrop-blur transition-transform after:absolute after:-inset-y-1 after:w-9 hover:scale-105 md:h-10 md:w-10 md:rounded-full md:after:hidden hov-ck-tab bottom-[calc(env(safe-area-inset-bottom)+84px)] md:bottom-5 ${c.floatSide === "right" ? "right-0 rounded-l-xl after:right-0 md:right-5" : "left-0 rounded-r-xl after:left-0 md:left-5"}`}
    >
      <Icon name="shield" className="h-3 w-3 md:h-[17px] md:w-[17px]" />
    </button>
  );
  if (!open) return floating || null;

  const where =
    c.layout === "bar"
      ? "inset-x-0 bottom-0 p-3 md:p-4"
      : c.layout === "modal"
        ? "inset-0 flex items-end justify-center bg-black/55 p-3 backdrop-blur-sm md:items-center"
        : `inset-x-0 bottom-0 p-3 md:bottom-5 md:p-0 ${c.side === "right" ? "md:right-5 md:left-auto" : c.side === "center" ? "md:left-1/2 md:-translate-x-1/2" : "md:left-5 md:right-auto"}`;
  const width = c.layout === "bar" && !panel ? "md:mx-auto md:max-w-[1200px]" : c.layout === "modal" || panel ? "w-full md:w-[560px]" : "md:w-[420px]";

  return (
    <div className={`fixed z-[90] ${where}`} role="dialog" aria-modal={c.layout === "modal"} aria-labelledby="hov-ck-t" aria-describedby="hov-ck-b">
      <div className={`relative mx-auto max-h-[calc(100dvh-24px)] hov-ck-in overflow-x-hidden overflow-y-auto overscroll-contain rounded-3xl bg-[#0C0B0D] p-5 text-[#EDE6DA] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.75)] ring-1 ring-[#C9A46A]/30 md:rounded-2xl md:p-6 ${width}`}>
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(201,164,106,0.28),transparent_65%)]" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 -left-24 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(120,70,140,0.25),transparent_65%)]" />
        <svg aria-hidden viewBox="0 0 120 120" className="hov-ck-orbit pointer-events-none absolute -top-10 -right-10 h-40 w-40 text-[#C9A46A]/35">
          <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="0.6" strokeDasharray="1 4" />
          <circle cx="60" cy="60" r="40" fill="none" stroke="currentColor" strokeWidth="0.4" />
          <path d="M60 2 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="currentColor" />
          <circle cx="116" cy="60" r="2" fill="currentColor" />
        </svg>
        </div>
        {decided && (
          <button type="button" onClick={() => { setOpen(false); setPanel(false); }} aria-label={T("close")} className="absolute top-3 right-3 z-20 flex h-11 w-11 items-center justify-center rounded-full text-[#EDE6DA]/60 hover:bg-white/10 hover:text-[#EDE6DA]">
            <Icon name="close" className="h-4 w-4" />
          </button>
        )}
        <div className={`hov-ck-stagger relative ${c.layout === "bar" && !panel ? "md:flex md:items-center md:gap-8" : ""}`}>
          <div className="min-w-0 flex-1 pr-8">
            <p className="flex items-center gap-2 text-[11px] tracking-[0.24em] text-[#C9A46A] uppercase"><span className="hov-test-dot" />{T("kicker")}</p>
            <p id="hov-ck-t" className="mt-1.5 font-display text-2xl leading-tight">{T("title")}</p>
            <p id="hov-ck-b" className="mt-2 text-[13px] leading-relaxed text-[#EDE6DA]/75">{T("body")}</p>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
              <Link href="/cookies" prefetch={false} className="text-[#C9A46A] underline-offset-4 hover:underline">{T("policy")}</Link>
              <Link href="/privacy" prefetch={false} className="text-[#C9A46A] underline-offset-4 hover:underline">{T("privacy")}</Link>
            </p>
            {gpcNote && <p className="mt-2 rounded-xl bg-white/5 px-3 py-2 text-[12px] text-[#EDE6DA]/80">{T("gpc")}</p>}
          </div>

          {panel && (
            <ul className="mt-4 space-y-2">
              {(["necessary", ...cats] as CookieCat[]).map((k) => {
                const on = k === "necessary" ? true : choice[k as OptionalCat];
                const rows = cookieRows(cfg).filter((r) => r.cat === k);
                return (
                  <li key={k} className="rounded-2xl bg-white/[0.04] p-3.5 ring-1 ring-white/10">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">{catName(cfg, k, locale)}</p>
                        <p className="mt-0.5 text-[12px] leading-relaxed text-[#EDE6DA]/65">{catDesc(cfg, k, locale)}</p>
                      </div>
                      {k === "necessary" ? (
                        <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[11px] tracking-[0.10em] text-[#EDE6DA]/70 uppercase">{T("alwaysOn")}</span>
                      ) : (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={on}
                          aria-label={catName(cfg, k, locale)}
                          onClick={() => setChoice((x) => ({ ...x, [k]: !x[k as OptionalCat] }))}
                          className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-[#C9A46A]" : "bg-white/15"}`}
                        >
                          <span className={`absolute top-1 h-5 w-5 rounded-full bg-[#0C0B0D] shadow transition-all ${on ? "left-6" : "left-1"}`} />
                        </button>
                      )}
                    </div>
                    {rows.length > 0 && (
                      <>
                        <button type="button" onClick={() => setList(list === k ? null : k)} className="mt-2 inline-flex items-center gap-1 text-[11px] text-[#C9A46A]">
                          {T("list")} ({rows.length})<Icon name="arrow" className={`h-3 w-3 transition-transform ${list === k ? "-rotate-90" : "rotate-90"}`} />
                        </button>
                        {list === k && (
                          <div className="mt-2 overflow-x-auto">
                            <table className="w-full min-w-[420px] text-left text-[11px] text-[#EDE6DA]/75">
                              <thead className="text-[#EDE6DA]/50"><tr><th className="py-1 pr-2 font-normal">{T("colName")}</th><th className="py-1 pr-2 font-normal">{T("colProvider")}</th><th className="py-1 pr-2 font-normal">{T("colPurpose")}</th><th className="py-1 font-normal">{T("colDuration")}</th></tr></thead>
                              <tbody>
                                {rows.map((r) => (
                                  <tr key={r.name} className="border-t border-white/10 align-top"><td className="py-1.5 pr-2 font-mono text-[10.5px]">{r.name}</td><td className="py-1.5 pr-2">{r.provider}</td><td className="py-1.5 pr-2">{pickL3(r.purpose, locale)}</td><td className="py-1.5">{pickL3(r.duration, locale)}</td></tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <div className={`mt-4 ${c.layout === "bar" && !panel ? "md:mt-0 md:w-[440px] md:shrink-0" : ""}`}>
            <div className="flex gap-2.5">
              <button type="button" onClick={() => commit(NONE, decided ? "withdraw" : "reject_all")} className={answer}>{T("reject")}</button>
              <button type="button" onClick={() => commit(all, "accept_all")} className={answer}>{T("accept")}</button>
            </div>
            {panel ? (
              <button type="button" onClick={() => commit(choice, "custom")} className={`${btn} mt-2.5 w-full ring-1 ring-[#C9A46A]/60 text-[#EDE6DA] hover:bg-white/5`}>{T("save")}</button>
            ) : (
              <button type="button" onClick={() => setPanel(true)} className={`${btn} mt-2.5 w-full text-[#EDE6DA]/80 underline-offset-4 hover:underline`}>{T("settings")}</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
