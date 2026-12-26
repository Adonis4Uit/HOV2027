"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/components/auth/AuthProvider";
import { useBag } from "@/components/bag/BagProvider";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NavIcon } from "@/components/icons/NavIcon";
import { useSiteUi } from "@/components/ui/SiteUi";
import { TabIcon, type TabSet } from "@/components/icons/TabIcons";
import { Link, usePathname } from "@/i18n/navigation";
import { cn, tabWord } from "@/lib/cn";

const KEY = "hov.mobileNav";

/** The visitor's choice on phones: app-like bottom bar or the classic menu only. */
export function useMobileNav(): ["bar" | "menu", (v: "bar" | "menu") => void] {
  const { mobileNav } = useSiteUi();
  const { profile } = useAuth();
  const [local, setLocal] = useState<"bar" | "menu" | null>(null);
  useEffect(() => {
    try {
      const v = localStorage.getItem(KEY);
      if (v === "bar" || v === "menu") setLocal(v);
    } catch {
      /* storage blocked */
    }
  }, []);
  const set = (v: "bar" | "menu") => {
    setLocal(v);
    try {
      localStorage.setItem(KEY, v);
    } catch {
      /* storage blocked */
    }
    window.dispatchEvent(new CustomEvent("hov:mobile-nav", { detail: v }));
  };
  useEffect(() => {
    const on = (e: Event) => setLocal((e as CustomEvent).detail);
    window.addEventListener("hov:mobile-nav", on);
    return () => window.removeEventListener("hov:mobile-nav", on);
  }, []);
  if (mobileNav !== "choice") return [mobileNav, set];
  const mine = local ?? (profile?.mobile_nav === "menu" || profile?.mobile_nav === "bar" ? profile.mobile_nav : null);
  return [mine ?? "bar", set];
}

/**
 * Bottom tab bar on phones (Today, Venus, Oracle, Extra, Readings, Shop, Profile by default), like an installed app.
 * Hidden on tablets and desktop, inside the dashboard, and when the owner or the visitor chose the menu.
 */
export function BottomBar({ shopEnabled }: { shopEnabled: boolean }) {
  const t = useTranslations("Nav");
  const path = usePathname();
  const { user } = useAuth();
  const { items } = useBag();
  const { sections, bottomNav, bottomIcons, bottomSet } = useSiteUi();
  const [mode] = useMobileNav();
  const [sheet, setSheet] = useState(false);
  // The tapped tab lights up at once; the page follows.
  const [pending, setPending] = useState<number | null>(null);
  useEffect(() => {
    setSheet(false);
    setPending(null);
  }, [path]);
  const on = mode === "bar" && !path.startsWith("/admin") && !path.startsWith("/desk") && !path.startsWith("/checkout");

  useEffect(() => {
    const el = document.documentElement;
    if (on) el.dataset.bottombar = "1";
    else delete el.dataset.bottombar;
    return () => {
      delete el.dataset.bottombar;
    };
  }, [on]);

  if (!on) return null;
  const s = sections;
  type Tab = { href: string; label: string; icon: IconName; badge?: number; match: (p: string) => boolean };
  const EXTRA = ["/extra", "/fitting", "/scanner", "/wardrobe", "/today", "/date-night", "/hunt", "/trade-in", "/certificate"];
  const all: Record<string, Tab | null> = {
    today: { href: "/", label: t("tabs.today"), icon: "star", match: (p) => p === "/" },
    venus: s?.venus === false ? null : { href: "/venus", label: t("venus"), icon: "venus", match: (p) => p.startsWith("/venus") },
    oracle: s?.astrology === false
      ? (s?.matrix === false ? null : { href: "/matrix", label: t("matrix"), icon: "matrix", match: (p) => p.startsWith("/matrix") })
      : { href: "/astrology", label: t("tabs.oracle"), icon: "tarot", match: (p) => ["/astrology", "/matrix", "/tarot", "/numerology", "/calculator"].some((x) => p.startsWith(x)) },
    extra: { href: "/extra", label: t("extra"), icon: "plus", match: (p) => EXTRA.some((x) => p.startsWith(x)) },
    readings: s?.readings === false ? null : { href: "/readings", label: t("tabs.readings"), icon: "reading", match: (p) => p.startsWith("/readings") },
    shop: shopEnabled ? { href: "/shop", label: t("shop"), icon: "shop", badge: items.length, match: (p) => p.startsWith("/shop") || p.startsWith("/drops") } : null,
    profile: { href: user ? "/account" : "#account", label: t("tabs.profile"), icon: "account", match: (p) => p.startsWith("/account") || p.startsWith("/login") || p.startsWith("/register") },
  };
  // The owner's order (Admin › Sections); a tab whose section is off simply is not there.
  const tabs = (bottomNav ?? ["today", "venus", "oracle", "extra", "readings", "shop", "profile"]).flatMap((k) => (all[k] ? [{ ...all[k]!, key: k, own: bottomIcons?.[k] }] : []));
  const N = Math.max(1, tabs.length), small = N > 5;
  const here = tabs.findIndex((x) => x.match(path));
  const activeIndex = pending ?? here;
  return (
    <nav aria-label={t("menu")} className="hov-bottombar fixed inset-x-0 bottom-0 z-[45] border-t border-hairline bg-bg pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="relative mx-auto grid h-16 max-w-md" style={{ gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))` }}>
        {/* One indicator that glides from tab to tab. */}
        <li aria-hidden className="pointer-events-none absolute inset-y-0 left-0 transition-transform duration-500 ease-[cubic-bezier(.2,.9,.25,1.15)]" style={{ width: `${100 / N}%`, transform: `translateX(${Math.max(activeIndex, 0) * 100}%)`, opacity: activeIndex < 0 ? 0 : 1 }}>
          <span className="absolute top-0 left-1/2 h-[2px] w-8 -translate-x-1/2 rounded-full bg-gold shadow-[0_0_12px_var(--color-gold)]" />
          <span className={cn("absolute top-2 left-1/2 h-9 -translate-x-1/2 rounded-2xl bg-gold/10", small ? "w-10" : "w-12")} />
        </li>
        {tabs.map((x, i) => {
          const active = i === activeIndex;
          return (
            <li key={x.href} className="relative">
              <Link
                href={x.href === "#account" ? "/login" : x.href}
                prefetch={x.href === "#account" ? false : true}
                onClick={(e) => {
                  if (x.href === "#account") {
                    e.preventDefault();
                    setSheet((v) => !v);
                    return;
                  }
                  if (i !== here) setPending(i);
                  else if (path === x.href && window.scrollY > 0) {
                    // Tapping the tab you are on takes you back to its top, like an app.
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }
                }}
                data-tab-index={i} data-nopage={x.href === "#account" ? "" : undefined} aria-current={active ? "page" : undefined} className={cn("relative flex h-full flex-col items-center justify-center gap-1 uppercase transition-[color,transform] duration-200 active:scale-90", small ? "text-[8.5px] tracking-[0.02em]" : "text-[11px] tracking-[0.09em]", active ? "text-ink" : "text-muted")}>
                <span className="relative">
                  {x.own?.icon || x.own?.iconUrl || ((bottomSet ?? "classic") === "classic" && x.key !== "extra") ? (
                    <NavIcon name={x.own?.icon || x.icon} url={x.own?.iconUrl} className={cn(small ? "h-5 w-5" : "h-[22px] w-[22px]", "transition-transform duration-500 ease-[cubic-bezier(.2,.9,.25,1.4)]", active && "-translate-y-0.5 scale-110 text-gold")} />
                  ) : (
                    <TabIcon set={(bottomSet ?? "classic") as TabSet} name={x.key} className={cn(small ? "h-5 w-5" : "h-[22px] w-[22px]", "transition-transform duration-500 ease-[cubic-bezier(.2,.9,.25,1.4)]", active && "-translate-y-0.5 scale-110 text-gold")} />
                  )}
                  {!!x.badge && <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 animate-[hov-pop_.5s_ease-out] items-center justify-center rounded-full bg-plum px-1 font-mono text-[10px] text-white">{x.badge}</span>}
                </span>
                <span className={tabWord(x.label)}>{x.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {sheet && typeof document !== "undefined" && createPortal(<GuestSheet onClose={() => setSheet(false)} />, document.body)}
    </nav>
  );
}

/** For guests, the Profile tab opens this sheet instead of jumping to another page. */
function GuestSheet({ onClose }: { onClose: () => void }) {
  const t = useTranslations("Nav");
  const ta = useTranslations("Auth");
  return (
    <div className="fixed inset-0 z-[60] md:hidden" role="dialog" aria-modal="true">
      <button type="button" aria-label={t("close")} onClick={onClose} className="absolute inset-0 animate-[hov-fade-in_0.3s_both] bg-black/40 backdrop-blur-[2px]" />
      <div className="absolute inset-x-0 bottom-0 animate-[hov-sheet-up_0.45s_cubic-bezier(.2,.9,.25,1)_both] rounded-t-3xl bg-bg px-6 pt-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] shadow-[0_-20px_60px_-20px_rgba(0,0,0,0.5)]">
        <span className="mx-auto block h-1 w-10 rounded-full bg-hairline" />
        <p className="mt-6 text-center font-display text-4xl text-gold">♀</p>
        <p className="mt-3 text-center font-display text-3xl">{ta("login.title")}</p>
        <p className="mx-auto mt-2 max-w-xs text-center text-sm text-muted">{ta("login.lead")}</p>
        <div className="mt-7 grid gap-3">
          <Link href="/login" className="flex h-12 items-center justify-center bg-ink text-[11px] tracking-[0.25em] text-bg uppercase">{ta("signIn")}</Link>
          <Link href="/register" className="flex h-12 items-center justify-center border border-ink text-[11px] tracking-[0.25em] uppercase">{ta("createAccount")}</Link>
        </div>
      </div>
    </div>
  );
}
