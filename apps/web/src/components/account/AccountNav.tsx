"use client";
import { isTeam, workHref } from "@/lib/team";
import { TestReturn } from "@/components/admin/TestReturn";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { ACCOUNT_GROUPS, ACCOUNT_TABS, accountTab } from "@/lib/account-page";
import { cn } from "@/lib/cn";

/**
 * Account sections, in groups. Desktop: a card with one group open at a time (the one of this page), so the whole menu fits in the
 * window without a scroll bar (owner's request, 25/12; switch «accountFold», off = every group open). Phones: the scrolling strip, plus a button that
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
  const leave = async () => { await signOut(); router.replace("/"); router.refresh(); };
  // The open group of the card: the one of the page you are on; it follows you from page to page.
  // The overview belongs to no group: there the first one is open.
  const at = cur.group === "home" ? "sky" : cur.group, fold = useFeature("accountFold"), [group, setGroup] = useState<string>(at);
  useEffect(() => setGroup(at), [at]);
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
                <p className="mb-2 text-[11px] tracking-[0.19em] text-muted uppercase">{tg(g)}</p>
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
    <nav ref={nav} className="hov-bleed hov-x overflow-x-auto scroll-smooth [scrollbar-width:none] lg:hidden">
      <ul className="flex gap-2">
        {staff && (
          <li>
            <Link href={workHref(profile)} className="flex items-center gap-3 bg-ink px-4 py-3 text-[11px] tracking-[0.2em] whitespace-nowrap text-bg uppercase transition-colors hover:bg-plum">
              <Icon name="shield" className="h-4 w-4 text-[#C6A15B]" />
              {t("admin")}
            </Link>
          </li>
        )}
        {ACCOUNT_TABS.filter((x) => !hide.includes(x.key)).map(({ href, key, icon }) => {
          const active = key === cur.key;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 border px-4 py-3 text-[11px] tracking-[0.2em] whitespace-nowrap uppercase transition-colors",
                  active ? "border-gold bg-gold/10 text-ink" : "border-hairline text-muted hover:text-ink",
                )}
              >
                <Icon name={icon} className={cn("h-4 w-4", active && "text-gold")} />
                {t(key)}
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={leave}
            className="flex items-center gap-3 border border-hairline px-4 py-3 text-[11px] tracking-[0.2em] whitespace-nowrap text-muted uppercase hover:text-ink"
          >
            <Icon name="logout" className="h-4 w-4" />
            {t("logout")}
          </button>
        </li>
      </ul>
    </nav>
    <nav aria-label={tg("all")} className="hidden overflow-hidden rounded-2xl border border-hairline bg-surface/60 lg:block">
      {staff && (
        <Link href={workHref(profile)} className="group/r m-2.5 flex min-h-12 [@media(max-height:830px)]:min-h-10 items-center gap-3 rounded-xl bg-ink px-4 text-[15px] text-bg transition-colors hover:bg-plum hover:text-white">
          <Icon name="shield" className="h-[18px] w-[18px] shrink-0 text-[#C6A15B]" /><span className="min-w-0 flex-1 leading-tight">{t("admin")}</span>
          <Icon name="arrow" className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover/r:translate-x-1" />
        </Link>
      )}
      {ACCOUNT_GROUPS.map((g) => {
        const list = ACCOUNT_TABS.filter((x) => x.group === g && !hide.includes(x.key)), here = cur.group === g, show = !fold || group === g;
        if (!list.length) return null;
        const row = (x: (typeof list)[number]) => (
          <li key={x.href}>
            <Link href={x.href} aria-current={x.key === cur.key ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-xl px-3 py-1.5 [@media(max-height:830px)]:min-h-9 text-[15px] leading-tight transition-colors", x.key === cur.key ? "bg-gold/15 font-medium text-ink" : "text-muted hover:bg-gold/8 hover:text-ink")}>
              <Icon name={x.icon} className={cn("h-[18px] w-[18px] shrink-0", x.key === cur.key ? "text-gold" : "opacity-75")} /><span className="min-w-0">{t(x.key)}</span>
            </Link>
          </li>
        );
        // The overview stands alone at the top, without a group to open.
        if (g === "home") return <ul key={g} className="p-2.5">{list.map(row)}</ul>;
        return (
          <div key={g} className="border-t border-hairline">
            <button type="button" aria-expanded={show} aria-controls={`acc-${g}`} disabled={!fold} onClick={() => setGroup(show ? "" : g)} className="flex min-h-12 w-full items-center gap-3 px-5 [@media(max-height:830px)]:min-h-10 text-left transition-colors enabled:hover:text-gold">
              <span className="min-w-0 flex-1 font-display text-[19px] leading-tight">{tg(g)}</span>
              {here && !show && <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />}
              {fold && <svg aria-hidden viewBox="0 0 10 6" className={cn("h-1.5 w-2.5 shrink-0 text-gold transition-transform duration-300", show && "rotate-180")}><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>}
            </button>
            <div id={`acc-${g}`} inert={!show} className={cn("grid transition-[grid-template-rows] duration-300 ease-[var(--hov-ease)] motion-reduce:transition-none", show ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
              <ul className="min-h-0 overflow-hidden px-2.5"><li aria-hidden className="h-0" />{list.map(row)}<li aria-hidden className="h-2.5" /></ul>
            </div>
          </div>
        );
      })}
      <button type="button" onClick={leave} className="flex min-h-12 w-full items-center gap-3 border-t [@media(max-height:830px)]:min-h-10 border-hairline px-5 text-left text-[15px] text-muted transition-colors hover:text-ink"><Icon name="logout" className="h-[18px] w-[18px] shrink-0 opacity-75" />{t("logout")}</button>
    </nav>
    </>
  );
}
