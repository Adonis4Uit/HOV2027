"use client";
import { useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/AuthProvider";
import { useBag } from "@/components/bag/BagProvider";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { AccountMenu } from "./AccountMenu";
import { MessagesBell } from "@/components/salon/MessagesBell";
import { NotificationsBell } from "@/components/notifications/NotificationsBell";
import { SearchButton } from "@/components/search/SearchPalette";

/** Account and bag, which depend on this browser's session and bag. */
export function HeaderActions() {
  const t = useTranslations("Nav");
  const { user, loading } = useAuth();
  const { items, setOpen, enabled } = useBag();
  return (
    <>
      {!loading && !user && <span data-hd-guest hidden />}
      <SearchButton />
      <MessagesBell />
      <NotificationsBell />
      {!loading && user ? (
        <AccountMenu />
      ) : (
        <Link href="/login" data-tour="account" className="flex h-9 min-w-8 items-center justify-center gap-2 text-[11px] tracking-[0.24em] uppercase sm:min-w-9">
          <Icon name="account" className="h-4 w-4 sm:hidden" />
          <span className="hidden sm:inline">{t("login")}</span>
        </Link>
      )}
      {enabled && (
        <button type="button" data-tour="bag" onClick={() => setOpen(true)} className="relative flex h-9 min-w-8 items-center justify-center gap-1.5 text-[11px] tracking-[0.24em] uppercase sm:min-w-9" aria-label={`${t("bag")} (${items.length})`}>
          <Icon name="bag" className="h-[18px] w-[18px] sm:hidden" />
          {items.length > 0 && <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 font-mono text-[10px] text-bg sm:hidden">{items.length}</span>}
          <span className="hidden sm:inline">{t("bag")} </span>
          <span className="hidden font-mono sm:inline">({items.length})</span>
        </button>
      )}
    </>
  );
}
