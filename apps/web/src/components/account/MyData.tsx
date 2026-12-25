"use client";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

type Req = { id: string; kind: "delete" | "correct" | "question"; note: string | null; status: "open" | "done" | "declined"; reply: string | null; created_at: string };
/** Everything a member owns in the database: [table, column that points at them]. Read with their own rights (RLS). */
const OWN: [string, string][] = [
  ["profiles", "id"], ["orders", "user_id"], ["piece_questions", "user_id"], ["reader_letters", "user_id"], ["contact_messages", "user_id"], ["readings", "user_id"], ["saved_charts", "user_id"], ["wishlist", "user_id"],
  ["notifications", "user_id"], ["house_requests", "user_id"], ["piece_holds", "user_id"], ["piece_hold_log", "user_id"],
  ["reviews", "author_id"], ["forum_threads", "author_id"], ["forum_posts", "author_id"], ["wall_posts", "author_id"],
  ["direct_messages", "sender_id"], ["salon_likes", "user_id"], ["app_orders", "user_id"], ["app_saves", "user_id"],
  ["app_ledger", "user_id"], ["app_daily_cards", "user_id"], ["discount_redemptions", "user_id"], ["privacy_requests", "user_id"],
  ["closet_items", "user_id"], ["member_reminders", "user_id"], ["push_devices", "user_id"], ["gen_questions", "user_id"], ["member_items", "user_id"], ["week_answers", "author_id"], ["point_gifts", "from_user"], ["member_trash", "user_id"],
];

/** Account › Settings › Your data: download everything the house keeps about you, ask to correct or delete it. */
export function MyData() {
  const t = useTranslations("MyData");
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [kind, setKind] = useState<Req["kind"]>("question");
  const [note, setNote] = useState("");
  const [sent, setSent] = useState("");
  const [list, setList] = useState<Req[]>([]);
  const [sure, setSure] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const { data } = await supabaseBrowser().from("privacy_requests" as never).select("id, kind, note, status, reply, created_at").order("created_at", { ascending: false });
    setList((data as Req[] | null) ?? []);
  }, [user]);
  useEffect(() => { void load(); }, [load]);
  if (!user) return null;

  const download = async () => {
    setBusy(true);
    setDone("");
    const sb = supabaseBrowser();
    const out: Record<string, unknown> = { exported_at: new Date().toISOString(), account: { id: user.id, email: user.email, created_at: user.created_at }, browser: {} as Record<string, unknown> };
    for (const [table, col] of OWN) {
      const { data, error } = await sb.from(table as never).select("*").eq(col, user.id).limit(5000);
      if (!error && data && (data as unknown[]).length) out[table] = data;
    }
    // What this device keeps (looks, saved birth data, recently viewed…), without technical keys.
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)!;
        if (!/^(hov|venus|birth)/i.test(k)) continue;
        const v = localStorage.getItem(k) ?? "";
        try { (out.browser as Record<string, unknown>)[k] = JSON.parse(v); } catch { (out.browser as Record<string, unknown>)[k] = v; }
      }
    } catch { /* private mode */ }
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `house-of-venus-my-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    setBusy(false);
    setDone(t("downloaded", { n: Object.keys(out).length - 3 }));
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (kind === "delete" && !sure) { setSure(true); return; }
    setBusy(true);
    const { error } = await supabaseBrowser().from("privacy_requests" as never).insert({ user_id: user.id, email: user.email, kind, note: note.trim().slice(0, 2000) || null } as never);
    setBusy(false);
    setSure(false);
    if (error) { setSent(error.message.includes("too_many") ? t("tooMany") : t("error")); return; }
    setNote("");
    setSent(t("sent"));
    void load();
  };
  const field = "w-full rounded-xl border border-hairline bg-transparent px-4 py-3 text-sm outline-none focus:border-gold";
  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm leading-relaxed text-muted">{t("lead")}</p>
        <button type="button" onClick={download} disabled={busy} className="mt-4 inline-flex h-11 items-center rounded-full bg-ink px-6 text-[11px] tracking-[0.22em] text-ivory uppercase disabled:opacity-50">{busy ? "…" : t("download")}</button>
        {done && <p className="mt-2 text-sm text-gold">{done}</p>}
      </div>
      <form onSubmit={send} className="space-y-3 border-t border-hairline pt-6">
        <p className="font-display text-xl">{t("askTitle")}</p>
        <div className="flex flex-wrap gap-2">
          {(["question", "correct", "delete"] as const).map((k) => (
            <button key={k} type="button" onClick={() => { setKind(k); setSure(false); }} className={cn("h-10 rounded-full border px-4 text-[11px] tracking-[0.18em] uppercase", kind === k ? "border-gold bg-gold/10" : "border-hairline")}>{t(`kind.${k}`)}</button>
          ))}
        </div>
        <p className="text-xs text-muted">{t(`help.${kind}`)}</p>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={2000} placeholder={t("notePh")} className={field} />
        <button type="submit" disabled={busy} className={cn("inline-flex h-11 items-center rounded-full px-6 text-[11px] tracking-[0.22em] uppercase disabled:opacity-50", kind === "delete" ? "bg-[#8E1F2B] text-white" : "border border-ink")}>{sure ? t("confirmDelete") : t("send")}</button>
        {sent && <p className="text-sm text-gold">{sent}</p>}
      </form>
      {list.length > 0 && (
        <ul className="space-y-2 border-t border-hairline pt-6">
          {list.map((r) => (
            <li key={r.id} className="rounded-xl border border-hairline p-4 text-sm">
              <p className="flex flex-wrap items-center gap-2"><b className="font-medium">{t(`kind.${r.kind}`)}</b><span className="text-xs text-muted">{new Date(r.created_at).toLocaleDateString()}</span><span className={cn("ml-auto rounded-full px-2.5 py-0.5 text-[10px] tracking-[0.16em] uppercase", r.status === "open" ? "bg-gold/15" : r.status === "done" ? "bg-emerald-600/15" : "bg-black/10")}>{t(`status.${r.status}`)}</span></p>
              {r.note && <p className="mt-1 text-muted">{r.note}</p>}
              {r.reply && <p className="mt-2 border-l-2 border-gold pl-3">{r.reply}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
