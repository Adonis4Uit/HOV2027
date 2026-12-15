"use client";
import { useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/AuthProvider";
import { useBag } from "@/components/bag/BagProvider";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";

/** Account and bag, which depend on this browser's session and bag. */
export function HeaderActions() {
  const t = useTranslations("Nav");
  const { user, profile, loading } = useAuth();
  const { items, setOpen, enabled } = useBag();
  const initial = (profile?.full_name || user?.email || "?").trim().charAt(0).toUpperCase();
  return (
    <>
      {profile && profile.role !== "customer" && (
        <Link href="/admin" className="hidden items-center gap-2 text-[11px] tracking-[0.24em] text-gold uppercase lg:flex">
          <Icon name="dashboard" className="h-4 w-4" /> {t("admin")}
        </Link>
      )}
      {!loading && user ? (
        <Link href="/account" aria-label={t("myAccount")} className="flex items-center gap-2 text-[11px] tracking-[0.24em] uppercase">
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-gold font-display text-sm text-gold">{initial}</span>
          <span className="hidden xl:inline">{t("myAccount")}</span>
        </Link>
      ) : (
        <Link href="/login" className="hidden text-[11px] tracking-[0.24em] uppercase sm:block">
          {t("login")}
        </Link>
      )}
      {enabled && (
        <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-1.5 text-[11px] tracking-[0.24em] uppercase" aria-label={t("bag")}>
          <Icon name="bag" className="h-4 w-4 sm:hidden" />
          <span className="hidden sm:inline">{t("bag")} </span>
          <span className="font-mono">({items.length})</span>
        </button>
      )}
    </>
  );
}
