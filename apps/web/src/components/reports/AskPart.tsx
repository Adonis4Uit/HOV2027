"use client";
// A question about one part of the member's own report (idea 46). The Venus Point is taken by the database (gen_ask) and given back
// when no answer can be written. Earlier questions about the same part stay under it.
import { useTranslations } from "next-intl";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useAppAccount } from "@/components/hovapp/useAppAccount";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

type Q = { id: string; quote: string; question: string; answer: string | null; status: string };
type Ctx = { order: string; cost: number; qs: Q[]; reload: () => Promise<void> };
const C = createContext<Ctx | null>(null);
const answer = async (id: string): Promise<{ ok: boolean; answer?: string; wait?: boolean; error?: string }> => {
  try {
    const { data } = await supabaseBrowser().auth.getSession();
    const r = await fetch(`${SUPABASE_URL}/functions/v1/hov-ask`, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${data.session?.access_token ?? ""}` }, body: JSON.stringify({ id }), signal: AbortSignal.timeout(130_000) });
    return await r.json();
  } catch { return { ok: false, error: "net" }; }
};

/** Around the text of a report: loads the questions already asked. `on` = the reader is the owner and the switch is on. */
export function AskScope({ order, cost, on, children }: { order: string; cost: number; on: boolean; children: React.ReactNode }) {
  const { user } = useAuth(), [qs, setQs] = useState<Q[]>([]);
  const reload = useCallback(async () => { const { data } = await supabaseBrowser().from("gen_questions" as never).select("id, quote, question, answer, status").eq("order_id", order).neq("status", "refunded").order("created_at"); setQs((data as unknown as Q[] | null) ?? []); }, [order]);
  const woke = useRef(new Set<string>());
  useEffect(() => { if (on && user) void reload(); }, [on, user, reload]);
  // A question paid but left without an answer (page closed half way): ask again, once.
  useEffect(() => { for (const q of qs) if (q.status !== "ready" && !woke.current.has(q.id)) { woke.current.add(q.id); void answer(q.id).then((r) => { if (!r.wait) void reload(); else window.setTimeout(() => void reload(), 20_000); }); } }, [qs, reload]);
  const v = useMemo(() => ({ order, cost, qs, reload }), [order, cost, qs, reload]);
  return on && user ? <C.Provider value={v}>{children}</C.Provider> : <>{children}</>;
}

export function AskPart({ part, app }: { part: string; app?: boolean }) {
  const c = useContext(C), t = useTranslations("AskReport"), { account, tester, refresh } = useAppAccount();
  const [open, setOpen] = useState(false), [q, setQ] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  if (!c) return null;
  const quote = part.slice(0, 2900), mine = c.qs.filter((x) => x.quote.replace(/\s+/g, " ").slice(0, 120) === quote.replace(/\s+/g, " ").slice(0, 120));
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); if (q.trim().length < 5) return; setBusy(true); setMsg("");
    const { data, error } = await supabaseBrowser().rpc("gen_ask" as never, { p_order: c.order, p_quote: quote, p_question: q.trim() } as never);
    const r = data as { ok: boolean; id?: string; error?: string } | null;
    if (error || !r?.ok) { setBusy(false); return setMsg(t(`err.${["credits", "limit", "join", "question", "off"].includes(r?.error ?? "") ? r!.error : "other"}` as "err.other")); }
    const a = await answer(r.id!); await c.reload(); refresh?.(); setBusy(false);
    if (a.ok && !a.wait) { setQ(""); setOpen(false); } else setMsg(a.error === "ai" ? t("back") : t("later"));
  };
  return (
    <div data-noprint className="mt-2">
      {mine.map((x) => <div key={x.id} className={cn("mb-3 border-l-2 border-gold pl-4", app ? "" : "")}><p className="text-[15px] opacity-75">{x.question}</p><p className="mt-1.5 text-[15.5px] leading-relaxed whitespace-pre-line">{x.answer ?? t("writing")}</p></div>)}
      {!open ? <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center text-[15px] text-gold underline underline-offset-4">{mine.length ? t("more") : t("open")}</button> : (
        <form onSubmit={send} className={cn("rounded-2xl border p-4", app ? "border-white/15" : "border-hairline")}>
          <label className="block text-[15px]">{t("label")}<textarea autoFocus rows={3} maxLength={400} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ph")} className="mt-1.5 w-full rounded-xl border border-current/20 bg-transparent px-3 py-2.5 text-[16px] outline-none focus:border-gold" /></label>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2"><button type="submit" disabled={busy || q.trim().length < 5} className="min-h-11 rounded-full bg-[#7A1E4E] px-6 text-[15px] text-white disabled:opacity-50">{busy ? t("writing") : t("send")}</button><button type="button" disabled={busy} onClick={() => { setOpen(false); setMsg(""); }} className="min-h-11 px-1 text-[15px] underline underline-offset-4">{t("close")}</button><span className="text-[14px] opacity-70">{tester || !c.cost ? t("free") : t("cost", { n: c.cost, have: account?.credits ?? 0 })}</span></div>
        </form>
      )}
      {msg && <p role="status" className="mt-2 text-[15px]">{msg}</p>}
    </div>
  );
}
