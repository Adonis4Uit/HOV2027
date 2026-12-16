"use client";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

type N = { id: number; kind: "reply" | "message" | "like"; thread_id: string | null; read_at: string | null; created_at: string; actor: { handle: string; display_name: string } | null; thread: { title: string } | null };

/** Salon notifications: replies to the member's threads and conversations, and new private messages. */
export function SalonBell() {
  const t = useTranslations("SalonBell");
  const [list, setList] = useState<N[] | null>(null);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const load = async () => {
    const sb = supabaseBrowser();
    const { data: u } = await sb.auth.getUser();
    if (!u.user) return setList(null);
    const { data } = await sb.from("salon_notifications").select("id, kind, thread_id, read_at, created_at, actor_id").order("created_at", { ascending: false }).limit(30);
    const rows = (data ?? []) as (Omit<N, "actor" | "thread"> & { actor_id: string | null })[];
    const actors = [...new Set(rows.map((r) => r.actor_id).filter(Boolean))] as string[];
    const threads = [...new Set(rows.map((r) => r.thread_id).filter(Boolean))] as string[];
    const [{ data: a }, { data: th }] = await Promise.all([
      actors.length ? sb.from("community_profiles").select("id, handle, display_name").in("id", actors) : Promise.resolve({ data: [] }),
      threads.length ? sb.from("forum_threads").select("id, title").in("id", threads) : Promise.resolve({ data: [] }),
    ]);
    const am = new Map((a ?? []).map((x) => [(x as { id: string }).id, x as { handle: string; display_name: string }]));
    const tm = new Map((th ?? []).map((x) => [(x as { id: string }).id, x as { title: string }]));
    setList(rows.map((r) => ({ ...r, actor: r.actor_id ? (am.get(r.actor_id) ?? null) : null, thread: r.thread_id ? (tm.get(r.thread_id) ?? null) : null })));
  };
  useEffect(() => {
    void load();
    const id = setInterval(load, 60_000);
    const off = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("click", off);
    return () => { clearInterval(id); document.removeEventListener("click", off); };
  }, []);

  if (!list) return null;
  const unread = list.filter((n) => !n.read_at).length;
  const markAll = async () => {
    const ids = list.filter((n) => !n.read_at).map((n) => n.id);
    if (ids.length) await supabaseBrowser().from("salon_notifications").update({ read_at: new Date().toISOString() }).in("id", ids);
    setList(list.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() })));
  };

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => { setOpen((o) => !o); if (!open) void markAll(); }} aria-label={t("title")} className="relative flex h-11 items-center gap-2 rounded-full border border-hairline px-4 text-[11px] tracking-[0.2em] uppercase hover:border-ink">
        <Icon name="mail" className="h-4 w-4" />
        <span className="hidden sm:inline">{t("title")}</span>
        {unread > 0 && <span className="absolute -top-1 -right-1 flex h-5 min-w-5 animate-[hov-pop_0.5s_both] items-center justify-center rounded-full bg-[#C9A46A] px-1 text-[10px] font-semibold text-[#0C0B0D]">{unread}</span>}
      </button>
      {open && (
        <div className="hov-rise absolute right-0 z-40 mt-3 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-hairline bg-bg text-ink shadow-2xl">
          <p className="border-b border-hairline px-5 py-3 text-[10px] tracking-[0.24em] text-muted uppercase">{t("title")}</p>
          <ul className="max-h-[60vh] overflow-y-auto" data-lenis-prevent>
            {list.length === 0 && <li className="px-5 py-8 text-center text-sm text-muted">{t("empty")}</li>}
            {list.map((n) => (
              <li key={n.id} className="border-b border-hairline last:border-0">
                <Link href={n.kind === "message" ? "/account/messages" : n.thread_id ? `/salon/t/${n.thread_id}` : "/salon"} onClick={() => setOpen(false)} className="block px-5 py-3 text-sm hover:bg-surface">
                  <span className="font-medium">{n.actor?.display_name ?? t("someone")}</span> {n.kind === "message" ? t("message") : t("reply")}
                  {n.thread && <span className="block truncate font-display text-base italic">“{n.thread.title}”</span>}
                  <span className="mt-0.5 block text-[11px] text-muted">{new Date(n.created_at).toLocaleString()}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
