"use client";
// HOV APP on a computer (switch «appDesk»): the menu at the side with the tabs, a search in every function and the rooms that open one by one.
// Below 1024 px it is not there: phones and tablets keep the bar at the bottom.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { APP_CATS, type AppCat } from "@/lib/app-catalog";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { useAppItems, type ShownItem } from "./AppExplore";
import { AppLogo } from "./AppLogo";
import { SiteLink } from "./SiteLink";

export function AppRail({ tabs }: { tabs: { href: string; label: string; icon: ReactNode; on: boolean }[] }) {
  const t = useTranslations("HovApp"), th = useTranslations("AppHub"), items = useAppItems(), path = usePathname(), router = useRouter();
  const here = items.find((x) => x.href.split("#")[0] === path && !tabs.some((b) => b.href === path));
  const [q, setQ] = useState(""), [picked, setOpen] = useState<AppCat | "" | null>(null), field = useRef<HTMLInputElement>(null);
  const open = picked ?? here?.cat ?? "", hit = finder(q), found = hit ? items.filter((x) => hit(`${x.title} ${x.text}`)).slice(0, 30) : null;
  // «/» or Ctrl K: straight to the search, as on the site.
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const at = e.target as HTMLElement | null, typing = !!at?.closest?.("input,textarea,select,[contenteditable]");
      if (!((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) || !field.current?.offsetParent) return;
      e.preventDefault(); field.current.focus();
    };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, []);
  // The page you are on stays in sight in the list, without moving the page itself.
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = list.current, el = box?.querySelector<HTMLElement>('section [aria-current="page"]');
    if (!box || !el) return;
    const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top;
    if (top < 0 || top > box.clientHeight - 60) box.scrollTop += top - box.clientHeight / 2;
  }, [path, open]);
  const row = (x: ShownItem) => (
    <li key={x.key}><Link href={x.href} aria-current={x.href === path ? "page" : undefined} onClick={() => setQ("")} title={x.text} className={cn("flex min-h-9 items-center gap-3 rounded-xl px-3 text-[13px] transition-colors", x.href === path ? "bg-[color:var(--app-gold)]/15 text-[color:var(--app-glow)]" : "text-[color:var(--app-ink)]/70 hover:bg-white/[0.06] hover:text-[color:var(--app-ink)]")}><Icon name={x.icon} className="h-4 w-4 shrink-0 opacity-70" /><span className="min-w-0 flex-1 py-1.5 leading-snug text-pretty">{x.title}</span>{x.site && <span aria-hidden className="text-[11px] opacity-60">↗</span>}</Link></li>
  );
  return (
    <aside className="fixed inset-y-0 left-0 z-50 hidden w-64 flex-col border-r border-white/10 bg-[color:var(--app-panel)]/80 backdrop-blur-xl lg:flex">
      <Link href="/hovapp" aria-label={t("name")} className="flex h-16 shrink-0 items-center px-5"><AppLogo /></Link>
      <label className="relative mx-3 mt-2 block shrink-0">
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[color:var(--app-ink)]/50" />
        <input ref={field} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={th("search")} aria-label={th("search")}
          onKeyDown={(e) => { if (e.key === "Escape") { setQ(""); e.currentTarget.blur(); } if (e.key === "Enter" && found?.[0]) { router.push(found[0].href); setQ(""); } }}
          className="h-11 w-full rounded-full border border-white/12 bg-white/[0.04] pr-3 pl-10 text-[13px] outline-none placeholder:text-[color:var(--app-ink)]/50 focus:border-[color:var(--app-gold)]/60" />
      </label>
      <div ref={list} className="hov-app-rail mt-3 min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {found ? (found.length ? <ul className="space-y-0.5">{found.map(row)}</ul> : <p className="px-3 py-4 text-sm text-[color:var(--app-ink)]/60">{th("none")}</p>) : (
          <>
            <nav aria-label={t("name")}><ul className="space-y-0.5">{tabs.map((x) => (
              <li key={x.href}><Link href={x.href} aria-current={x.on ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors", x.on ? "bg-[color:var(--app-gold)]/15 text-[color:var(--app-glow)]" : "text-[color:var(--app-ink)]/80 hover:bg-white/[0.06] hover:text-[color:var(--app-ink)]")}><span className="flex h-5 w-5 shrink-0 items-center justify-center">{x.icon}</span>{x.label}</Link></li>
            ))}</ul></nav>
            <div className="mt-3 border-t border-white/10 pt-2">
              {APP_CATS.map((c) => { const list = items.filter((x) => x.cat === c.key), on = open === c.key; return !!list.length && (
                <section key={c.key}>
                  <button type="button" aria-expanded={on} onClick={() => setOpen(on ? "" : c.key)} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left font-display text-[17px] hover:bg-white/[0.06]"><span className="flex-1">{th(`cats.${c.key}.t`)}</span><span aria-hidden className={cn("text-[color:var(--app-gold)] transition-transform duration-300", on && "rotate-45")}>+</span></button>
                  {on && <ul className="space-y-0.5 pb-2">{list.map(row)}</ul>}
                </section>
              ); })}
            </div>
          </>
        )}
      </div>
      <SiteLink href="/" className="flex min-h-12 shrink-0 items-center gap-2 border-t border-white/10 justify-end px-6 text-[13px] text-[color:var(--app-ink)]/70 hover:text-[color:var(--app-glow)]">{t("toSite")} <span aria-hidden>↗</span></SiteLink>
    </aside>
  );
}
