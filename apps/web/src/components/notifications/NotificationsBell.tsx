"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { Link, usePathname } from "@/i18n/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

type N = { id: number; kind: string; title: Record<string, string>; body: Record<string, string>; href: string | null; read_at: string | null; created_at: string };
const tx = (o: Record<string, string> | null | undefined, l: string) => (o && (o[l] || o.en || o.pl || o.it)) || "";

/** The house's notifications: orders, readings, Salon replies, Venus matches and messages from the house. */
export function NotificationsBell() {
  const t = useTranslations("Notifications");
  const locale = useLocale(), reminders = useFeature("reminders");
  const { user } = useAuth();
  const path = usePathname();
  const [list, setList] = useState<N[]>([]);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    const load = () =>
      supabaseBrowser().from("notifications").select("id, kind, title, body, href, read_at, created_at").order("created_at", { ascending: false }).limit(30)
        .then(({ data }) => setList((data ?? []) as N[]));
    void load();
    const id = setInterval(load, 40_000);
    return () => clearInterval(id);
  }, [user, path]);
  useEffect(() => {
    const off = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("click", off);
    return () => document.removeEventListener("click", off);
  }, []);

  if (!user) return null;
  const unread = list.filter((n) => !n.read_at).length;
  const markAll = async () => {
    const ids = list.filter((n) => !n.read_at).map((n) => n.id);
    if (!ids.length) return;
    await supabaseBrowser().from("notifications").update({ read_at: new Date().toISOString() }).in("id", ids);
    setList((l) => l.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() })));
  };
  const clear = async () => {
    await supabaseBrowser().from("notifications").delete().in("id", list.map((n) => n.id));
    setList([]);
  };

  return (
    <div ref={box} className="relative flex">
      <button type="button" onClick={() => { const o = !open; setOpen(o); if (o) setTimeout(() => void markAll(), 1200); }} aria-label={t("title")} aria-expanded={open} className="relative flex h-9 w-8 items-center justify-center rounded-full transition-colors hover:text-gold sm:w-9">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" className={`h-[18px] w-[18px] ${unread ? "origin-top animate-[hov-bell_2.4s_ease-in-out_infinite]" : ""}`} aria-hidden>
          <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" /><path d="M10 20a2 2 0 0 0 4 0" />
        </svg>
        {unread > 0 && <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 animate-[hov-pop_.5s_ease-out] items-center justify-center rounded-full bg-gold px-1 font-mono text-[10px] text-[#0C0B0D]">{unread}</span>}
      </button>
      {open && (
        <div className="hov-rise fixed inset-x-3 top-[calc(var(--hov-header-h,64px)+8px)] z-[60] overflow-hidden rounded-2xl border border-hairline bg-bg text-ink shadow-2xl sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-3 sm:w-[380px]">
          <div className="flex items-center justify-between border-b border-hairline px-5 py-3">
            <p className="text-[11px] tracking-[0.19em] text-muted uppercase">{t("title")}</p>
            {list.length > 0 && <button type="button" onClick={() => void clear()} className="text-[11px] tracking-[0.14em] text-muted uppercase hover:text-ink">{t("clear")}</button>}
          </div>
          <ul className="max-h-[60vh] overflow-y-auto" data-lenis-prevent>
            {list.length === 0 && <li className="px-5 py-10 text-center text-sm text-muted">{t("empty")}</li>}
            {list.map((n) => {
              const inner = (
                <>
                  <span className="flex items-start gap-3">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read_at ? "bg-hairline" : "bg-gold"}`} />
                    <span className="min-w-0">
                      <span className="block text-[11px] tracking-[0.12em] text-muted uppercase">{t(`kinds.${["order", "reading", "reply", "message", "wall", "like", "venus", "house", "reminder", "report", "club", "price_drop", "request", "staff", "live"].includes(n.kind) ? n.kind : "house"}`)}</span>
                      <span className="block font-medium">{tx(n.title, locale)}</span>
                      {tx(n.body, locale) && <span className="mt-0.5 block text-[13px] text-muted">{tx(n.body, locale)}</span>}
                      <span className="mt-1 block text-[11px] text-muted">{new Date(n.created_at).toLocaleString(locale)}</span>
                    </span>
                  </span>
                </>
              );
              return (
                <li key={n.id} className="border-b border-hairline last:border-0">
                  {n.href ? (
                    <Link href={n.href} onClick={() => setOpen(false)} className="block px-5 py-3 text-sm hover:bg-surface">{inner}</Link>
                  ) : (
                    <div className="px-5 py-3 text-sm">{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
          {reminders && <Link href="/account/reminders" onClick={() => setOpen(false)} className="flex min-h-12 items-center justify-between gap-3 border-t border-hairline px-5 text-[14px] hover:bg-surface">{t("phone")}<span aria-hidden>→</span></Link>}
        </div>
      )}
    </div>
  );
}
