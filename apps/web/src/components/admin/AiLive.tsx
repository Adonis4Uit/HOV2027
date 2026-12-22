"use client";
// Admin › AI at work: what the AI is doing this very moment, with model, service, seconds, tokens; every report opens its technical details.
import { useEffect, useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { kindName, LIVE_TEXT, readAiLive, type CallRow, type LiveRow } from "@/lib/ai-live";
import { cn } from "@/lib/cn";
import type { GenOrder, GenSettings } from "@/lib/gen";
import { supabaseBrowser } from "@/lib/supabase/client";
import { OrderDetail } from "./GenProblems";
import { btnGhost, Card } from "./ui";

const secs = (iso: string, now: number) => { const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000)); return s < 120 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`; };
const nf = (n: number | null | undefined) => (n == null ? "—" : n.toLocaleString());

export function AiLive({ g, locale, titles }: { g: GenSettings; locale: string; titles: Record<string, string> }) {
  const l = (["pl", "en", "it"].includes(locale) ? locale : "en") as "it", t = LIVE_TEXT[l];
  const [rows, setRows] = useState<LiveRow[] | null>(null);
  const [orders, setOrders] = useState<GenOrder[]>([]);
  const [last, setLast] = useState<CallRow[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [now, setNow] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [fail, setFail] = useState(false);
  const load = useMemo(() => async () => {
    const db = supabaseBrowser();
    try {
      const [live, calls] = await Promise.all([readAiLive(db), db.from("vision_calls").select("id, at, kind, model, provider, real_model, ok, ms, tokens_in, tokens_out, cost_usd, error, user_id").order("at", { ascending: false }).limit(12)]);
      setRows(live.rows); setLast((calls.data as CallRow[] | null) ?? []); setFail(!!calls.error);
      // An open report stays on the screen when it ends.
      setOrders((old) => { const kept = old.filter((o) => o.id === open && !live.orders.some((n) => n.id === o.id)); return [...live.orders, ...kept]; });
      const ids = [...new Set([...live.rows.map((r) => r.user_id), ...((calls.data as CallRow[] | null) ?? []).map((r) => r.user_id)].filter(Boolean))] as string[];
      if (ids.length) { const { data } = await db.from("profiles").select("id, full_name, email").in("id", ids); setNames(Object.fromEntries(((data as { id: string; full_name: string | null; email: string | null }[] | null) ?? []).map((p) => [p.id, p.full_name || p.email || "—"]))); }
    } catch { setFail(true); }
  }, [open]);
  useEffect(() => {
    void load(); setNow(Date.now());
    const a = window.setInterval(() => { if (!document.hidden) void load(); }, 3000), b = window.setInterval(() => setNow(Date.now()), 1000);
    return () => { window.clearInterval(a); window.clearInterval(b); };
  }, [load]);
  const idle = rows != null && !rows.length && !orders.length;
  const fact = (k: string, v: React.ReactNode) => <div key={k} className="min-w-0"><dt className="text-xs text-black/55 dark:text-white/55">{k}</dt><dd className="mt-0.5 font-mono text-[13px] [overflow-wrap:anywhere]">{v}</dd></div>;
  return (
    <div className="space-y-5">
      {fail && <p role="alert" className="rounded-xl bg-red-500/[0.07] p-3 text-sm text-red-700 dark:text-red-300">{t.fail}</p>}
      {idle && <Card><p className="font-display text-xl">{t.none}</p><p className="mt-1 text-sm text-black/60 dark:text-white/60">{t.noneL}</p></Card>}
      {!!rows?.length && (
        <Card title={`${t.now} · ${rows.length}`}>
          <ul className="space-y-3">
            {rows.map((r) => {
              const s = (now - new Date(r.at).getTime()) / 1000, k = r.wait_s ? Math.min(1, Math.max(0, s / r.wait_s)) : null;
              return (
                <li key={r.id} className="rounded-xl border border-emerald-500/35 bg-emerald-500/[0.05] p-4">
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1"><span aria-hidden className="h-2.5 w-2.5 rounded-full bg-emerald-500 motion-safe:animate-pulse" /><b className="font-medium">{kindName(r.kind, l, titles)}</b><span className="text-sm text-black/60 dark:text-white/60">{t.for} {secs(r.at, now)}{r.wait_s ? ` · ${t.wait} ${r.wait_s} s` : ""}</span></p>
                  {k != null && <div aria-hidden className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"><div className="h-full origin-left rounded-full bg-emerald-500 transition-transform duration-1000 ease-linear" style={{ transform: `scaleX(${k})` }} /></div>}
                  <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{[fact(t.model, r.model), fact(t.service, r.provider ?? "—"), fact(t.max, nf(r.max_tokens)), fact(t.sent, r.prompt_chars ? `~${nf(Math.round(r.prompt_chars / 4))}` : "—"), fact(t.who, r.user_id ? names[r.user_id] ?? "…" : "House of Venus"), fact(t.fn, r.src)]}</dl>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      {orders.length > 0 && (
        <Card title={`${t.orders} · ${orders.length}`} action={<Link href="/admin/reports?tab=problems" className="text-xs text-black/60 hover:text-black dark:text-white/60">{t.all} →</Link>}>
          <ul className="space-y-3">
            {orders.map((o) => (
              <li key={o.id} className="rounded-xl border border-black/10 p-4 dark:border-white/10">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1"><b className="font-medium">#{o.number} {titles[o.product] ?? o.product}</b><span className={cn("rounded-full px-2.5 py-0.5 text-xs", o.status === "retry" ? "bg-amber-500/15 text-amber-800 dark:text-amber-300" : "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300")}>{t.st[o.status] ?? o.status}</span></p>
                <p className="mt-1.5 text-sm text-black/65 dark:text-white/65">{[o.email, o.cur_model, o.status === "generating" ? t.step.replace("{n}", String((o.chain_pos ?? 0) + 1)) : null, t.round.replace("{n}", String((o.rounds ?? 0) + 1)), o.updated_at && o.status === "generating" ? `${t.for} ${secs(o.updated_at, now)}` : null, o.status === "retry" && o.next_at ? `${t.next} ${new Date(o.next_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : null].filter(Boolean).join(" · ")}</p>
                <button type="button" aria-expanded={open === o.id} onClick={() => setOpen(open === o.id ? null : o.id)} className={cn(btnGhost, "mt-3")}>{open === o.id ? t.hide : t.details}</button>
                {open === o.id && <div className="mt-4 border-t border-black/5 pt-4 dark:border-white/10"><OrderDetail o={o} g={g} reload={load} tech /></div>}
              </li>
            ))}
          </ul>
        </Card>
      )}
      {last.length > 0 && (
        <Card title={t.last} action={<Link href="/admin/ai?tab=log" className="text-xs text-black/60 hover:text-black dark:text-white/60">{t.log} →</Link>}>
          <ul className="divide-y divide-black/5 dark:divide-white/10">
            {last.map((c) => (
              <li key={c.id} className="py-3 text-sm">
                <p className="flex flex-wrap items-baseline gap-x-3"><span className="font-mono text-xs text-black/55 dark:text-white/55">{new Date(c.at).toLocaleString([], { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span><b className="font-medium">{kindName(c.kind, l, titles)}</b><span className={c.ok ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}>{c.ok ? `✓ ${t.ok}` : `✕ ${t.ko}`}</span></p>
                <p className="mt-0.5 font-mono text-xs text-black/60 [overflow-wrap:anywhere] dark:text-white/60">{[c.real_model ?? c.model, c.provider, c.ms != null ? `${Math.round(c.ms / 100) / 10} s` : null, c.tokens_in != null || c.tokens_out != null ? `${t.tok} ${nf(c.tokens_in)} / ${nf(c.tokens_out)}` : null, c.cost_usd != null ? `${t.cost} $${Number(c.cost_usd).toFixed(4)}` : null, c.user_id ? names[c.user_id] : null].filter(Boolean).join(" · ")}</p>
                {!c.ok && c.error && <p className="mt-0.5 text-xs text-red-700 [overflow-wrap:anywhere] dark:text-red-300">{c.error}</p>}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
