"use client";
import { useFormatter } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { MoreText } from "@/lib/admin-more-text";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { btnPrimary, Card, inputClass, labelClass } from "./ui";

type Row = { id: string; body: string; due: string; customer_id: string | null; profiles: { full_name: string | null; email: string | null } | null };
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Reminders with a date: all of them in Admin › Today, those of one customer on the customer's page. */
export function Reminders({ customer, t }: { customer?: string; t: MoreText["rem"] }) {
  const fmt = useFormatter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [body, setBody] = useState("");
  const [due, setDue] = useState("");
  const [last, setLast] = useState<Row | null>(null);
  const [fail, setFail] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    let q = supabaseBrowser().from("team_reminders").select("id, body, due, customer_id, profiles!team_reminders_customer_id_fkey(full_name, email)").is("done_at", null).order("due").limit(100);
    if (customer) q = q.eq("customer_id", customer);
    const { data, error } = await q;
    setFail(!!error); setRows((data as unknown as Row[]) ?? []);
  }, [customer]);
  useEffect(() => { setDue(day(new Date(Date.now() + 864e5))); void load(); }, [load]);
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || !due) return;
    setBusy(true);
    const { error } = await supabaseBrowser().from("team_reminders").insert({ body: body.trim().slice(0, 500), due, customer_id: customer ?? null });
    setBusy(false); setFail(!!error);
    if (!error) { setBody(""); void load(); }
  };
  const close = async (r: Row, done: boolean) => {
    const { error } = await supabaseBrowser().from("team_reminders").update({ done_at: done ? new Date().toISOString() : null }).eq("id", r.id);
    setFail(!!error);
    if (!error) { setLast(done ? r : null); void load(); }
  };
  const now = day();
  return (
    <Card title={t.title}>
      {rows && !rows.length && <p className="text-[15px]">{t.none}</p>}
      <ul className="-my-1 divide-y divide-black/[0.06] dark:divide-white/10">
        {(rows ?? []).map((r) => (
          <li key={r.id} className="flex items-start gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-[15px] leading-snug break-words">{r.body}</p>
              <p className="mt-1 flex flex-wrap gap-x-3 text-[13px] text-black/55 dark:text-white/55">
                <span className={cn(r.due <= now && "font-medium text-red-700 dark:text-red-300")}>{fmt.dateTime(new Date(`${r.due}T12:00:00`), { weekday: "short", day: "numeric", month: "long" })}{r.due < now ? ` · ${t.late}` : r.due === now ? ` · ${t.today}` : ""}</span>
                {!customer && r.customer_id && <Link href={`/admin/users/${r.customer_id}`} className="underline underline-offset-4">{r.profiles?.full_name || r.profiles?.email || t.open}</Link>}
              </p>
            </div>
            <button type="button" onClick={() => void close(r, true)} className="min-h-11 shrink-0 rounded-md border border-black/10 px-4 text-sm hover:border-[#B08D57] dark:border-white/15">{t.done}</button>
          </li>
        ))}
      </ul>
      {last && <p role="status" className="mt-3 text-[13px] text-black/60 dark:text-white/60">{t.last}: {last.body.slice(0, 60)} <button type="button" onClick={() => void close(last, false)} className="ml-1 min-h-9 underline underline-offset-4">{t.undo}</button></p>}
      <form onSubmit={add} className="mt-5 grid gap-3 border-t border-black/[0.06] pt-5 sm:grid-cols-[minmax(0,1fr)_10.5rem_auto] sm:items-end dark:border-white/10">
        <label className="block min-w-0"><span className={labelClass}>{t.body}</span><input value={body} maxLength={500} onChange={(e) => setBody(e.target.value)} placeholder={t.ph} className={inputClass} /></label>
        <label className="block min-w-0"><span className={labelClass}>{t.due}</span><input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputClass} /></label>
        <button type="submit" disabled={busy || !body.trim()} className={btnPrimary}>{t.add}</button>
      </form>
      {fail && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">{t.fail}</p>}
    </Card>
  );
}
