"use client";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { DATA_GROUPS, groupData, localData, saveJson } from "@/components/account/PrivacyCentre";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

type Req = { id: string; kind: "delete" | "correct" | "question"; note: string | null; status: "open" | "done" | "declined"; reply: string | null; created_at: string };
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
    const out: Record<string, unknown> = { exported_at: new Date().toISOString(), account: { id: user.id, email: user.email, created_at: user.created_at }, browser: localData() };
    for (const g of DATA_GROUPS) Object.assign(out, await groupData(g, user.id));
    saveJson("my-data", out);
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
        <button type="button" onClick={download} disabled={busy} className="mt-4 inline-flex h-11 items-center rounded-full bg-ink px-6 text-[11px] tracking-[0.22em] text-bg uppercase disabled:opacity-50">{busy ? "…" : t("download")}</button>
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
              <p className="flex flex-wrap items-center gap-2"><b className="font-medium">{t(`kind.${r.kind}`)}</b><span className="text-xs text-muted">{new Date(r.created_at).toLocaleDateString()}</span><span className={cn("ml-auto rounded-full px-2.5 py-0.5 text-[11px] tracking-[0.13em] uppercase", r.status === "open" ? "bg-gold/15" : r.status === "done" ? "bg-emerald-600/15" : "bg-black/10")}>{t(`status.${r.status}`)}</span></p>
              {r.note && <p className="mt-1 text-muted">{r.note}</p>}
              {r.reply && <p className="mt-2 border-l-2 border-gold pl-3">{r.reply}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
