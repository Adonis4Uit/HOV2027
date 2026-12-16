"use client";
import { Fragment, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, usePathname } from "@/i18n/navigation";
import { Icon, type IconName } from "@/components/icons/Icon";
import { useAuth } from "@/components/auth/AuthProvider";
import { cn } from "@/lib/cn";
import { PrefsPanel } from "./PrefsMenu";
import { openSearch } from "@/components/search/SearchPalette";
import { useTranslations } from "next-intl";
import { useSiteUi } from "@/components/ui/SiteUi";
import { setMyMobileNav } from "@/lib/actions/account";
import { useMobileNav } from "./BottomBar";
import { InstallApp } from "./InstallApp";

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

type Item = { href: string; label: string; icon?: IconName; children?: Item[] };

/**
 * Full-screen menu for small screens. It is portalled to <body>: the header has a
 * backdrop-filter, which would otherwise become the containing block of this fixed
 * panel and squeeze it into the header's height (the "transparent menu" bug).
 */
export function MobileMenu({
  items,
  secondary,
  label,
  closeLabel,
  footnote,
}: {
  items: Item[];
  secondary: Item[];
  label: string;
  closeLabel: string;
  footnote: string;
}) {
  const [open, setOpen] = useState(false);
  const searchLabel = useTranslations("Search")("ph");
  const { profile } = useAuth();
  const staff = !!profile && profile.role !== "customer";
  const { hovApp } = useSiteUi();
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();

  useEffect(() => setMounted(true), []);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="hov-mobile-menu"
        aria-label={open ? closeLabel : label}
        className="-ml-2 flex h-11 w-11 flex-col items-center justify-center gap-[5px] xl:hidden"
      >
        <span className={cn("h-px w-5 bg-ink transition-transform duration-500", open && "translate-y-[3px] rotate-45")} />
        <span className={cn("h-px w-5 bg-ink transition-transform duration-500", open && "-translate-y-[3px] -rotate-45")} />
      </button>

      {mounted &&
        createPortal(
          <div
            id="hov-mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label={label}
            data-lenis-prevent
            className={cn(
              "fixed inset-x-0 top-[var(--hov-header-h)] bottom-0 z-40 flex flex-col overflow-y-auto overscroll-contain bg-bg text-ink transition-[opacity,visibility] duration-500 xl:hidden",
              open ? "visible opacity-100" : "invisible opacity-0",
            )}
          >
            <PrefsPanel className="border-b border-hairline px-6 pt-4 pb-4" />
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setTimeout(openSearch, 50);
              }}
              className="mx-6 mt-4 flex h-12 items-center gap-3 rounded-full border border-hairline px-5 text-left text-sm text-muted transition-colors hover:border-gold"
            >
              <Icon name="search" className="h-4 w-4 text-gold" /> {searchLabel}
            </button>
            <nav className="flex flex-col px-6 pt-2">
              {items.map((it, i) => (
                <Fragment key={it.href}>
                <Link
                  href={it.href}
                  onClick={() => setOpen(false)}
                  style={{ transitionDelay: open ? `${80 + i * 55}ms` : "0ms" }}
                  className={cn(
                    "group flex items-baseline gap-5 border-b border-hairline py-4 transition-[opacity,transform] duration-700 ease-[var(--hov-ease)]",
                    open ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
                  )}
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center self-center rounded-full border border-hairline text-gold transition-colors group-active:border-gold">
                    {it.icon && <Icon name={it.icon} className="h-[22px] w-[22px]" />}
                  </span>
                  <span className="font-display text-[34px] leading-none group-active:italic">{it.label}</span>
                  <span className="ml-auto self-center font-mono text-[10px] tracking-[0.2em] text-muted">{NUMERALS[i]}</span>
                </Link>
                {/* Its sub-menu, listed under it. */}
                {it.children?.map((c) => (
                  <Link
                    key={c.href}
                    href={c.href}
                    onClick={() => setOpen(false)}
                    style={{ transitionDelay: open ? `${110 + i * 55}ms` : "0ms" }}
                    className={cn("group flex items-center gap-4 border-b border-hairline py-3 pl-[3.9rem] transition-[opacity,transform] duration-700 ease-[var(--hov-ease)]", open ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0")}
                  >
                    <span className="text-gold">{c.icon ? <Icon name={c.icon} className="h-[18px] w-[18px]" /> : "·"}</span>
                    <span className="font-display text-[23px] leading-none text-ink/85 group-active:italic">{c.label}</span>
                    <Icon name="arrow" className="ml-auto h-3.5 w-3.5 text-muted" />
                  </Link>
                ))}
                </Fragment>
              ))}
            </nav>

            <div className="flex flex-col gap-3 px-6 pt-8">
              {staff && (
                <Link href="/admin" onClick={() => setOpen(false)} className="mb-2 flex items-center gap-3 bg-ink px-4 py-3 text-[11px] tracking-[0.24em] text-bg uppercase">
                  <Icon name="shield" className="h-4 w-4 text-[#C6A15B]" /> Admin · Studio
                </Link>
              )}
              {hovApp?.menu && (
                <Link href="/hovapp" onClick={() => setOpen(false)} className="flex items-center justify-between gap-3 rounded-full border border-gold/50 bg-gold/10 px-4 py-3 text-[11px] tracking-[0.24em] uppercase">
                  <span className="flex items-center gap-3"><Icon name="venus" className="h-4 w-4 text-gold" /> HOV APP</span>
                  <Icon name="arrow" className="h-3.5 w-3.5 text-gold" />
                </Link>
              )}
              {secondary.filter((it) => !(hovApp?.menu && it.href === "/hovapp")).map((it) => (
                <Link
                  key={it.href}
                  href={it.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 text-[11px] tracking-[0.24em] text-muted uppercase"
                >
                  {it.icon && <Icon name={it.icon} className="h-4 w-4 text-gold" />}
                  {it.label}
                </Link>
              ))}
            </div>

            <div className="space-y-4 px-6 pt-8 pb-6">
              <NavChoice />
              <InstallApp />
            </div>

            <p className="mt-auto border-t border-hairline px-6 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] font-mono text-[10px] tracking-[0.18em] text-muted uppercase">
              {footnote}
            </p>
          </div>,
          document.body,
        )}
    </>
  );
}

/** Bottom bar or menu only: shown when the owner lets each visitor choose. */
function NavChoice() {
  const t = useTranslations("Nav");
  const { mobileNav } = useSiteUi();
  const { user } = useAuth();
  const [mode, setMode] = useMobileNav();
  if (mobileNav !== "choice") return null;
  return (
    <div>
      <span className="mb-1.5 block text-[9px] tracking-[0.22em] text-muted uppercase">{t("navChoice")}</span>
      <div className="grid grid-cols-2 divide-x divide-hairline border border-hairline">
        {(["bar", "menu"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => {
              setMode(m);
              if (user) void setMyMobileNav(m).catch(() => {});
            }}
            className={cn("flex h-10 items-center justify-center gap-2 text-[11px] tracking-[0.14em] uppercase transition-colors", mode === m ? "bg-ink text-bg" : "text-muted")}
          >
            <Icon name={m === "bar" ? "dashboard" : "menu"} className="h-4 w-4" /> {t(m === "bar" ? "navBar" : "navMenu")}
          </button>
        ))}
      </div>
    </div>
  );
}
