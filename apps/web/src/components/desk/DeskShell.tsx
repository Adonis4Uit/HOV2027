"use client";
import { LiveCall } from "@/components/team/Doors";
import { useEffect, useState } from "react";
import { LightboxProvider } from "@/components/admin/Lightbox";
import { ToastProvider } from "@/components/admin/Toaster";
import { ModelCardHost } from "@/components/aistudio/ModelCard";
import { MediaPickerHost } from "@/components/aistudio/MediaLibrary";
import { PromptPickerHost } from "@/components/aistudio/PromptVault";
import { Mark } from "@/components/brand/Logo";
import { Icon, type IconName } from "@/components/icons/Icon";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { TeamHere } from "@/components/team/TeamHere";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { setMyLocale } from "@/lib/actions/account";
import { cn } from "@/lib/cn";
import type { MyDesk } from "@/lib/desk-server";
import { toDesk } from "@/lib/desks";
import type { NoticeConfig } from "@/lib/notices";
import { supabaseBrowser } from "@/lib/supabase/client";

const T = {
  pl: { home: "Dziś", more: "Więcej", close: "Zamknij", site: "Strona", mine: "Twoje panele", admin: "Administracja", light: "Jasny wygląd", dark: "Ciemny wygląd", menu: "Menu panelu", go: "Przejdź do" },
  en: { home: "Today", more: "More", close: "Close", site: "The site", mine: "Your panels", admin: "Administration", light: "Light look", dark: "Dark look", menu: "Menu of the panel", go: "Go to" },
  it: { home: "Oggi", more: "Altro", close: "Chiudi", site: "Il sito", mine: "I tuoi pannelli", admin: "Amministrazione", light: "Aspetto chiaro", dark: "Aspetto scuro", menu: "Menu del pannello", go: "Vai a" },
};
type Lang = keyof typeof T;

/** A panel of the team: a coloured column on a computer, a bar at the bottom on a phone. Nothing here leads to the administration, except for who has it. */
export function DeskShell({ desks, admin, lang, user, notices, children }: { desks: MyDesk[]; admin: boolean; lang: Lang; user: string; notices?: NoticeConfig; children: React.ReactNode }) {
  const t = T[lang], path = usePathname(), router = useRouter(), now = desks.find((d) => path.startsWith(`/desk/${d.id}`)) ?? desks[0]!, [open, setOpen] = useState(false), [wait, setWait] = useState<Record<string, number>>({});
  const at = path.split("/")[3] ?? "", ready = path !== "/desk";
  useEffect(() => setOpen(false), [path]);
  // What waits, next to the entries; refreshed when coming back to the window.
  useEffect(() => {
    let off = false;
    const ask = () => void supabaseBrowser().rpc("desk_todo" as never).then(({ data }) => { if (!off && data) setWait(((data as unknown as Record<string, Record<string, number>>)[now.id]) ?? {}); });
    ask(); const again = () => { if (document.visibilityState === "visible") ask(); }, id = window.setInterval(again, 90_000);
    document.addEventListener("visibilitychange", again);
    return () => { off = true; clearInterval(id); document.removeEventListener("visibilitychange", again); };
  }, [now.id, path]);
  // The tools shared with the administration point to /admin/…: from here they stay in the panel.
  useEffect(() => {
    const all = desks.map((d) => ({ id: d.id, items: d.items.map((i) => i.id) }));
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const a = (e.target as Element | null)?.closest?.("a") as HTMLAnchorElement | null; if (!a || a.origin !== location.origin || a.hasAttribute("data-out")) return;
      const p = a.pathname.replace(/^\/(pl|en|it)(?=\/)/, ""); if (!/^\/admin(\/|$)/.test(p)) return;
      const to = toDesk(p + a.search + a.hash, all, now.id);
      if (!to) { if (!admin) { e.preventDefault(); e.stopPropagation(); } return; }
      e.preventDefault(); e.stopPropagation();
      if (a.target === "_blank") window.open(`/${lang}${to}`, "_blank"); else router.push(to);
    };
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, [desks, now.id, admin, lang, router]);
  const items: { id: string; href: string; name: string; icon: IconName; n: number }[] = [{ id: "", href: `/desk/${now.id}`, name: t.home, icon: "sun", n: 0 }, ...now.items.map((i) => ({ id: i.admin ?? i.id, href: `/desk/${now.id}/${i.admin ?? i.id}`, name: i.name, icon: i.icon, n: i.todo ? (wait[i.todo] ?? 0) : 0 }))];
  const say = async (x: string) => { await setMyLocale(x); router.replace(path + location.search, { locale: x }); };
  const bar = items.length > 5 ? items.slice(0, 4) : items, count = (n: number, on?: boolean) => n > 0 && <span className={cn("grid h-6 min-w-6 shrink-0 place-items-center rounded-full px-1.5 text-[13px] tabular-nums", on ? "bg-white text-[var(--desk)]" : "bg-[#E8C27A] text-[#1A0A14]")}>{n > 99 ? "99+" : n}</span>;
  const others = (
    <div className="space-y-1">
      {(desks.length > 1 || admin) && <p className="px-3 pb-1 text-[14px] opacity-70">{t.mine}</p>}
      {(desks.length > 1 ? desks : []).map((d) => <Link key={d.id} href={`/desk/${d.id}`} aria-current={d.id === now.id ? "true" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15.5px] leading-tight", d.id === now.id ? "bg-white/12" : "opacity-85 hover:bg-white/8 hover:opacity-100")}><span aria-hidden className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-white/40" style={{ background: d.color }} />{d.name}</Link>)}
      {admin && <Link href="/admin" data-out className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15.5px] leading-tight opacity-85 hover:bg-white/8 hover:opacity-100"><Icon name="shield" className="h-4 w-4 shrink-0" />{t.admin}</Link>}
    </div>
  );
  const foot = (
    <div className="flex items-center justify-between gap-3 px-3">
      <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-[15px] opacity-85 hover:opacity-100"><Icon name="external" className="h-4 w-4" />{t.site}</Link>
      <div className="flex gap-0.5">{(["pl", "en", "it"] as const).map((x) => <button key={x} type="button" aria-pressed={x === lang} onClick={() => void say(x)} className={cn("min-h-10 min-w-10 rounded-lg text-[14px] uppercase", x === lang ? "bg-white/15" : "opacity-70 hover:opacity-100")}>{x}</button>)}</div>
    </div>
  );
  return (
    <ToastProvider config={notices}><LightboxProvider>
      <div style={{ ["--desk" as string]: now.color }} className="min-h-svh bg-[#FBF8F3] text-[#17151A] [--admin-top:4rem] lg:[--admin-top:0px] dark:bg-[#0F0D11] dark:text-[#EDE8E0]">
        <aside className="fixed inset-y-3 left-3 z-40 hidden w-[17.5rem] flex-col overflow-hidden rounded-[28px] bg-[var(--desk)] text-[#FBF3E8] lg:flex">
          <div className="px-6 pt-7 pb-5"><Mark className="h-9 w-auto text-[#E8C27A]" /><p className="mt-5 font-display text-[1.75rem] leading-[1.05] text-balance">{now.name}</p><p className="mt-2 truncate text-[15px] opacity-75">{user}</p></div>
          <nav aria-label={t.menu} className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 pb-4">
            {items.map((i) => { const on = ready && at === i.id; return <Link key={i.id} href={i.href} aria-current={on ? "page" : undefined} className={cn("flex min-h-12 items-center gap-3 rounded-2xl px-3.5 text-[16px] leading-tight transition-colors", on ? "bg-white text-[var(--desk)]" : "hover:bg-white/10")}><Icon name={i.icon} className="h-5 w-5 shrink-0" /><span className="min-w-0 flex-1">{i.name}</span>{count(i.n)}</Link>; })}
            {/* On a low screen the tools of this panel come first, the other panels follow while scrolling. */}
            <div className="!mt-5 border-t border-white/15 pt-4">{others}</div>
          </nav>
          <div className="border-t border-white/15 px-3 py-3">{foot}</div>
        </aside>
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 bg-[var(--desk)] px-4 text-[#FBF3E8] lg:hidden"><Mark className="h-7 w-auto shrink-0 text-[#E8C27A]" /><p className="min-w-0 flex-1 truncate font-display text-[1.3rem] leading-tight">{now.name}</p><ThemeToggle labels={{ light: t.light, dark: t.dark }} className="h-11 w-11" /></header>
        <div className="hidden justify-end px-10 pt-5 lg:flex"><ThemeToggle labels={{ light: t.light, dark: t.dark }} className="h-11 w-11 text-ink" /></div>
        <LiveCall /><ModelCardHost /><MediaPickerHost /><PromptPickerHost />
        <main className="hov-admin-main mx-auto max-w-[1320px] min-w-0 px-4 pt-8 pb-32 md:px-10 lg:pt-4 lg:pb-16 lg:pl-[20.5rem] 2xl:max-w-[1640px]"><TeamHere />{children}</main>
        <nav aria-label={t.menu} className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-[#FBF8F3]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden dark:border-white/10 dark:bg-[#0F0D11]/95">
          <ul className="grid auto-cols-fr grid-flow-col">
            {bar.map((i) => { const on = ready && at === i.id; return <li key={i.id}><Link href={i.href} aria-current={on ? "page" : undefined} className={cn("relative flex min-h-[4.4rem] flex-col items-center justify-start pt-2.5 gap-1 px-1 text-center text-[13px] leading-tight", on ? "font-medium text-[var(--desk)] dark:text-[#E8C27A]" : "opacity-75")}><span className="relative"><Icon name={i.icon} className="h-[22px] w-[22px]" />{i.n > 0 && <span className="absolute -top-2 -right-3 grid h-5 min-w-5 place-items-center rounded-full bg-[#B0325A] px-1 text-[12px] text-white">{i.n > 99 ? "99+" : i.n}</span>}</span><span className="line-clamp-2">{i.name}</span></Link></li>; })}
            <li><button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cn("flex min-h-[4.4rem] w-full flex-col items-center justify-start pt-2.5 gap-1 px-1 text-[13px]", open ? "" : "opacity-75")}><Icon name="menu" className="h-[22px] w-[22px]" />{t.more}</button></li>
          </ul>
        </nav>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal aria-label={t.menu}>
            <button type="button" aria-label={t.close} onClick={() => setOpen(false)} className="absolute inset-0 bg-black/50" />
            <div className="absolute inset-x-0 bottom-0 max-h-[82dvh] space-y-4 overflow-y-auto rounded-t-[28px] bg-[var(--desk)] px-4 pt-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-[#FBF3E8]">
              <div className="flex items-center justify-between gap-4 px-3"><p className="min-w-0 truncate text-[16px] opacity-85">{user}</p><button type="button" onClick={() => setOpen(false)} aria-label={t.close} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10"><Icon name="close" className="h-5 w-5" /></button></div>
              <div className="space-y-1">{items.slice(items.length > 5 ? 4 : items.length).map((i) => <Link key={i.id} href={i.href} className={cn("flex min-h-12 items-center gap-3 rounded-2xl px-3.5 text-[16.5px]", at === i.id ? "bg-white text-[var(--desk)]" : "bg-white/6")}><Icon name={i.icon} className="h-5 w-5 shrink-0" /><span className="flex-1">{i.name}</span>{count(i.n)}</Link>)}</div>
              {others}{foot}
            </div>
          </div>
        )}
      </div>
    </LightboxProvider></ToastProvider>
  );
}
