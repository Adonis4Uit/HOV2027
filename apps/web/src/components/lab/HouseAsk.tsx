"use client";
// Two requests to the house: a live reading (idea 33, page /live) and the printed edition of a report (idea 47, inside the report).
// Both are rows of house_requests; the team answers with price and link in Admin › Venus Lab › Requests, and the member gets a notice.
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

type Req = { id: string; title: string; details: Record<string, string>; status: string; reply: string | null; created_at: string };
const tb = () => supabaseBrowser().from("house_requests" as never);
const input = "mt-1.5 h-12 w-full rounded-xl border border-current/20 bg-transparent px-3 text-[16px] outline-none focus:border-gold [&>option]:text-black";
const btn = "inline-flex min-h-12 items-center justify-center rounded-full bg-[#7A1E4E] px-8 text-[15px] text-white hover:bg-[#8f2a5e] disabled:opacity-50";

function useAsk(kind: "live" | "print", order?: string) {
  const t = useTranslations("Lab.requests"), { user } = useAuth();
  const [rows, setRows] = useState<Req[]>([]), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    if (!user) return;
    let q = tb().select("id, title, details, status, reply, created_at").eq("user_id", user.id).eq("kind", kind);
    if (order) q = q.contains("details", { order });
    const { data } = await q.order("created_at", { ascending: false }).limit(30); setRows((data as unknown as Req[] | null) ?? []);
  }, [user, kind, order]);
  useEffect(() => { void load(); }, [load]);
  const send = async (title: string, details: Record<string, string>) => {
    if (!user) return false; setBusy(true); setMsg("");
    const { error } = await tb().insert({ user_id: user.id, kind, title: title.slice(0, 160), details: Object.fromEntries(Object.entries(details).filter(([, v]) => v).map(([k, v]) => [k, v.slice(0, 500)])) } as never);
    setBusy(false); setMsg(error ? (error.message.includes("too_many") ? t("tooMany") : t("error")) : t("sent")); if (!error) void load(); return !error;
  };
  return { user, rows, busy, msg, send, drop: async (id: string) => { await tb().delete().eq("id", id); void load(); } };
}

function Mine({ rows, drop }: { rows: Req[]; drop: (id: string) => void }) {
  const t = useTranslations("Lab.requests"), loc = useLocale();
  return <ul className="mt-4 divide-y divide-current/10 border-y border-current/10">{rows.map((r) => (
    <li key={r.id} className="py-4">
      <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><span className="font-display text-xl leading-tight">{r.title}</span><span className="text-[14px] text-gold">{r.status === "found" ? t("status.offered") : t(`status.${r.status}`)}</span></p>
      <p className="mt-1 text-[14px] opacity-70">{new Date(r.created_at).toLocaleDateString(loc, { day: "numeric", month: "long" })}</p>
      {r.reply && <p className="mt-2 text-[16px] leading-relaxed whitespace-pre-line">{r.reply}</p>}
      {r.status === "open" && <button type="button" onClick={() => drop(r.id)} className="mt-1 min-h-11 text-[14px] underline underline-offset-4 opacity-75">{t("withdraw")}</button>}
    </li>))}</ul>;
}

export function LiveAsk() {
  const t = useTranslations("Live"), tr = useTranslations("Lab.requests"), loc = useLocale(), a = useAsk("live"), [bad, setBad] = useState(false);
  const when = (v: string) => (v ? new Date(v).toLocaleString(loc, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "");
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form), g = (k: string) => String(f.get(k) ?? "").trim();
    if (Date.parse(g("first")) < Date.now() || (g("second") && Date.parse(g("second")) < Date.now())) return setBad(true);
    setBad(false); const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (await a.send(`${t(`topics.${g("topic")}` as "topics.venus")} · ${t(`hows.${g("how")}` as "hows.video")}`, { first: when(g("first")), second: when(g("second")), zone, lang: g("lang"), note: g("note") })) form.reset();
  };
  if (!a.user) return <Link href="/login?next=/live" className={btn}>{tr("join")}</Link>;
  return (
    <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
      <form onSubmit={submit} className="grid content-start gap-4 text-[15px] sm:grid-cols-2">
        <label>{t("topic")}<select name="topic" className={input}>{(["venus", "matrix", "tarot", "couple"] as const).map((k) => <option key={k} value={k}>{t(`topics.${k}`)}</option>)}</select></label>
        <label>{t("how")}<select name="how" className={input}>{(["video", "phone", "place"] as const).map((k) => <option key={k} value={k}>{t(`hows.${k}`)}</option>)}</select></label>
        <label>{t("first")}<input name="first" type="datetime-local" required className={input} /></label>
        <label>{t("second")}<input name="second" type="datetime-local" className={input} /></label>
        <label className="sm:col-span-2">{t("lang")}<select name="lang" defaultValue={loc} className={input}><option value="pl">Polski</option><option value="en">English</option><option value="it">Italiano</option></select></label>
        <label className="sm:col-span-2">{t("note")}<textarea name="note" rows={4} maxLength={500} className={cn(input, "h-auto py-3")} /></label>
        <div className="sm:col-span-2"><button type="submit" disabled={a.busy} className={btn}>{t("send")}</button><p role="status" className="mt-3 text-[15px]">{bad ? t("past") : a.msg}</p></div>
      </form>
      <div><h2 className="font-display text-3xl leading-tight">{tr("mine")}</h2>{a.rows.length ? <Mine rows={a.rows} drop={(id) => void a.drop(id)} /> : <p className="mt-3 text-[16px] opacity-75">{t("answer")}</p>}</div>
    </div>
  );
}

export function PrintAsk({ order, number, title }: { order: string; number: number; title: string }) {
  const t = useTranslations("PrintAsk"), a = useAsk("print", order), [open, setOpen] = useState(false);
  if (!a.user) return null;
  const submit = async (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget), g = (k: string) => String(f.get(k) ?? "").trim(); if (await a.send(`#${number} · ${title}`, { order, cover: t(`covers.${g("cover")}` as "covers.soft"), copies: g("copies"), gift: g("gift") ? "✓" : "", city: g("city"), note: g("note") })) setOpen(false); };
  return (
    <section data-noprint className="border-t border-current/15 pt-8">
      <h2 className="font-display text-3xl leading-tight">{t("title")}</h2>
      <p className="mt-2 max-w-xl text-[16px] leading-relaxed opacity-80">{t("lead")}</p>
      {a.rows.length > 0 && <Mine rows={a.rows} drop={(id) => void a.drop(id)} />}
      {!open ? <button type="button" onClick={() => setOpen(true)} className="mt-5 inline-flex min-h-12 items-center rounded-full border border-gold px-6 text-[15px]">{t("open")}</button> : (
        <form onSubmit={submit} className="mt-5 grid max-w-xl gap-4 text-[15px] sm:grid-cols-2">
          <label>{t("cover")}<select name="cover" className={input}><option value="soft">{t("covers.soft")}</option><option value="hard">{t("covers.hard")}</option></select></label>
          <label>{t("copies")}<select name="copies" className={input}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>
          <label className="sm:col-span-2">{t("city")}<input name="city" required maxLength={120} className={input} /></label>
          <label className="sm:col-span-2">{t("note")}<textarea name="note" rows={3} maxLength={500} className={cn(input, "h-auto py-3")} /></label>
          <label className="flex min-h-11 items-center gap-3 sm:col-span-2"><input type="checkbox" name="gift" className="h-5 w-5 accent-[#7A1E4E]" />{t("gift")}</label>
          <button type="submit" disabled={a.busy} className={cn(btn, "justify-self-start")}>{t("send")}</button>
        </form>
      )}
      {a.msg && <p role="status" className="mt-3 text-[15px]">{a.msg}</p>}
    </section>
  );
}
