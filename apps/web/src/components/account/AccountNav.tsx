"use client";
import { isTeam } from "@/lib/team";
import { TestReturn } from "@/components/admin/TestReturn";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { ACCOUNT_GROUPS, ACCOUNT_TABS, accountTab } from "@/lib/account-page";
import { cn } from "@/lib/cn";

/**
 * Account sections, in groups. Desktop: a side rail with the group names. Phones: the scrolling strip, plus a button that
 * opens every section at once (sixteen of them are too many to find by scrolling).
 */
export function AccountNav({ hide = [] }: { hide?: string[] }) {
  const t = useTranslations("Account.nav");
  const tg = useTranslations("Account.groups");
  const path = usePathname();
  const cur = accountTab(path);
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const router = useRouter();
  const { signOut, profile } = useAuth();
  const staff = isTeam(profile);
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
    <div className="mb-3 lg:hidden">
      <button type="button" aria-expanded={open} aria-controls="account-sections" onClick={() => setOpen((v) => !v)} className="flex h-12 w-full items-center justify-between gap-3 border border-hairline px-4 text-[11px] tracking-[0.2em] uppercase">
        <span className="flex min-w-0 items-center gap-3"><Icon name="menu" className="h-4 w-4 shrink-0 text-gold" /><span className="truncate">{tg("all")}</span></span>
        <span aria-hidden className={cn("text-gold transition-transform duration-300", open && "rotate-45")}>＋</span>
      </button>
      {open && (
        <div id="account-sections" className="grid animate-[hov-fade-in_.3s_both] gap-5 border border-t-0 border-hairline p-4">
          {ACCOUNT_GROUPS.map((g) => {
            const list = ACCOUNT_TABS.filter((x) => x.group === g && !hide.includes(x.key));
            return !list.length ? null : (
              <div key={g}>
                <p className="mb-2 text-[10px] tracking-[0.24em] text-muted uppercase">{tg(g)}</p>
                <ul className="grid grid-cols-2 gap-2">
                  {list.map((x) => (
                    <li key={x.href}>
                      <Link href={x.href} onClick={() => setOpen(false)} aria-current={x.key === cur.key ? "page" : undefined} className={cn("flex min-h-12 items-center gap-2.5 border px-3 py-2 text-[13px] leading-tight", x.key === cur.key ? "border-gold bg-gold/10" : "border-hairline")}>
                        <Icon name={x.icon} className="h-4 w-4 shrink-0 text-gold" /><span className="min-w-0">{t(x.key)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
    <nav ref={nav} className="hov-bleed hov-x overflow-x-auto scroll-smooth [scrollbar-width:none] lg:mx-0 lg:overflow-visible lg:px-0">
      <ul className="flex gap-2 lg:flex-col lg:gap-1">
        {staff && (
          <li className="lg:mb-4">
            <Link href="/admin" className="flex items-center gap-3 bg-ink px-4 py-3 text-[11px] tracking-[0.2em] whitespace-nowrap text-bg uppercase transition-colors hover:bg-plum">
              <Icon name="shield" className="h-4 w-4 text-[#C6A15B]" />
              {t("admin")}
            </Link>
          </li>
        )}
        {ACCOUNT_TABS.filter((x) => !hide.includes(x.key)).map(({ href, key, icon, group }, i, all) => {
          const active = key === cur.key;
          const first = group !== "home" && all[i - 1]?.group !== group;
          return (
            <li key={href} className={cn(first && "lg:mt-5")}>
              {first && <p className="mb-1 hidden px-4 text-[9px] tracking-[0.26em] text-muted/80 uppercase lg:block">{tg(group)}</p>}
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 border px-4 py-3 text-[11px] tracking-[0.2em] whitespace-nowrap uppercase transition-colors lg:border-0 lg:border-l-2 lg:py-2.5",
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
