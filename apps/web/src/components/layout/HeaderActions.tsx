"use client";
import { useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/AuthProvider";
import { useBag } from "@/components/bag/BagProvider";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { AccountMenu } from "./AccountMenu";
import { MessagesBell } from "@/components/salon/MessagesBell";
import { SearchButton } from "@/components/search/SearchPalette";

/** Account and bag, which depend on this browser's session and bag. */
export function HeaderActions() {
  const t = useTranslations("Nav");
  const { user, loading } = useAuth();
  const { items, setOpen, enabled } = useBag();
  return (
    <>
      <SearchButton />
      <MessagesBell />
      {!loading && user ? (
        <AccountMenu />
      ) : (
        <Link href="/login" className="flex items-center gap-2 text-[11px] tracking-[0.24em] uppercase">
          <Icon name="account" className="h-4 w-4 sm:hidden" />
          <span className="hidden sm:inline">{t("login")}</span>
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
