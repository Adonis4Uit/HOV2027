"use client";
import { AdminBell } from "./AdminBell";
import { AdminCommand } from "./AdminCommand";
import { MediaPickerHost } from "@/components/aistudio/MediaLibrary";
import { VaultHost } from "@/components/aistudio/Vault";
import { PromptPickerHost } from "@/components/aistudio/PromptVault";
import { ModelCardHost } from "@/components/aistudio/ModelCard";
import { useEffect, useState } from "react";
import { Mark } from "@/components/brand/Logo";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { setMyLocale } from "@/lib/actions/account";
import { cn } from "@/lib/cn";
import { LightboxProvider } from "./Lightbox";
import { ToastProvider } from "./Toaster";
import type { NoticeConfig } from "@/lib/notices";

const ICONS: Record<string, IconName> = {
  aieasy: "star",
  categories: "filter",
  site: "globe",
  menus: "menu",
  theme: "eye",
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
  overview: "dashboard", products: "shop", orders: "orders", readings: "reading", reports: "star", users: "users", journal: "journal", newsletter: "mail", settings: "settings",
};

type ShellDict = { nav: Record<string, string>; roles: Record<string, string>; brand: string; backToSite: string };

/** The Studio: dark rail, quiet canvas. Collapses to a drawer on phones. */
export function AdminShell({ sections, d, lang, user, children, notices, hidden = [], blocked = [] }: { hidden?: string[]; blocked?: string[]; sections: string[]; d: ShellDict; lang: string; user: { name: string; role: string }; children: React.ReactNode; notices?: NoticeConfig }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState<boolean | null>(null);
  useEffect(() => setOpen(false), [path]);
  const href = (s: string) => (s === "overview" ? "/admin" : s === "aistudio" ? "/aistudio" : `/admin/${s}`);
  // A section turned off in «Master options»: whoever opens its address goes back to the overview.
  const stop = blocked.some((s) => s !== "overview" && (path === href(s) || path.startsWith(href(s) + "/")));
  useEffect(() => {
    if (stop) router.replace("/admin");
  }, [stop, router]);
  const setLang = async (l: string) => {
    await setMyLocale(l);
    router.replace(path, { locale: l });
  };
  const rail = (
    <div className="flex h-full flex-col bg-[#111014] text-[#EDE8E0]">
      <div className="flex items-center gap-3 border-b border-white/10 px-6 py-6">
        <Mark className="h-8 w-auto text-[#C6A15B]" />
        <div>
          <p className="font-display text-lg leading-none">House of Venus</p>
          <p className="mt-1 text-[10px] tracking-[0.3em] text-white/40 uppercase">{d.brand}</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5"><AdminCommand sections={sections} nav={d.nav} icons={ICONS} lang={lang} dark compact keys={false} /><AdminBell lang={lang} dark /></div>
      </div>
      <div className="relative min-h-0 flex-1">
      <nav onScroll={(e) => { const el = e.currentTarget; setMore(el.scrollTop + el.clientHeight < el.scrollHeight - 8); }} ref={(el) => { if (el && more === null) setMore(el.scrollHeight > el.clientHeight + 8); }} className="hov-admin-nav h-full space-y-1 overflow-y-auto px-3 py-6">
        {sections.map((s) => {
          const active = s === "overview" ? path === "/admin" : path.startsWith(href(s));
          return (
            <Link
              key={s}
              href={href(s)}
              className={cn(
                "group flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] transition-colors",
                active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white",
              )}
            >
              <Icon name={ICONS[s] ?? "star"} className={cn("h-[18px] w-[18px]", active ? "text-[#C6A15B]" : "text-white/40 group-hover:text-white/70")} />
              {d.nav[s]}
              {hidden.includes(s) && <span className="ml-auto rounded-full border border-red-400/40 px-1.5 text-[9px] tracking-wider text-red-300 uppercase">off</span>}
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#C6A15B]" />}
            </Link>
          );
        })}
        <div className="h-10" aria-hidden />
      </nav>
      {/* More entries below: a gold fade and a hint that moves, until the end of the list is reached. */}
      <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 bottom-0 flex h-20 items-end justify-center bg-gradient-to-t from-[#111014] via-[#111014]/85 to-transparent pb-2 transition-opacity duration-500", more ? "opacity-100" : "opacity-0")}>
        <span className="flex animate-bounce items-center gap-1.5 rounded-full border border-[#C6A15B]/50 bg-[#111014] px-3 py-1 text-[10px] tracking-[0.2em] text-[#C6A15B] uppercase">{d.nav.more ?? "More"} ↓</span>
      </div>
      </div>
      <div className="space-y-4 border-t border-white/10 px-6 py-5">
        <div className="flex gap-1 text-[10px] tracking-[0.2em] uppercase">
          {["pl", "en", "it"].map((l) => (
            <button key={l} type="button" onClick={() => setLang(l)} className={cn("rounded px-2 py-1", l === lang ? "bg-white/15 text-white" : "text-white/40 hover:text-white")}>
              {l}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#C6A15B] font-display text-sm text-[#111014]">{user.name.charAt(0).toUpperCase()}</span>
          <div className="min-w-0">
            <p className="truncate text-sm">{user.name}</p>
            <p className="text-[10px] tracking-[0.2em] text-white/40 uppercase">{d.roles[user.role]}</p>
          </div>
        </div>
        <Link href="/" className="flex items-center gap-2 text-[11px] tracking-[0.2em] text-white/50 uppercase hover:text-white">
          <Icon name="external" className="h-4 w-4" /> {d.backToSite}
        </Link>
      </div>
    </div>
  );
  return (
    <ToastProvider config={notices}>
    <LightboxProvider>
    <div className="min-h-svh bg-[#F6F3EE] text-[#17151A] dark:bg-[#0E0D10] dark:text-[#EDE8E0]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">{rail}</aside>
      <div className={cn("fixed inset-0 z-50 lg:hidden", open ? "" : "pointer-events-none")}>
        <button type="button" aria-label="Close" onClick={() => setOpen(false)} className={cn("absolute inset-0 bg-black/50 transition-opacity", open ? "opacity-100" : "opacity-0")} />
        <div className={cn("absolute inset-y-0 left-0 w-72 transition-transform duration-500", open ? "translate-x-0" : "-translate-x-full")}>{rail}</div>
      </div>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-black/5 bg-[#F6F3EE]/90 px-4 backdrop-blur lg:hidden dark:border-white/10 dark:bg-[#0E0D10]/90">
          <button type="button" onClick={() => setOpen(true)} aria-label="Menu" className="p-1">
            <Icon name="menu" className="h-6 w-6" />
          </button>
          <p className="font-display text-lg">House of Venus · {d.brand}</p>
          <div className="ml-auto flex items-center gap-1.5"><AdminCommand sections={sections} nav={d.nav} icons={ICONS} lang={lang} compact keys={false} /><AdminBell lang={lang} /></div>
        </header>
        <ModelCardHost />
      <MediaPickerHost />
      <VaultHost />
      <PromptPickerHost />
        <main className="hov-admin-main mx-auto max-w-[1400px] min-w-0 px-4 py-8 md:px-10 md:py-10">
          <div className="mb-6 flex justify-end"><AdminCommand sections={sections} nav={d.nav} icons={ICONS} lang={lang} /></div>
          {stop ? null : children}
        </main>
      </div>
    </div>
    </LightboxProvider>
    </ToastProvider>
  );
}
