"use client";
import { RichText } from "./RichText";
import { Icon } from "@/components/icons/Icon";
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { AuthorCard } from "@/lib/community";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Avatar } from "./Avatar";
import { Composer } from "./Composer";

type Msg = { id: string; sender_id: string; recipient_id: string; body: string; read_at: string | null; created_at: string };

/** Private messages: conversations on the left, the chat on the right (one column on phones). Refreshes every 12 s. */
export function Inbox({ me, initialTo }: { me: string; initialTo: AuthorCard | null }) {
  const t = useTranslations("Community");
  const fmt = useFormatter();
  const sb = supabaseBrowser();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [people, setPeople] = useState<Record<string, AuthorCard>>(initialTo ? { [initialTo.id]: initialTo } : {});
  const [open, setOpen] = useState<string | null>(initialTo?.id ?? null);
  const end = useRef<HTMLDivElement>(null);
  const load = useCallback(async () => {
    const { data } = await sb.from("direct_messages").select("*").or(`sender_id.eq.${me},recipient_id.eq.${me}`).order("created_at").limit(1000);
    const list = (data ?? []) as Msg[];
    setMsgs(list);
    const ids = [...new Set(list.flatMap((m) => [m.sender_id, m.recipient_id]).filter((x) => x !== me))];
    if (ids.length) {
      const { data: ps } = await sb.from("community_profiles").select("id, handle, display_name, avatar_url, venus_sign").in("id", ids);
      setPeople((p) => ({ ...p, ...Object.fromEntries((ps ?? []).map((x) => [x.id, x as AuthorCard])) }));
    }
  }, [sb, me]);
  useEffect(() => {
    load();
    const i = setInterval(load, 12000);
    return () => clearInterval(i);
  }, [load]);
  const convos = useMemo(() => {
    const by = new Map<string, Msg>();
    msgs.forEach((m) => by.set(m.sender_id === me ? m.recipient_id : m.sender_id, m));
    if (initialTo && !by.has(initialTo.id)) by.set(initialTo.id, { id: "new", sender_id: me, recipient_id: initialTo.id, body: "", read_at: null, created_at: new Date().toISOString() });
    return [...by.entries()].sort((a, b) => b[1].created_at.localeCompare(a[1].created_at));
  }, [msgs, me, initialTo]);
  const chat = open ? msgs.filter((m) => m.sender_id === open || m.recipient_id === open) : [];
  useEffect(() => {
    if (!open) return;
    const unread = chat.filter((m) => m.recipient_id === me && !m.read_at).map((m) => m.id);
    if (unread.length) sb.from("direct_messages").update({ read_at: new Date().toISOString() }).in("id", unread).then(() => load());
    end.current?.scrollIntoView({ block: "end" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, chat.length]);
  const who = open ? people[open] : null;
  return (
    <div className="grid min-h-[520px] overflow-hidden rounded-2xl border border-hairline md:grid-cols-[280px_1fr]">
      <ul className={cn("divide-y divide-hairline border-hairline md:border-r", open && "hidden md:block")}>
        {!convos.length && <li className="p-6 text-sm text-muted">{t("inboxEmpty")}</li>}
        {convos.map(([id, last]) => {
          const p = people[id];
          const unread = msgs.some((m) => m.sender_id === id && m.recipient_id === me && !m.read_at);
          return (
            <li key={id}>
              <button type="button" onClick={() => setOpen(id)} className={cn("flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-surface", open === id && "bg-surface")}>
                <Avatar src={p?.avatar_url} name={p?.display_name ?? "?"} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm">{p?.display_name ?? "…"}{unread && <span className="h-2 w-2 rounded-full bg-gold" />}</span>
                  <span className="block truncate text-xs text-muted"><RichText text={last.body} /></span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className={cn("flex flex-col", !open && "hidden md:flex")}>
        {who ? (
          <>
            <div className="flex items-center gap-3 border-b border-hairline p-4">
              <button type="button" onClick={() => setOpen(null)} className="text-xl md:hidden" aria-label="‹">‹</button>
              <Link href={`/u/${who.handle}`} className="flex items-center gap-3 hover:text-gold"><Avatar src={who.avatar_url} name={who.display_name} size={36} /> {who.display_name}</Link>
            </div>
            <div className="max-h-[52vh] flex-1 space-y-3 overflow-y-auto p-4" data-lenis-prevent>
              {chat.map((m) => (
                <div key={m.id} className={cn("flex", m.sender_id === me ? "justify-end" : "justify-start")}>
                  <p className={cn("max-w-[80%] animate-[hov-fade_.3s_both] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-line", m.sender_id === me ? "rounded-br-sm bg-ink text-bg" : "rounded-bl-sm bg-surface")}>
                    <RichText text={m.body} />
                    <span className="mt-1 block text-right font-mono text-[11px] opacity-60">{fmt.dateTime(new Date(m.created_at), { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })}{m.sender_id === me && m.read_at ? " ✓✓" : ""}</span>
                  </p>
                </div>
              ))}
              <div ref={end} />
            </div>
            <div className="border-t border-hairline p-4">
              <Composer kind="dm" target={who.id} userId={me} rows={2} placeholder={t("writeMsg")} onSent={() => load()} />
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-10 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-hairline text-gold"><Icon name="mail" className="h-5 w-5" /></span>
            <p className="max-w-xs font-display text-xl leading-snug text-muted">{t(convos.length ? "pickTalk" : "noTalk")}</p>
          </div>
        )}
      </div>
    </div>
  );
}
