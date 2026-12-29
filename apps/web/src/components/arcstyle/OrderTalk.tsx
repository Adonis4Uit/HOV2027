"use client";
/** The messages of one order, for the client and for the team: the same thread seen from the two sides. */
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { styleMessages, styleSay, type StyleMessage } from "@/lib/style-orders";

export function OrderTalk({ id, team, closed, line, className }: { id: string; team?: boolean; /** Nobody can write any more. */ closed?: boolean; line: string; className?: string }) {
  const t = useTranslations("StyleMine.talk"), fmt = useFormatter(), [list, setList] = useState<StyleMessage[] | null>(null), [text, setText] = useState(""), [busy, setBusy] = useState(false), [bad, setBad] = useState(""), end = useRef<HTMLLIElement>(null);
  const load = useCallback(async () => setList(await styleMessages(id)), [id]);
  useEffect(() => { void load(); const i = setInterval(() => { if (document.visibilityState === "visible") void load(); }, 20_000); return () => clearInterval(i); }, [load]);
  const send = async () => { const x = text.trim(); if (!x) return; setBusy(true); setBad(""); const r = await styleSay(id, x); setBusy(false); if (r.error) return setBad(r.error === "late" ? "late" : "err"); setText(""); await load(); end.current?.scrollIntoView({ block: "nearest" }); };
  return (
    <div className={className}>
      {!list ? <p role="status" className="text-[16px] opacity-60">…</p> : !list.length ? <p className="text-[17px] opacity-75">{t(team ? "noneTeam" : "none")}</p> : <ul className="space-y-3">{list.map((m) => { const me = m.team === !!team; return <li key={m.id} className={cn("max-w-[86%] rounded-[18px] px-5 py-3.5 text-[17px] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]", me ? "ml-auto bg-gold/20" : cn("border", line))}>{m.body}<span className="mt-1 block text-[14px] opacity-60">{t(m.team ? "stylist" : "client")} · {fmt.dateTime(new Date(m.created_at), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span></li>; })}<li ref={end} aria-hidden /></ul>}
      {closed ? <p className="mt-5 text-[16px] opacity-75">{t("closed")}</p> : (
        <form className="mt-5" onSubmit={(e) => { e.preventDefault(); void send(); }}>
          <label className="block text-[16px]">{t("label")}<textarea value={text} maxLength={2000} rows={3} onChange={(e) => setText(e.target.value)} className={cn("mt-2 block w-full rounded-2xl border bg-transparent p-4 text-[17px] leading-relaxed outline-none focus:border-gold", line)} /></label>
          <button type="submit" disabled={busy || !text.trim()} className="mt-3 inline-flex min-h-12 items-center rounded-full border border-gold px-6 text-[16.5px] transition-colors hover:bg-gold/15 disabled:opacity-50">{t("send")}</button>
          {bad && <p role="alert" className="mt-3 text-[16px]">{t(bad as "err")}</p>}
        </form>
      )}
    </div>
  );
}
