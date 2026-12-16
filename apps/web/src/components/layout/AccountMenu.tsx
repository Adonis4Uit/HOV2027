"use client";
import type { Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, type IconName, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useSiteUi } from "@/components/ui/SiteUi";

/** The avatar in the header opens a small menu of shortcuts; staff also see the Studio. */
export function AccountMenu() {
  const t = useTranslations("AccountMenu");
  const tr = useTranslations("Roles");
  const { hovApp } = useSiteUi();
  const { user, profile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const router = useRouter();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  if (!user) return null;

  const name = profile?.full_name || user.email || "";
  const initial = name.trim().charAt(0).toUpperCase();
  const venus = profile?.venus_sign as Sign | null;
  const staff = profile && profile.role !== "customer";
  const items: [string, string, IconName][] = [
    ["/account", "overview", "dashboard"],
    ["/account/orders", "orders", "orders"],
    ["/account/profile", "profile", "venus"],
    ["/account/readings", "readings", "reading"],
    ["/account/wishlist", "wishlist", "heart"],
    ["/matrix", "matrix", "matrix"],
    ["/account/settings", "settings", "settings"],
  ];

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("open")}
        onClick={() => setOpen((v) => !v)}
        className="group relative ml-1 flex h-8 w-8 items-center justify-center rounded-full border border-gold sm:ml-0 sm:h-9 sm:w-9 font-display text-[15px] text-gold transition-colors hover:bg-gold hover:text-bg"
      >
        {initial}
        {venus && (
          <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-bg ring-2 ring-bg">
            <Icon name={ZODIAC_ICONS[venus]} className="h-2.5 w-2.5" />
          </span>
        )}
      </button>
      <div
        role="menu"
        className={cn(
          "absolute top-[calc(100%+14px)] right-0 z-[80] w-[min(300px,calc(100vw-2rem))] origin-top-right border border-hairline bg-bg shadow-[0_24px_60px_-20px_rgba(0,0,0,0.35)] transition-[opacity,transform] duration-300 ease-[var(--hov-ease)]",
          open ? "visible scale-100 opacity-100" : "invisible scale-95 opacity-0",
        )}
      >
        <div className="flex items-center gap-3 border-b border-hairline p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink font-display text-lg text-bg">{initial}</span>
          <div className="min-w-0">
            <p className="truncate font-display text-lg leading-tight">{name}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-muted uppercase">
              {venus && <Icon name={ZODIAC_ICONS[venus]} className="h-3 w-3 text-gold" />}
              {tr(profile?.role ?? "customer")}
            </p>
          </div>
        </div>
        {staff && (
          <Link href="/admin" role="menuitem" className="group flex items-center gap-3 border-b border-hairline bg-ink px-4 py-3.5 text-[11px] tracking-[0.22em] text-bg uppercase transition-colors hover:bg-plum">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#C6A15B] text-[#C6A15B]"><Icon name="shield" className="h-4 w-4" /></span>
            {t("admin")}
            <Icon name="arrow" className="ml-auto h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        )}
        <ul className="py-2">
          {items.map(([href, key, icon]) => (
            <li key={href}>
              <Link href={href} role="menuitem" className="group flex items-center gap-3 px-4 py-2.5 text-[13px] transition-colors hover:bg-gold/10">
                <Icon name={icon} className="h-4 w-4 text-gold transition-transform duration-300 group-hover:scale-110" />
                <span className="transition-transform duration-300 group-hover:translate-x-0.5">{t(key)}</span>
              </Link>
            </li>
          ))}
          {hovApp?.account && (
            <li>
              <Link href="/hovapp" role="menuitem" className="group mx-3 mt-1.5 flex items-center gap-3 rounded-full border border-gold/45 bg-gold/10 px-3.5 py-2 text-[11px] tracking-[0.2em] uppercase transition-colors hover:bg-gold/20">
                <Icon name="venus" className="h-4 w-4 text-gold" />
                HOV APP
              </Link>
            </li>
          )}
        </ul>
        <button
          type="button"
          role="menuitem"
          onClick={async () => {
            await signOut();
            setOpen(false);
            router.replace("/");
            router.refresh();
          }}
          className="flex w-full items-center gap-3 border-t border-hairline px-4 py-3 text-[11px] tracking-[0.22em] text-muted uppercase hover:text-ink"
        >
          <Icon name="logout" className="h-4 w-4" /> {t("logout")}
        </button>
      </div>
    </div>
  );
}
