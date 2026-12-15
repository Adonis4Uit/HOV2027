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
  return (
    <nav aria-label={t("menu")} className="fixed inset-x-0 bottom-0 z-[45] border-t border-hairline bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <ul className="mx-auto grid h-16 max-w-md grid-cols-5">
        {tabs.map((x) => {
          const active = x.match(path);
          return (
            <li key={x.href}>
              <Link href={x.href} aria-current={active ? "page" : undefined} className={cn("relative flex h-full flex-col items-center justify-center gap-1 text-[9px] tracking-[0.16em] uppercase transition-colors", active ? "text-ink" : "text-muted")}>
                <span className={cn("absolute top-0 h-[2px] rounded-full bg-gold transition-all duration-500", active ? "w-8 opacity-100" : "w-0 opacity-0")} />
                <span className="relative">
                  <Icon name={x.icon} className={cn("h-[22px] w-[22px] transition-transform duration-300", active && "scale-110 text-gold")} />
                  {!!x.badge && <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-plum px-1 font-mono text-[9px] text-white">{x.badge}</span>}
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
