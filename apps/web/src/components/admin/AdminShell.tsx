"use client";
import { TeamHere } from "@/components/team/TeamHere";
import { DoorTiles, LiveCall } from "@/components/team/Doors";
import { AdminBell } from "./AdminBell";
import { isInstalled, leaveAdmin } from "@/lib/admin-back";
import { AdminCommand } from "./AdminCommand";
import { FavList, FavStar } from "./AdminFavs";
import { ComboList, ComboRunner } from "./Combos";
import { PageHelp } from "./PageHelp";
import { useAdminFavs } from "@/lib/admin-favs";
import { MediaPickerHost } from "@/components/aistudio/MediaLibrary";
import { VaultHost } from "@/components/aistudio/Vault";
import { PromptPickerHost } from "@/components/aistudio/PromptVault";
import { ModelCardHost } from "@/components/aistudio/ModelCard";
import { useEffect, useRef, useState } from "react";
import { Mark } from "@/components/brand/Logo";
import { Icon, ICON_NAMES, type IconName } from "@/components/icons/Icon";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { setMyLocale } from "@/lib/actions/account";
import { cn } from "@/lib/cn";
import { LightboxProvider } from "./Lightbox";
import { ToastProvider } from "./Toaster";
import type { NoticeConfig } from "@/lib/notices";
import { ADMIN_NAV_DEFAULT, ADMIN_NAV_GROUPED, navGroups, type AdminNavCfg } from "@/lib/admin-nav";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { finder } from "@/lib/find";

export const ADMIN_ICONS: Record<string, IconName> = {
  labtest: "matrix",
  paneleditor: "edit",
  desks: "users",
  control: "shield",
  many: "edit",
  combos: "arrow",
  venustraits: "venus",
  aieasy: "star",
  categories: "filter",
  site: "globe",
  menus: "menu",
  theme: "eye",
  plan: "sun",
  letters: "mail",
  notices: "star",
  zine: "journal",
  sitemap: "globe",
  help: "reading",
  stats: "chart",
  sections: "eye",
  discounts: "gift",
  emails: "mail",
  social: "social",
  community: "users",
  guides: "journal",
  hovapp: "venus",
  ai: "eye",
  aistudio: "star",
  lab: "star",
  plus: "star",
  podcast: "journal",
  extras: "gift",
  pages: "reading",
  legal: "shield",
  news: "star",
  content: "edit",
  oracle: "tarot",
  media: "upload",
  files: "atelier",
  notifications: "mail",
  master: "shield",
  options: "filter", tailoring: "edit", interactive: "globe", astro: "tarot", overview: "dashboard", today: "check", inbox: "mail", products: "shop", orders: "orders", readings: "reading", reports: "star", users: "users", journal: "journal", newsletter: "mail", settings: "settings",
};

const DESK = {
  pl: { find: "Znajdź w menu", none: "Nic takiego nie ma w menu.", light: "Jasny wygląd", dark: "Ciemny wygląd", home: "Panel" },
  en: { find: "Find in the menu", none: "Nothing like that in the menu.", light: "Light look", dark: "Dark look", home: "Panel" },
  it: { find: "Trova nel menu", none: "Nel menu non c'è niente così.", light: "Aspetto chiaro", dark: "Aspetto scuro", home: "Pannello" },
};
type ShellDict = { nav: Record<string, string>; roles: Record<string, string>; brand: string; backToSite: string };

/** The Studio: dark rail, quiet canvas. Collapses to a drawer on phones. */
const PANELS = { pl: "Panele zespołu", en: "Panels of the team", it: "Pannelli del team" };
export function AdminShell({ sections, d: dict, cfg = ADMIN_NAV_DEFAULT, lang, user, children, notices, desk = true, hidden = [], blocked = [], favs: firstFavs = null, combos = null, help = true, shortcuts = true }: { /** My shortcuts, from admin_prefs. */ combos?: unknown; /** The «?» of every page (switch «pageHelp»). */ help?: boolean; /** Switch «adminCombos». */ shortcuts?: boolean; /** My favourites, from admin_prefs. */ favs?: unknown; /** On a computer: a bar at the top and the menu in groups (switch «adminDesk»). */ desk?: boolean; hidden?: string[]; blocked?: string[]; /** The menu made in Admin › Admin Panel Editor. */ cfg?: AdminNavCfg; sections: string[]; d: ShellDict; lang: string; user: { id?: string; name: string; role: string }; children: React.ReactNode; notices?: NoticeConfig }) {
  const L = (["pl", "en", "it"].includes(lang) ? lang : "en") as "pl" | "en" | "it";
  // Names and icons chosen in the editor over the original ones, also in the search.
  const d: ShellDict = { ...dict, nav: { ...dict.nav, ...Object.fromEntries(Object.entries(cfg.labels).filter(([, v]) => v[L]).map(([k, v]) => [k, v[L]!])) } };
  const ICONS: Record<string, IconName> = { ...ADMIN_ICONS, ...(Object.fromEntries(Object.entries(cfg.icons).filter(([, v]) => (ICON_NAMES as string[]).includes(v))) as Record<string, IconName>) };
  const { favs, save: saveFavs } = useAdminFavs(user.id ?? "", firstFavs);
  const groups = navGroups(cfg, sections);
  // On a computer, as long as nobody made groups in the editor, the long list is shown in the ready ones: open the one in use.
  const plain = desk && !cfg.groups.some((g) => Object.keys(g.name).length);
  const deskGroups = plain ? navGroups({ ...cfg, groups: ADMIN_NAV_GROUPED.map((g, i) => ({ ...g, closed: i > 0 })) }, sections) : groups;
  const [find, setFind] = useState("");
  const list = useRef<HTMLElement>(null);
  const [shut, setShut] = useState<Record<string, boolean>>({});
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState<boolean | null>(null);
  useEffect(() => { setOpen(false); setFind(""); }, [path]);
  // The entry of the page in use is always in sight, also after coming back to the dashboard.
  useEffect(() => {
    const box = list.current, el = box?.querySelector<HTMLElement>("[aria-current=page]");
    if (!box || !el) return;
    const top = el.offsetTop - box.offsetTop;
    if (top < box.scrollTop + 20 || top > box.scrollTop + box.clientHeight - 90) box.scrollTop = Math.max(0, top - box.clientHeight / 3);
  }, [path]);
  const href = (s: string) => (s === "overview" ? "/admin?home=1" : s === "aistudio" ? "/aistudio" : `/admin/${s}`);
  // A section turned off in «Master options»: whoever opens its address goes back to the overview.
  const stop = blocked.some((s) => s !== "overview" && (path === href(s) || path.startsWith(href(s) + "/")));
  useEffect(() => {
    if (stop) router.replace("/admin");
  }, [stop, router]);
  // Installed as an app, a page of the site opens in this same window, with a button to come back here (lib/admin-back.ts).
  useEffect(() => {
    if (!isInstalled()) return;
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const a = (e.target as Element | null)?.closest?.("a[target=_blank]") as HTMLAnchorElement | null;
      if (!a || a.origin !== location.origin || a.hasAttribute("download") || /^\/(api|files|media|_next)\/|\.[a-z0-9]{2,5}$/i.test(a.pathname)) return;
      e.preventDefault();
      leaveAdmin(a.pathname + a.search + a.hash);
    };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, []);
  const setLang = async (l: string) => {
    await setMyLocale(l);
    router.replace(path + location.search, { locale: l });
  };
  const here = (s: string) => (s === "overview" ? path === "/admin" : path === href(s) || path.startsWith(href(s) + "/"));
  const now = sections.find((s) => s !== "overview" && here(s)) ?? "overview";
  const hit = finder(find), t2 = DESK[L], sec = path.split("/")[2] || "overview";
  const drawRail = (big: boolean) => {
    const wide = big && desk;
    const shown = wide && hit ? [{ id: "found", name: {}, items: deskGroups.flatMap((g) => g.items).filter((s) => hit(d.nav[s] ?? s)) } as (typeof groups)[number]] : wide ? deskGroups : groups;
    return (
    <div className="flex h-full flex-col text-[#EDE8E0]" style={{ background: cfg.rail }}>
      <div className={cn("flex items-center gap-3 border-b border-white/10 px-6", wide ? "h-16" : "py-6")}>
        <Mark className="h-8 w-auto text-[#C6A15B]" />
        <div>
          <p className="font-display text-lg leading-none whitespace-nowrap">House of Venus</p>
          <p className="mt-1 text-[10px] tracking-[0.3em] text-white/40 uppercase">{d.brand}</p>
        </div>
        {!wide && <div className="ml-auto flex items-center gap-1.5"><AdminCommand sections={sections} nav={d.nav} icons={ICONS} lang={lang} dark compact keys={false} onOpen={() => setOpen(false)} /><AdminBell lang={lang} dark /></div>}
      </div>
      {wide && (
        <label className="relative mx-3 mt-4 block">
          <span className="sr-only">{t2.find}</span>
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input type="search" value={find} onChange={(e) => setFind(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") setFind(""); if (e.key === "Enter" && hit && shown[0]?.items[0]) router.push(href(shown[0].items[0])); }} placeholder={t2.find} className="h-10 w-full rounded-lg border border-white/12 bg-white/[0.06] pr-3 pl-9 text-[13px] text-white outline-none placeholder:text-white/45 focus:border-[#C6A15B]" />
        </label>
      )}
      <div className="relative min-h-0 flex-1">
      <nav onScroll={(e) => { const el = e.currentTarget; setMore(el.scrollTop + el.clientHeight < el.scrollHeight - 8); }} ref={(el) => { if (el && big) list.current = el; if (el && more === null) setMore(el.scrollHeight > el.clientHeight + 8); }} className={cn("hov-admin-nav h-full space-y-1 overflow-y-auto overscroll-contain px-3", wide ? "py-4" : "py-6")}>
        {!hit && <DoorTiles title={PANELS[L as "it"] ?? PANELS.en} accent={cfg.accent} onNavigate={() => setOpen(false)} />}
        {cfg.favs && !hit && <FavList favs={favs} save={saveFavs} lang={L} nav={d.nav} accent={cfg.accent} />}
        {shortcuts && !hit && <ComboList uid={user.id ?? ""} first={combos} accent={cfg.accent} />}
        {wide && !!hit && !shown[0]!.items.length && <p className="px-3 py-4 text-[13px] text-white/60">{t2.none}</p>}
        {shown.map((g) => {
          const name = g.name[L] || g.name.en || g.name.pl || g.name.it;
          const holds = g.items.some(here);
          const closed = !!name && (shut[(wide ? "d-" : "") + g.id] ?? (!!g.closed && !holds));
          return (
            <div key={g.id} className={name ? (closed ? "pb-0.5" : "pb-3") : undefined}>
              {name && (
                <button type="button" aria-expanded={!closed} onClick={() => setShut((x) => ({ ...x, [(wide ? "d-" : "") + g.id]: !closed }))} className={cn("flex w-full items-center justify-between px-3 text-left uppercase opacity-85 transition hover:opacity-100", wide ? "min-h-10 rounded-md text-[11px] tracking-[0.14em] hover:bg-white/5" : "pt-2 pb-1.5 text-[10px] tracking-[0.2em]")} style={{ color: cfg.accent }}>
                  {name}<span aria-hidden className="text-white/40">{closed ? "+" : "−"}</span>
                </button>
              )}
              {!closed && g.items.map((s) => {
                const active = here(s);
                return (
                  <Link
                    key={s}
                    href={href(s)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex items-center gap-3 rounded-md px-3 text-[13px] transition-colors",
                      cfg.compact ? "min-h-9 py-1.5" : "py-2.5",
                      active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white",
                    )}
                  >
                    {cfg.showIcons && <span className={active ? undefined : "text-white/40 group-hover:text-white/70"} style={active ? { color: cfg.accent } : undefined}><Icon name={ICONS[s] ?? "star"} className="h-[18px] w-[18px]" /></span>}
                    {d.nav[s] ?? s}
                    {hidden.includes(s) && <span className="ml-auto rounded-full border border-red-400/40 px-1.5 text-[9px] tracking-wider text-red-300 uppercase">off</span>}
                    {active && <span className="ml-auto h-1.5 w-1.5 rounded-full" style={{ background: cfg.accent }} />}
                  </Link>
                );
              })}
            </div>
          );
        })}
        <div className="h-10" aria-hidden />
      </nav>
      {/* More entries below: a gold fade and a hint that moves, until the end of the list is reached. */}
      <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 bottom-0 flex h-20 items-end justify-center pb-2 transition-opacity duration-500", more ? "opacity-100" : "opacity-0")} style={{ background: `linear-gradient(to top, ${cfg.rail}, ${cfg.rail}D9 40%, transparent)` }}>
        <span className="flex animate-bounce items-center gap-1.5 rounded-full border border-[#C6A15B]/50 bg-[#111014] px-3 py-1 text-[10px] tracking-[0.2em] text-[#C6A15B] uppercase">{d.nav.more ?? "More"} ↓</span>
      </div>
      </div>
      <div className={cn("border-t border-white/10 px-6", wide ? "flex items-center gap-2 py-3.5" : "space-y-4 py-5")}>
        <div className={cn("flex gap-1 text-[10px] uppercase", wide ? "order-last ml-auto shrink-0 tracking-[0.08em]" : "tracking-[0.2em]")}>
          {["pl", "en", "it"].map((l) => (
            <button key={l} type="button" onClick={() => setLang(l)} className={cn("rounded py-1", wide ? "min-h-7 px-1.5" : "px-2", l === lang ? "bg-white/15 text-white" : "text-white/40 hover:text-white")}>
              {l}
            </button>
          ))}
        </div>
        <Link href={sections.includes("labtest") ? "/admin/labtest" : "/admin"} title={d.roles[user.role]} className={cn("flex min-w-0 items-center rounded-md hover:bg-white/5", wide ? "gap-2.5" : "gap-3")}>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#C6A15B] font-display text-sm text-[#111014]">{user.name.charAt(0).toUpperCase()}</span>
          <div className="min-w-0">
            <p className="truncate text-sm">{user.name}</p>
            {!wide && <p className="text-[10px] tracking-[0.2em] text-white/40 uppercase">{d.roles[user.role]}</p>}
          </div>
        </Link>
        {!wide && <Link href="/" className="flex items-center gap-2 text-[11px] tracking-[0.2em] text-white/50 uppercase hover:text-white">
          <Icon name="external" className="h-4 w-4" /> {d.backToSite}
        </Link>}
      </div>
    </div>
    );
  };
  return (
    <ToastProvider config={notices}>
    <LightboxProvider>
    <div className={cn("[--admin-top:3.5rem] min-h-svh bg-[#F6F3EE] text-[#17151A] dark:bg-[#0E0D10] dark:text-[#EDE8E0]", desk ? "lg:[--admin-top:4rem]" : "lg:[--admin-top:0px]")}>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">{drawRail(true)}</aside>
      <div className={cn("fixed inset-0 z-50 lg:hidden", open ? "" : "pointer-events-none")}>
        <button type="button" aria-label="Close" onClick={() => setOpen(false)} className={cn("absolute inset-0 bg-black/50 transition-opacity", open ? "opacity-100" : "opacity-0")} />
        <div className={cn(/* moved with «left», not with a transform: windows opened from inside it keep the size of the screen */ "absolute inset-y-0 w-72 transition-[left,visibility] duration-500", open ? "visible left-0" : "invisible -left-72")}>{drawRail(false)}</div>
      </div>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-black/5 bg-[#F6F3EE]/90 px-4 backdrop-blur lg:hidden dark:border-white/10 dark:bg-[#0E0D10]/90">
          <button type="button" onClick={() => setOpen(true)} aria-label="Menu" className="p-1">
            <Icon name="menu" className="h-6 w-6" />
          </button>
          <p className="min-w-0 flex-1 truncate font-display text-lg"><span className="max-[419px]:hidden">House of Venus</span><span className="min-[420px]:hidden">{sec === "overview" ? "HOV" : d.nav[sec] ?? "HOV"}</span></p>
          <div className="flex shrink-0 items-center gap-1.5">{help && <PageHelp sec={sec} name={d.nav[sec] ?? sec} />}{cfg.favs && <FavStar favs={favs} save={saveFavs} lang={L} />}<AdminCommand sections={sections} nav={d.nav} icons={ICONS} lang={lang} compact keys={false} /><AdminBell lang={lang} /></div>
        </header>
        {desk && (
          <header className="sticky top-0 z-30 hidden h-16 items-center gap-4 border-b border-black/[0.06] bg-[#F6F3EE]/92 px-10 backdrop-blur lg:flex dark:border-white/10 dark:bg-[#0E0D10]/92">
            <nav aria-label={t2.home} className="flex min-w-0 items-center gap-2.5 text-sm">
              <Link href="/admin" className="text-black/50 transition hover:text-black dark:text-white/50 dark:hover:text-white">{t2.home}</Link>
              {now !== "overview" && <><span aria-hidden className="text-black/25 dark:text-white/25">/</span><Link href={href(now)} className="truncate">{d.nav[now] ?? now}</Link></>}
            </nav>
            {cfg.favs && <FavStar favs={favs} save={saveFavs} lang={L} className="-ml-2" />}
            {help && <PageHelp sec={sec} name={d.nav[sec] ?? sec} />}
            <div className="ml-auto flex shrink-0 items-center gap-3">
              <div className="w-60 xl:w-80"><AdminCommand sections={sections} nav={d.nav} icons={ICONS} lang={lang} /></div>
              <ThemeToggle labels={{ light: t2.light, dark: t2.dark }} />
              <AdminBell lang={lang} right />
              <Link href="/" className="flex h-9 items-center gap-2 rounded-full border border-black/10 px-4 text-[13px] whitespace-nowrap transition hover:border-[#C6A15B] dark:border-white/15"><Icon name="external" className="h-4 w-4" />{d.backToSite}</Link>
            </div>
          </header>
        )}
        <ModelCardHost />
      <MediaPickerHost />
      <VaultHost />
      <PromptPickerHost />
        <main className="hov-admin-main mx-auto max-w-[1400px] min-w-0 px-4 py-8 md:px-10 md:py-10 2xl:max-w-[1560px]">
          <div className={cn("mb-6 hidden justify-end lg:flex", desk && "lg:hidden")}><AdminCommand sections={sections} nav={d.nav} icons={ICONS} lang={lang} keys={!desk} /></div>
          {!stop && <TeamHere />}
          {stop ? null : children}
        </main>
        {shortcuts && <ComboRunner nav={d.nav} />}
        <LiveCall />
      </div>
    </div>
    </LightboxProvider>
    </ToastProvider>
  );
}
