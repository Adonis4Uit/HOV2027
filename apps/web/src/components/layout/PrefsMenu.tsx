"use client";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { useBag } from "@/components/bag/BagProvider";
import { Icon } from "@/components/icons/Icon";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { setMyLocale, setMyTheme } from "@/lib/actions/account";
import { cn } from "@/lib/cn";

export const LANG_NAMES: Record<string, string> = { pl: "Polski", en: "English", it: "Italiano" };
const CUR = [
  { c: "PLN", sym: "zł" },
  { c: "EUR", sym: "€" },
] as const;

/** Changes language for this visit and, when signed in, saves it in the profile (site, dashboard, e-mails). */
function useSwitchLocale() {
  const router = useRouter();
  const pathname = usePathname();
  return (l: string) => {
    void setMyLocale(l).catch(() => {});
    router.replace(pathname, { locale: l });
  };
}


/** Light and dark, for the phone menus (the header keeps its own toggle on larger screens). */
function ThemeRow() {
  const t = useTranslations("Nav");
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";
  return (
    <div className="grid grid-cols-2 gap-1 px-1 pb-1">
      {[false, true].map((d) => (
        <button key={String(d)} type="button" onClick={() => { const n = d ? "dark" : "light"; setTheme(n); void setMyTheme(n).catch(() => {}); }} aria-pressed={dark === d} className={cn("h-10 border text-[11px] tracking-[0.12em] uppercase transition-colors", dark === d ? "border-gold bg-gold/10 text-ink" : "border-hairline text-muted hover:border-ink")}>
          {d ? t("dark") : t("light")}
        </button>
      ))}
    </div>
  );
}

/** Language, currency and theme in one compact, aligned row: used at the top of the mobile menu. */
export function PrefsPanel({ className }: { className?: string }) {
  const t = useTranslations("Nav");
  const locale = useLocale();
  const switchTo = useSwitchLocale();
  const { currency, setCurrency } = useBag();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";
  const seg = (on: boolean) => cn("flex h-9 items-center justify-center font-mono text-[11px] uppercase transition-colors", on ? "bg-ink text-bg" : "text-muted active:bg-ink/5");
  const label = "mb-1.5 block h-3 text-[11px] leading-3 tracking-[0.12em] text-muted uppercase";
  return (
    <div className={cn("grid grid-cols-[3fr_2fr_2fr] items-end gap-2", className)}>
      <div>
        <span className={label}>{t("language")}</span>
        <div className="grid grid-cols-3 divide-x divide-hairline border border-hairline">
          {routing.locales.map((l) => (
            <button key={l} type="button" onClick={() => switchTo(l)} aria-pressed={l === locale} className={seg(l === locale)}>{l}</button>
          ))}
        </div>
      </div>
      <div>
        <span className={label}>{t("currency")}</span>
        <div className="grid grid-cols-2 divide-x divide-hairline border border-hairline">
          {CUR.map(({ c, sym }) => (
            <button key={c} type="button" onClick={() => setCurrency(c)} aria-pressed={currency === c} aria-label={c} className={cn(seg(currency === c), "normal-case")}>{sym}</button>
          ))}
        </div>
      </div>
      <div>
        <span className={label}>{t("theme")}</span>
        <div className="grid grid-cols-2 divide-x divide-hairline border border-hairline">
          {[false, true].map((d) => (
            <button key={String(d)} type="button" aria-pressed={dark === d} aria-label={d ? t("dark") : t("light")} onClick={() => { const n = d ? "dark" : "light"; setTheme(n); void setMyTheme(n).catch(() => {}); }} className={seg(dark === d)}>
              <Icon name={d ? "moon" : "sun"} className="h-3.5 w-3.5" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** A compact "PL · zł" button in the phone header that opens language and currency choices. */
export function PrefsMenu({ className }: { className?: string }) {
  const t = useTranslations("Nav");
  const locale = useLocale();
  const switchTo = useSwitchLocale();
  const { currency, setCurrency } = useBag();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", close);
    window.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);
  const sym = CUR.find((x) => x.c === currency)?.sym ?? "zł";
  return (
    <div ref={box} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`${t("language")} · ${t("currency")}`}
        className="flex h-8 items-center gap-1 rounded-full border border-hairline px-2 font-mono text-[11px] uppercase transition-colors hover:border-ink"
      >
        {locale}
        <span className="text-muted">·</span>
        <span className="normal-case">{sym}</span>
        <svg viewBox="0 0 10 6" className={cn("ml-0.5 h-1.5 w-2.5 transition-transform", open && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M1 1l4 4 4-4" /></svg>
      </button>
      <div
        role="menu"
        className={cn(
          "absolute top-[calc(100%+10px)] left-0 z-50 w-56 origin-top-left border border-hairline bg-bg p-2 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.35)] transition-[opacity,transform,visibility] duration-300",
          open ? "visible scale-100 opacity-100" : "invisible scale-95 opacity-0",
        )}
      >
        <p className="px-2 pt-1 pb-2 text-[11px] tracking-[0.19em] text-muted uppercase">{t("language")}</p>
        {routing.locales.map((l) => (
          <button key={l} type="button" role="menuitemradio" aria-checked={l === locale} onClick={() => { setOpen(false); switchTo(l); }} className={cn("flex w-full items-center justify-between px-2 py-2.5 text-left text-sm transition-colors hover:bg-ink/5", l === locale && "text-gold")}>
            <span>{LANG_NAMES[l]}</span>
            <span className="font-mono text-[11px] uppercase">{l === locale ? "✓" : l}</span>
          </button>
        ))}
        <div className="my-2 h-px bg-hairline" />
        <p className="px-2 pb-2 text-[11px] tracking-[0.19em] text-muted uppercase">{t("currency")}</p>
        <div className="grid grid-cols-2 gap-1 px-1 pb-1">
          {CUR.map(({ c, sym: s }) => (
            <button key={c} type="button" role="menuitemradio" aria-checked={currency === c} onClick={() => { setCurrency(c); setOpen(false); }} className={cn("h-10 border font-mono text-[11px] transition-colors", currency === c ? "border-gold bg-gold/10 text-ink" : "border-hairline text-muted hover:border-ink")}>
              {c} {s}
            </button>
          ))}
        </div>
        <div className="my-2 h-px bg-hairline" />
        <ThemeRow />
      </div>
    </div>
  );
}
