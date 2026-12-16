"use client";
import { useLocale } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnGhost, Card, textareaClass } from "./ui";

export type PrivacyRow = { id: string; user_id: string; email: string | null; kind: "delete" | "correct" | "question"; note: string | null; status: "open" | "done" | "declined"; reply: string | null; created_at: string };
const W = (pl: string, en: string, it: string) => ({ pl, en, it });
const T = {
  title: W("Prośby o dane (RODO)", "Data requests (GDPR)", "Richieste sui dati (GDPR)"),
  lead: W("Pytania, poprawki i prośby o usunięcie konta wysłane z Konto › Ustawienia. Konto usuwa się w panelu Supabase (Authentication › Users); tutaj zapisz odpowiedź i status.", "Questions, corrections and account deletion requests sent from Account › Settings. The account itself is deleted in Supabase (Authentication › Users); here you write the answer and the status.", "Domande, correzioni e richieste di eliminazione inviate da Account › Impostazioni. L'account si elimina in Supabase (Authentication › Users); qui scrivi la risposta e lo stato."),
  none: W("Brak próśb.", "No requests.", "Nessuna richiesta."), reply: W("Odpowiedź (widzi ją klientka)", "Answer (the member sees it)", "Risposta (la vede il cliente)"), save: W("Zapisz", "Save", "Salva"), saved: W("Zapisano", "Saved", "Salvato"),
  kind: { delete: W("Usunięcie konta", "Delete account", "Elimina account"), correct: W("Poprawienie danych", "Correct data", "Correggi dati"), question: W("Pytanie", "Question", "Domanda") },
  status: { open: W("Otwarta", "Open", "Aperta"), done: W("Załatwiona", "Done", "Fatta"), declined: W("Odrzucona", "Declined", "Rifiutata") },
  member: W("Profil", "Profile", "Profilo"),
};

export function PrivacyRequests({ initial }: { initial: PrivacyRow[] }) {
  const loc = useLocale();
  const l = (["pl", "en", "it"] as const).find((x) => x === loc) ?? "en";
  const [rows, setRows] = useState(initial);
  const toast = useToast();
  const save = async (r: PrivacyRow) => {
    const { error } = await supabaseBrowser().from("privacy_requests" as never).update({ status: r.status, reply: r.reply, updated_at: new Date().toISOString() } as never).eq("id", r.id);
    toast(error ? error.message : T.saved[l], error ? "error" : "ok");
  };
  const set = (id: string, p: Partial<PrivacyRow>) => setRows((x) => x.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const open = rows.filter((r) => r.status === "open").length;
  return (
    <Card title={`${T.title[l]}${open ? ` · ${open}` : ""}`} className="mb-6">
      <p className="mb-4 text-sm text-black/55 dark:text-white/55">{T.lead[l]}</p>
      {!rows.length ? <p className="text-sm">{T.none[l]}</p> : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id} className={cn("rounded-xl border p-4", r.kind === "delete" && r.status === "open" ? "border-red-400" : "border-black/10 dark:border-white/10")}>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <b className="font-medium">{T.kind[r.kind][l]}</b>
                <span>{r.email}</span>
                <span className="text-xs text-black/50">{new Date(r.created_at).toLocaleString(loc)}</span>
                <Link href={`/admin/users/${r.user_id}`} className="text-xs underline">{T.member[l]}</Link>
                <select value={r.status} onChange={(e) => set(r.id, { status: e.target.value as PrivacyRow["status"] })} className="ml-auto h-9 rounded-md border border-black/15 bg-transparent px-2 text-sm">
                  {(["open", "done", "declined"] as const).map((s) => <option key={s} value={s}>{T.status[s][l]}</option>)}
                </select>
              </div>
              {r.note && <p className="mt-2 text-sm text-black/70 dark:text-white/70">{r.note}</p>}
              <textarea value={r.reply ?? ""} onChange={(e) => set(r.id, { reply: e.target.value })} placeholder={T.reply[l]} rows={2} className={cn(textareaClass, "mt-2")} />
              <button type="button" onClick={() => save(r)} className={cn(btnGhost, "mt-2")}>{T.save[l]}</button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
