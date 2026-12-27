"use client";
import { isTeam, roleOf, workHref } from "@/lib/team";
import type { Sign } from "@hov/astro/zodiac";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useFeature, useSiteUi } from "@/components/ui/SiteUi";
import { MyFace } from "@/components/ui/Face";
import { USER_MENU_DEFAULT } from "@/lib/user-menu";
import { LiveCall, LiveDot } from "@/components/team/Doors";
import { UserMenuPanel } from "./UserMenuPanel";

/** The avatar in the header opens a small menu of shortcuts; staff also see the Studio. */
export function AccountMenu() {
  const t = useTranslations("AccountMenu");
  const tr = useTranslations("Roles");
  const { hovApp, userMenu } = useSiteUi();
  const menu = userMenu ?? USER_MENU_DEFAULT;
  const locale = useLocale();
  const { user, profile, signOut } = useAuth();
  const edit = useFeature("pageEdit");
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
  const staff = isTeam(profile);
  return (
    <div ref={box} className="relative">
      <button
        data-tour="account"
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("open")}
        onClick={() => setOpen((v) => !v)}
        className="group relative ml-1 flex h-8 w-8 items-center justify-center rounded-full border border-gold sm:ml-0 sm:h-9 sm:w-9 font-display text-[15px] text-gold transition-colors hover:bg-gold hover:text-bg"
      >
        <MyFace sizes="40px">{initial}</MyFace>
        {staff && <LiveDot />}
        {venus && (
          <span className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-bg ring-2 ring-bg">
            <Icon name={ZODIAC_ICONS[venus]} className="h-2.5 w-2.5" />
          </span>
        )}
      </button>
      <div
        role="menu"
        style={{ ["--um-w" as string]: `${menu.width}px` }}
        className={cn(
          "absolute top-[calc(100%+14px)] right-0 z-[80] w-[min(var(--um-w),calc(100vw-2rem))] max-h-[calc(100dvh-6rem)] origin-top-right overflow-y-auto overscroll-contain border border-hairline bg-bg shadow-[0_24px_60px_-20px_rgba(0,0,0,0.35)] transition-[opacity,transform] duration-300 ease-[var(--hov-ease)]",
          open ? "visible scale-100 opacity-100" : "invisible scale-95 opacity-0",
        )}
      >
        <UserMenuPanel
          menu={menu}
          locale={locale}
          t={(k) => t(k as Parameters<typeof t>[0])}
          roleLabel={tr(profile?.role ?? "customer")}
          name={name}
          initial={initial}
          venus={venus}
          staff={!!staff}
          canEdit={edit && roleOf(profile) === "admin"}
          work={workHref(profile)}
          hovAppAccount={!!hovApp?.account}
          onNavigate={() => setOpen(false)}
          onSignOut={async () => {
            await signOut();
            setOpen(false);
            router.replace("/");
            router.refresh();
          }}
        />
      </div>
      {staff && <LiveCall />}
    </div>
  );
}
