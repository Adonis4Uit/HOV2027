"use client";
import { isTeam, roleOf } from "@/lib/team";
import { TestReturn } from "@/components/admin/TestReturn";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, usePathname } from "@/i18n/navigation";
import { Icon, type IconName } from "@/components/icons/Icon";
import { NavIcon } from "@/components/icons/NavIcon";
import { useAuth } from "@/components/auth/AuthProvider";
import { cn } from "@/lib/cn";
import { PrefsPanel } from "./PrefsMenu";
import { openSearch } from "@/components/search/SearchPalette";
import { useLocale, useTranslations } from "next-intl";
import { USER_MENU_DEFAULT } from "@/lib/user-menu";
import { DoorRows } from "@/components/team/Doors";
import { EditButton, UMLink, umLabel } from "./UserMenuPanel";
import { useFeature, useSiteUi } from "@/components/ui/SiteUi";
import { setMyMobileNav } from "@/lib/actions/account";
import { useMobileNav } from "./BottomBar";
import { InstallApp } from "./InstallApp";
import { MENU_GROUPS_DEFAULT, type MenuGroups } from "@/lib/menu-groups";
import { MM_DEFAULT, mobileMenuVars, type MMBlock, type MMOpen, type MMRow, type MobileMenuCfg } from "@/lib/mobile-menu";
import { MenuTree } from "./MenuTree";

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

type Item = { href: string; label: string; icon?: IconName; iconUrl?: string; group?: string };

/**
 * Full-screen menu for small screens. It is portalled to <body>: the header has a
 * backdrop-filter, which would otherwise become the containing block of this fixed
 * panel and squeeze it into the header's height (the "transparent menu" bug).
 */
export function MobileMenu({
  items,
  secondary,
  label,
  closeLabel,
  footnote,
  groupNames,
  groupsCfg = MENU_GROUPS_DEFAULT,
  cfg = MM_DEFAULT,
  tree = [],
}: {
  items: Item[];
  secondary: Item[];
  groupNames?: Record<string, string>;
  label: string;
  closeLabel: string;
  footnote: string;
  groupsCfg?: MenuGroups;
  cfg?: MobileMenuCfg;
  tree?: MMRow[];
}) {
  const own = cfg.mode === "tree" && tree.length > 0;
  const [open, setOpenState] = useState(false);
  // Several opening effects switched on: each opening takes the next one.
  const [fx, setFx] = useState<MMOpen>(own ? cfg.open[0]! : "fade");
  const turn = useRef(0);
  const setOpen = useCallback((v: boolean) => setOpenState(v), []);
  const openMenu = () => {
    if (own) setFx(cfg.open[turn.current++ % cfg.open.length]!);
    // The new effect's starting position first, then the opening.
    requestAnimationFrame(() => requestAnimationFrame(() => setOpenState(true)));
  };
  const searchLabel = useTranslations("Search")("ph");
  const { user, profile } = useAuth();
  const tm = useTranslations("AccountMenu");
  const locale = useLocale();
  const staff = isTeam(profile), edit = useFeature("pageEdit");
  const { hovApp, userMenu } = useSiteUi();
  const um = userMenu ?? USER_MENU_DEFAULT;
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();

  const tn = useTranslations("Nav");
  const panel = useRef<HTMLDivElement>(null);
  // «More below»: a fade over the last entries and a small hint while the menu can still scroll down.
  const [more, setMore] = useState(false);
  const check = useCallback(() => {
    const el = panel.current;
    if (!el) return;
    setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 28);
  }, []);
  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(check, 60);
    window.addEventListener("resize", check);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("resize", check);
    };
  }, [open, check]);

  // Each visitor's own open/closed groups, remembered in the browser (unless the owner turned that off).
  const [mine, setMine] = useState<Record<string, boolean>>({});
  useEffect(() => {
    if (!groupsCfg.remember) return;
    try { setMine(JSON.parse(localStorage.getItem("hov-mm-groups") || "{}")); } catch {}
  }, [groupsCfg.remember]);
  const isOpen = (g: string) => mine[g] ?? groupsCfg.open[g as keyof MenuGroups["open"]] ?? true;
  const toggleGroup = (g: string, v: boolean) => {
    if (isOpen(g) === v) return;
    const next = { ...mine, [g]: v };
    setMine(next);
    if (groupsCfg.remember) try { localStorage.setItem("hov-mm-groups", JSON.stringify(next)); } catch {}
    window.setTimeout(check, 80);
  };

  useEffect(() => setMounted(true), []);
  useEffect(() => setOpen(false), [pathname, setOpen]);
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);

  const go = () => setOpen(false);
  const pad = own ? { paddingInline: cfg.padX } : undefined;
  // The pieces of the menu. The owner's menu shows them in the order chosen in the dashboard; the classic one in the first order.
  const block: Record<MMBlock, React.ReactNode> = {
    prefs: <PrefsPanel className="shrink-0 border-b border-hairline px-6 pt-4 pb-4" />,
    /* Not installed yet: «Install House of Venus» comes first, above the search. */
    installTop: <InstallApp variant="top" className="mx-6 mt-4 shrink-0" />,
    search: (
      <button
              type="button"
              onClick={() => {
                setOpen(false);
                setTimeout(openSearch, 50);
              }}
              className="mx-6 mt-4 flex h-12 shrink-0 items-center gap-3 rounded-full border border-hairline px-5 text-left text-sm text-muted transition-colors hover:border-gold"
            >
              <Icon name="search" className="h-4 w-4 text-gold" /> {searchLabel}
            </button>
    ),
    tree: own ? (
      <div className="shrink-0 pt-3">
        <MenuTree rows={tree} cfg={cfg} shown={open} openLabel={label} onChange={check} link={(href, cls, kids, style, tab) => <Link href={href} onClick={go} className={cls} style={style} tabIndex={tab}>{kids}</Link>} />
      </div>
    ) : (
      <nav className="flex shrink-0 flex-col px-6 pt-2">
              {items.map((it, i) => (
                <Link
                  key={it.href}
                  href={it.href}
                  onClick={() => setOpen(false)}
                  style={{ transitionDelay: open ? `${80 + i * 55}ms` : "0ms" }}
                  className={cn(
                    "group flex items-baseline gap-5 border-b border-hairline py-4 transition-[opacity,transform] duration-700 ease-[var(--hov-ease)]",
                    open ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
                  )}
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center self-center rounded-full border border-hairline text-gold transition-colors group-active:border-gold">
                    <NavIcon name={it.icon} url={it.iconUrl} className="h-[22px] w-[22px]" />
                  </span>
                  <span className="font-display text-[34px] leading-none group-active:italic">{it.label}</span>
                  <span className="ml-auto self-center font-mono text-[11px] tracking-[0.16em] text-muted">{NUMERALS[i]}</span>
                </Link>
              ))}
            </nav>
    ),
    account: user && (
                <div className="hov-um-m flex flex-col gap-2">
                  <TestReturn variant="menu" onDone={() => setOpen(false)} />
                  {roleOf(profile) === "admin" && um.admin.visible && um.admin.mobile && (
                    <UMLink it={{ icon: "shield" }} style={um.admin.style} label={umLabel({ key: "admin", label: um.admin.label }, locale, (k) => tm(k as Parameters<typeof tm>[0]))} href="/admin" onClick={() => setOpen(false)} />
                  )}
                  {staff && <DoorRows place="menu" onNavigate={() => setOpen(false)} />}
                  {edit && roleOf(profile) === "admin" && <EditButton onClick={() => setOpen(false)} />}
                  {um.items.filter((it) => it.visible && it.mobile && (!it.staff || staff) && (!it.hovapp || hovApp?.account)).map((it) => (
                    <UMLink key={it.id} it={it} style={it.style} label={umLabel(it, locale, (k) => tm(k as Parameters<typeof tm>[0]))} href={it.href} onClick={() => setOpen(false)} />
                  ))}
                </div>
              ),
    hovapp: hovApp?.menu && (
                <Link href="/hovapp" onClick={() => setOpen(false)} className="flex items-center justify-between gap-3 rounded-full border border-gold/50 bg-gold/10 px-4 py-3 text-[11px] tracking-[0.24em] uppercase">
                  <span className="flex items-center gap-3"><Icon name="venus" className="h-4 w-4 text-gold" /> HOV APP</span>
                  <Icon name="arrow" className="h-3.5 w-3.5 text-gold" />
                </Link>
              ),
    extra: <div className="flex flex-col gap-3">{(() => {
                const list = secondary.filter((it) => !(hovApp?.menu && it.href === "/hovapp"));
                const row = (it: Item) => (
                  <Link key={it.href} href={it.href} onClick={() => setOpen(false)} className="flex min-h-10 items-center gap-3 text-[11px] tracking-[0.24em] text-muted uppercase">
                    <NavIcon name={it.icon} url={it.iconUrl} className="h-4 w-4 shrink-0 text-gold" />
                    <span className="min-w-0 truncate">{it.label}</span>
                  </Link>
                );
                if (!list.some((it) => it.group)) return list.map(row);
                const order = ["grpOracle", "grpBoutique", "grpHouse", "grpMore"];
                return order.map((g) => {
                  const xs = list.filter((it) => (it.group ?? "grpMore") === g);
                  if (!xs.length) return null;
                  return (
                    <details key={g} open={isOpen(g)} onToggle={(e) => toggleGroup(g, (e.currentTarget as HTMLDetailsElement).open)} className="group/g border-t border-hairline pt-2">
                      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-display text-xl [&::-webkit-details-marker]:hidden">
                        {groupNames?.[g] ?? g}
                        <span className="flex items-center gap-2 font-mono text-[11px] text-muted">{xs.length}<svg aria-hidden viewBox="0 0 10 6" className="h-1.5 w-2.5 transition-transform group-open/g:rotate-180"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.2" /></svg></span>
                      </summary>
                      <div className="grid grid-cols-2 gap-x-4 pb-3">{xs.map(row)}</div>
                    </details>
                  );
                });
              })()}</div>,
    navChoice: <NavChoice />,
    install: <InstallApp />,
    footnote: (
      <p className="mt-auto border-t border-hairline px-6 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] font-mono text-[11px] tracking-[0.14em] text-muted uppercase">
              {footnote}
            </p>
    ),
  };
  const inset: MMBlock[] = ["account", "hovapp", "extra", "navChoice", "install"];

  return (
    <>
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openMenu())}
        data-tour="menu" aria-expanded={open}
        aria-controls="hov-mobile-menu"
        aria-label={open ? closeLabel : label}
        className="-ml-2 flex h-11 w-11 flex-col items-center justify-center gap-[5px] xl:hidden"
      >
        <span className={cn("h-px w-5 bg-ink transition-transform duration-500", open && "translate-y-[3px] rotate-45")} />
        <span className={cn("h-px w-5 bg-ink transition-transform duration-500", open && "-translate-y-[3px] -rotate-45")} />
      </button>

      {mounted &&
        createPortal(
          <div
            id="hov-mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label={label}
            data-lenis-prevent
            ref={panel}
            onScroll={check}
            data-open={open ? "1" : "0"}
            data-fx={fx}
            data-own={own || undefined}
            data-bg={own ? cfg.bg : "theme"}
            style={own ? (mobileMenuVars(cfg) as React.CSSProperties) : undefined}
            className="hov-mm hov-mp fixed inset-x-0 top-[var(--hov-header-h)] bottom-0 z-40 flex flex-col overflow-y-auto overscroll-contain bg-bg text-ink xl:hidden"
          >
            {own ? cfg.blocks.filter((x) => x.on).map((x) => x.id === "footnote" || x.id === "tree" ? (
              <Fragment key={x.id}>{block[x.id]}</Fragment>
            ) : !inset.includes(x.id) ? (
              <div key={x.id} className="mx-auto flex w-full max-w-[52rem] shrink-0 flex-col empty:hidden">{block[x.id]}</div>
            ) : block[x.id] ? (
              <div key={x.id} className="hov-mp-box mx-auto w-full max-w-[52rem] shrink-0 pt-5 empty:hidden" style={pad}>{block[x.id]}</div>
            ) : null) : (
              <>
                {block.prefs}
                {block.installTop}
                {block.search}
                {block.tree}
                <div className="flex shrink-0 flex-col gap-3 px-6 pt-8">{block.account}{block.hovapp}{block.extra}</div>
                <div className="shrink-0 space-y-4 px-6 pt-8 pb-6">{block.navChoice}{block.install}</div>
                {block.footnote}
              </>
            )}
          </div>,
          document.body,
        )}
      {mounted &&
        createPortal(
          <div aria-hidden={!more} className={cn("hov-mm-more pointer-events-none fixed inset-x-0 bottom-0 z-[41] h-28 transition-[opacity,visibility] duration-500 xl:hidden", open && more ? "opacity-100" : "opacity-0")}>
            <span className="absolute inset-0 bg-gradient-to-b from-transparent via-bg/80 to-bg" />
            <button
              type="button"
              tabIndex={open && more ? 0 : -1}
              onClick={() => panel.current?.scrollBy({ top: panel.current.clientHeight * 0.7, behavior: "smooth" })}
              className={cn("absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-gold/50 bg-bg/90 px-4 py-2 text-[11px] tracking-[0.18em] whitespace-nowrap text-ink uppercase shadow-[0_10px_30px_-12px_rgba(0,0,0,0.35)] backdrop-blur-sm", open && more && "pointer-events-auto")}
            >
              <span className="hov-mm-dots flex gap-1" aria-hidden><i /><i /><i /></span>
              {tn("moreBelow")}
              <svg aria-hidden viewBox="0 0 10 6" className="hov-mm-arrow h-1.5 w-2.5 text-gold"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}

/** Bottom bar or menu only: shown when the owner lets each visitor choose. */
function NavChoice() {
  const t = useTranslations("Nav");
  const { mobileNav } = useSiteUi();
  const { user } = useAuth();
  const [mode, setMode] = useMobileNav();
  if (mobileNav !== "choice") return null;
  return (
    <div>
      <span className="mb-1.5 block text-[11px] tracking-[0.12em] text-muted uppercase">{t("navChoice")}</span>
      <div className="grid grid-cols-2 divide-x divide-hairline border border-hairline">
        {(["bar", "menu"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => {
              setMode(m);
              if (user) void setMyMobileNav(m).catch(() => {});
            }}
            className={cn("flex h-10 items-center justify-center gap-2 text-[11px] tracking-[0.14em] uppercase transition-colors", mode === m ? "bg-ink text-bg" : "text-muted")}
          >
            <Icon name={m === "bar" ? "dashboard" : "menu"} className="h-4 w-4" /> {t(m === "bar" ? "navBar" : "navMenu")}
          </button>
        ))}
      </div>
    </div>
  );
}
