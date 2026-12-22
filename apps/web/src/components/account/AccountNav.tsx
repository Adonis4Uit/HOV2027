"use client";
import { TestReturn } from "@/components/admin/TestReturn";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

const TABS: [string, string, IconName][] = [
  ["/account", "overview", "dashboard"],
  ["/account/orders", "orders", "orders"],
  ["/account/profile", "profile", "venus"],
  ["/account/passports", "passports", "calculator"],
  ["/account/calendar", "calendar", "moon"],
  ["/account/year", "year", "star"],
  ["/account/readings", "readings", "reading"],
  ["/account/reports", "reports", "journal"],
  ["/account/documents", "documents", "orders"],
  ["/account/size", "size", "atelier"],
  ["/account/wishlist", "wishlist", "heart"],
  ["/account/certificates", "certificates", "shield"],
  ["/account/club", "club", "star"],
  ["/account/community", "community", "users"],
  ["/account/messages", "messages", "mail"],
  ["/account/settings", "settings", "settings"],
];

/** Account sections: a side rail on desktop, a scrolling strip on phones. */
export function AccountNav({ hide = [] }: { hide?: string[] }) {
  const t = useTranslations("Account.nav");
  const path = usePathname();
  const router = useRouter();
  const { signOut, profile } = useAuth();
  const staff = !!profile && profile.role !== "customer";
  // The strip follows where you are: the open tab is brought into view (at once on arrival, gliding after).
  const nav = useRef<HTMLElement>(null);
  const moved = useRef(false);
  // Only a tab that is hidden moves: it comes in at the strip's left padding (never cut at the edge).
  useEffect(() => {
    const el = nav.current;
    const a = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!el || !a || el.scrollWidth <= el.clientWidth) return;
    const r = a.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    if (r.left >= box.left && r.right <= box.right - 8) return;
    const pad = parseFloat(getComputedStyle(el).paddingLeft) || 24;
    el.scrollTo({ left: Math.max(0, el.scrollLeft + r.left - box.left - pad), behavior: moved.current ? "smooth" : "auto" });
    moved.current = true;
  }, [path, staff]);
  return (
    <>
    <TestReturn variant="nav" />
    <nav ref={nav} className="-mx-6 overflow-x-auto scroll-smooth px-6 [scrollbar-width:none] lg:mx-0 lg:overflow-visible lg:px-0">
      <ul className="flex gap-2 lg:flex-col lg:gap-1">
        {staff && (
          <li className="lg:mb-4">
            <Link href="/admin" className="flex items-center gap-3 bg-ink px-4 py-3 text-[11px] tracking-[0.2em] whitespace-nowrap text-bg uppercase transition-colors hover:bg-plum">
              <Icon name="shield" className="h-4 w-4 text-[#C6A15B]" />
              {t("admin")}
            </Link>
          </li>
        )}
        {TABS.filter(([, key]) => !hide.includes(key)).map(([href, key, icon]) => {
          const active = href === "/account" ? path === href : path.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 border px-4 py-3 text-[11px] tracking-[0.2em] whitespace-nowrap uppercase transition-colors lg:border-0 lg:border-l-2",
                  active ? "border-gold bg-gold/10 text-ink" : "border-hairline text-muted hover:text-ink lg:border-transparent",
                )}
              >
                <Icon name={icon} className={cn("h-4 w-4", active && "text-gold")} />
                {t(key)}
              </Link>
            </li>
          );
        })}
        <li className="lg:mt-6">
          <button
            type="button"
            onClick={async () => {
              await signOut();
              router.replace("/");
              router.refresh();
            }}
            className="flex items-center gap-3 border border-hairline px-4 py-3 text-[11px] tracking-[0.2em] whitespace-nowrap text-muted uppercase hover:text-ink lg:border-0 lg:border-l-2 lg:border-transparent"
          >
            <Icon name="logout" className="h-4 w-4" />
            {t("logout")}
          </button>
        </li>
      </ul>
    </nav>
    </>
  );
}
