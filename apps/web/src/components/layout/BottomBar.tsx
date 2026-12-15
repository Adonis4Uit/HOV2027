"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useBag } from "@/components/bag/BagProvider";
import { Icon, type IconName } from "@/components/icons/Icon";
import { useSiteUi } from "@/components/ui/SiteUi";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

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
 * Bottom tab bar on phones (Today, Shop or Venus, Oracle, Readings, Profile), like an installed app.
 * Hidden on tablets and desktop, inside the dashboard, and when the owner or the visitor chose the menu.
 */
export function BottomBar({ shopEnabled }: { shopEnabled: boolean }) {
  const t = useTranslations("Nav");
  const path = usePathname();
  const { user } = useAuth();
  const { items } = useBag();
  const { sections } = useSiteUi();
  const [mode] = useMobileNav();
  const on = mode === "bar" && !path.startsWith("/admin") && !path.startsWith("/checkout");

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
  const tabs: { href: string; label: string; icon: IconName; badge?: number; match: (p: string) => boolean }[] = [
    { href: "/", label: t("tabs.today"), icon: "star", match: (p) => p === "/" },
    shopEnabled
      ? { href: "/shop", label: t("shop"), icon: "shop", badge: items.length, match: (p) => p.startsWith("/shop") || p.startsWith("/drops") }
      : { href: "/venus", label: t("venus"), icon: "venus", match: (p) => p.startsWith("/venus") },
    s?.astrology === false
      ? { href: "/matrix", label: t("matrix"), icon: "matrix", match: (p) => p.startsWith("/matrix") }
      : { href: "/astrology", label: t("tabs.oracle"), icon: "tarot", match: (p) => ["/astrology", "/matrix", "/tarot", "/numerology", "/calculator"].some((x) => p.startsWith(x)) },
    s?.readings === false
      ? { href: "/journal", label: t("journal"), icon: "journal", match: (p) => p.startsWith("/journal") }
      : { href: "/readings", label: t("tabs.readings"), icon: "reading", match: (p) => p.startsWith("/readings") },
    { href: user ? "/account" : "/login", label: t("tabs.profile"), icon: "account", match: (p) => p.startsWith("/account") || p.startsWith("/login") },
  ];
  const activeIndex = tabs.findIndex((x) => x.match(path));
  return (
    <nav aria-label={t("menu")} className="fixed inset-x-0 bottom-0 z-[45] border-t border-hairline bg-bg/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150 md:hidden">
      <ul className="relative mx-auto grid h-16 max-w-md grid-cols-5">
        {/* One indicator that glides from tab to tab. */}
        <li aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-1/5 transition-transform duration-500 ease-[cubic-bezier(.2,.9,.25,1.15)]" style={{ transform: `translateX(${Math.max(activeIndex, 0) * 100}%)`, opacity: activeIndex < 0 ? 0 : 1 }}>
          <span className="absolute top-0 left-1/2 h-[2px] w-8 -translate-x-1/2 rounded-full bg-gold shadow-[0_0_12px_var(--color-gold)]" />
          <span className="absolute top-2 left-1/2 h-9 w-12 -translate-x-1/2 rounded-2xl bg-gold/10" />
        </li>
        {tabs.map((x, i) => {
          const active = i === activeIndex;
          return (
            <li key={x.href} className="relative">
              <Link href={x.href} data-tab-index={i} aria-current={active ? "page" : undefined} className={cn("relative flex h-full flex-col items-center justify-center gap-1 text-[9px] tracking-[0.16em] uppercase transition-[color,transform] duration-200 active:scale-90", active ? "text-ink" : "text-muted")}>
                <span className="relative">
                  <Icon name={x.icon} className={cn("h-[22px] w-[22px] transition-transform duration-500 ease-[cubic-bezier(.2,.9,.25,1.4)]", active && "-translate-y-0.5 scale-110 text-gold")} />
                  {!!x.badge && <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 animate-[hov-pop_.5s_ease-out] items-center justify-center rounded-full bg-plum px-1 font-mono text-[9px] text-white">{x.badge}</span>}
                </span>
                <span className="max-w-full truncate px-1">{x.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
