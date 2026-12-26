"use client";
// Under each part of the member's own report: «Explain it simply» and the questions (idea 46). Both stay SAVED in the report (owner, 24/12/2026):
// closing only folds them, «delete» asks first, nothing of this is printed. The Venus Point of a question is taken by the database (gen_ask) and
// given back when no answer can be written.
import { useLocale, useTranslations } from "next-intl";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { DelicateNote, useDelicate } from "@/components/ui/Delicate";
import { useAppAccount } from "@/components/hovapp/useAppAccount";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

export type Note = { id: string; kind: "ask" | "explain"; quote: string; question: string; answer: string | null; status: string; folded: boolean; created_at: string };
type Ctx = { order: string; cost: number; notes: Note[]; reload: () => Promise<void>; act: (id: string, what: "fold" | "open" | "delete") => Promise<void>; /** The app's dark pages. */ app: boolean };
const C = createContext<Ctx | null>(null);
export const useNotes = () => useContext(C);
const flat = (x: string) => x.replace(/\s+/g, " ").trim().slice(0, 120);
const answer = async (id: string): Promise<{ ok: boolean; answer?: string; wait?: boolean; error?: string }> => {
  try {
    const { data } = await supabaseBrowser().auth.getSession();
    const r = await fetch(`${SUPABASE_URL}/functions/v1/hov-ask`, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${data.session?.access_token ?? ""}` }, body: JSON.stringify({ id }), signal: AbortSignal.timeout(125_000) });
    return await r.json();
  } catch { return { ok: false, error: "net" }; }
};

/** Around the text of a report: loads what was already asked. `on` = the reader is the owner of the report. */
export function AskScope({ order, cost, on, app = false, children }: { order: string; cost: number; on: boolean; app?: boolean; children: React.ReactNode }) {
  const { user } = useAuth(), [notes, setNotes] = useState<Note[]>([]);
  const reload = useCallback(async () => { const { data } = await supabaseBrowser().from("gen_questions" as never).select("id, kind, quote, question, answer, status, folded, created_at").eq("order_id", order).neq("status", "refunded").order("created_at"); setNotes((data as unknown as Note[] | null) ?? []); }, [order]);
  const act = useCallback(async (id: string, what: "fold" | "open" | "delete") => {
    setNotes((a) => (what === "delete" ? a.filter((x) => x.id !== id) : a.map((x) => (x.id === id ? { ...x, folded: what === "fold" } : x))));
    const { error } = await supabaseBrowser().rpc("gen_note" as never, { p_id: id, p_do: what } as never);
    if (error) void reload();
  }, [reload]);
  const woke = useRef(new Set<string>());
  useEffect(() => { if (on && user) void reload(); }, [on, user, reload]);
  // A question paid but left without an answer (page closed half way): ask again, once.
  useEffect(() => { for (const q of notes) if (q.kind === "ask" && q.status !== "ready" && !woke.current.has(q.id)) { woke.current.add(q.id); void answer(q.id).then((r) => { if (!r.wait) void reload(); else window.setTimeout(() => void reload(), 20_000); }); } }, [notes, reload]);
  const v = useMemo(() => ({ order, cost, notes, reload, act, app }), [order, cost, notes, reload, act, app]);
  return on && user ? <C.Provider value={v}>{children}</C.Provider> : <>{children}</>;
}

/** One saved answer: its line folds and opens it. */
function NoteCard({ x }: { x: Note }) {
  const c = useContext(C)!, t = useTranslations("AskReport"), loc = useLocale(), [sure, setSure] = useState(false), open = !x.folded;
  return (
    <article id={`note-${x.id}`} className={cn("mt-3 scroll-mt-32 rounded-2xl border", c.app ? "border-[color:var(--app-gold)]/40 bg-white/[0.03]" : "border-gold/40 bg-[#fbf6ee] dark:bg-white/[0.04]")}>
      <button type="button" aria-expanded={open} onClick={() => void c.act(x.id, open ? "fold" : "open")} className={cn("flex min-h-12 w-full gap-3 px-4 py-3 text-left", x.question ? "items-start" : "items-center")}>
        <span aria-hidden className="text-gold">{x.kind === "explain" ? "✦" : "?"}</span>
        <span className="min-w-0 flex-1"><span className="block text-[13px] opacity-65">{t(x.kind === "explain" ? "explained" : "asked")} · {new Date(x.created_at).toLocaleDateString(loc, { day: "numeric", month: "long" })}</span>{x.question && <span className="mt-0.5 block text-[15.5px] leading-snug font-medium">{x.question}</span>}</span>
        <span className="shrink-0 text-[14px] text-gold underline underline-offset-4">{open ? t("close") : t("again")}</span>
      </button>
      {open && (
        <div className="px-4 pb-3">
          <p className="text-[15.5px] leading-relaxed whitespace-pre-line">{x.answer ?? <span className="animate-pulse opacity-70">{t("writing")}</span>}</p>
          {x.status === "ready" && (sure
            ? <p role="alert" className="mt-2 flex flex-wrap items-center gap-x-4 text-[14px]">{t("sure")} <button type="button" onClick={() => void c.act(x.id, "delete")} className="min-h-11 font-medium text-red-700 underline underline-offset-4 dark:text-red-300">{t("yes")}</button><button type="button" onClick={() => setSure(false)} className="min-h-11 underline underline-offset-4">{t("no")}</button></p>
            : <button type="button" onClick={() => setSure(true)} className="mt-1 min-h-11 text-[14px] underline underline-offset-4 opacity-60 hover:opacity-100">{t("del")}</button>)}
        </div>
      )}
    </article>
  );
}

/** «Explain it simply» under a part. Without an owner around (previews of the dashboard) it only shows the answer. */
export function ExplainPart({ part, ask, labels, app }: { part: string; ask: (p: string) => Promise<{ ok: boolean; text?: string; error?: string }>; labels: { btn: string; busy: string; fail: string; limit: string; close: string }; app?: boolean }) {
  const c = useContext(C), [st, setSt] = useState<{ busy?: boolean; text?: string; err?: string } | null>(null);
  const saved = c?.notes.find((x) => x.kind === "explain" && flat(x.quote) === flat(part));
  if (saved) return <div data-noprint><NoteCard x={saved} /></div>;
  const go = async () => { setSt({ busy: true }); const r = await ask(part); if (r.ok && c) { await c.reload(); return setSt(null); } setSt(r.ok ? { text: r.text } : { err: r.error === "limit" ? labels.limit : labels.fail }); };
  if (!st || st.err) return <div data-noprint className="mt-1"><button type="button" onClick={() => void go()} className={cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[15px] transition", app ? "border-[color:var(--app-gold)]/50 text-[color:var(--app-ink)]/85" : "border-gold/50 text-ink/85 hover:border-gold")}><span aria-hidden className="text-gold">✦</span>{labels.btn}</button>{st?.err && <p role="alert" className="mt-2 text-[15px] text-red-700 dark:text-red-300">{st.err}</p>}</div>;
  return (
    <div data-noprint className={cn("mt-2 rounded-2xl border p-4 text-[15.5px] leading-relaxed", app ? "border-[color:var(--app-gold)]/40" : "border-gold/40 bg-[#fbf6ee] dark:bg-white/[0.04]")}>
      {st.busy ? <p role="status" className="animate-pulse opacity-70">{labels.busy}</p> : <><p className="whitespace-pre-line">{st.text}</p><button type="button" onClick={() => setSt(null)} className="mt-1 min-h-11 text-[14px] underline underline-offset-4 opacity-70">{labels.close}</button></>}
    </div>
  );
}

export function AskPart({ part, app }: { part: string; app?: boolean }) {
  const c = useContext(C), t = useTranslations("AskReport"), { account, tester, refresh } = useAppAccount();
  const [open, setOpen] = useState(false), [q, setQ] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), dl = useDelicate(q);
  if (!c) return null;
  const quote = part.slice(0, 2900), mine = c.notes.filter((x) => x.kind === "ask" && flat(x.quote) === flat(quote));
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); if (q.trim().length < 5 || dl.ready) return; setBusy(true); setMsg("");
    const { data, error } = await supabaseBrowser().rpc("gen_ask" as never, { p_order: c.order, p_quote: quote, p_question: q.trim() } as never);
    const r = data as { ok: boolean; id?: string; error?: string } | null;
    if (error || !r?.ok) { setBusy(false); return setMsg(t(`err.${["credits", "limit", "join", "question", "off"].includes(r?.error ?? "") ? r!.error : "other"}` as "err.other")); }
    const a = await answer(r.id!); await c.reload(); refresh?.(); setBusy(false);
    if (a.ok && !a.wait) { setQ(""); setOpen(false); } else setMsg(a.error === "ai" ? t("back") : t("later"));
  };
  return (
    <div data-noprint className="mt-2">
      {mine.map((x) => <NoteCard key={x.id} x={x} />)}
      {!open ? <button type="button" onClick={() => setOpen(true)} className={cn("inline-flex min-h-11 items-center text-[15px] text-gold underline underline-offset-4", mine.length > 0 && "mt-1")}>{mine.length ? t("more") : t("open")}</button> : (
        <form onSubmit={send} className={cn("mt-3 rounded-2xl border p-4", app ? "border-white/15" : "border-hairline")}>
          <label className="block text-[15px]">{t("label")}<textarea autoFocus rows={3} maxLength={400} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ph")} className="mt-1.5 w-full rounded-xl border border-current/20 bg-transparent px-3 py-2.5 text-[16px] outline-none focus:border-gold" /></label>
          {dl.kind && <DelicateNote kind={dl.kind} dark={app} other={dl.ready} className="mt-3" />}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2"><button type="submit" disabled={busy || dl.ready || q.trim().length < 5} className="min-h-11 rounded-full bg-[#7A1E4E] px-6 text-[15px] text-white disabled:opacity-50">{busy ? t("writing") : t("send")}</button><button type="button" onClick={() => setOpen(false)} className="min-h-11 text-[15px] underline underline-offset-4">{t("close")}</button><span className="text-[14px] opacity-70">{tester || !c.cost ? t("free") : t("cost", { n: c.cost, have: account?.credits ?? 0 })}</span></div>
        </form>
      )}
      {msg && <p role="status" className="mt-2 text-[15px]">{msg}</p>}
    </div>
  );
}

/** At the top of the report: everything asked so far, with a link to its place. What was asked about a part changed since then is read here. */
export function NotesList({ parts }: { /** Title and text of each part of the report. */ parts: { title: string; text: string }[] }) {
  const c = useContext(C), t = useTranslations("AskReport");
  if (!c?.notes.length) return null;
  const of = (x: Note) => parts.find((p) => flat(p.text) === flat(x.quote)), lost = c.notes.filter((x) => !of(x)), here = c.notes.filter(of);
  const go = (x: Note) => { if (x.folded) void c.act(x.id, "open"); setTimeout(() => document.getElementById(`note-${x.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };
  return (
    <details data-noprint className={cn("group mt-3 mb-7 rounded-2xl border", c.app ? "border-white/15" : "border-hairline")}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 px-5 text-[15px] [&::-webkit-details-marker]:hidden"><span>{t("list")} <span className="opacity-60">· {c.notes.length}</span></span><span aria-hidden className="text-[#C6A15B] transition-transform group-open:rotate-180">⌄</span></summary>
      <div className={cn("border-t px-3 py-2", c.app ? "border-white/10" : "border-hairline")}>
        <ul>{here.map((x) => <li key={x.id}><button type="button" onClick={() => go(x)} className="flex min-h-11 w-full items-start gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-[#C6A15B]/12"><span aria-hidden className="w-4 shrink-0 text-center text-gold">{x.kind === "explain" ? "✦" : "?"}</span><span className="min-w-0 text-[15px] leading-snug">{x.question || t("explained")}<span className="block text-[13px] opacity-65">{of(x)!.title || t("intro")}</span></span></button></li>)}</ul>
        {lost.length > 0 && <><p className="px-2 pt-3 text-[14px] leading-snug opacity-70">{t("lost")}</p>{lost.map((x) => <NoteCard key={x.id} x={x} />)}</>}
        <p className="px-2 pt-2 pb-1 text-[13px] leading-snug opacity-65">{t("kept")}</p>
      </div>
    </details>
  );
}
