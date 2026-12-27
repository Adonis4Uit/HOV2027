"use client";
/** G6/G9 (N96): a written reading is handed to a colleague with a note; it stays written who passed it and who took it. */
import { useFeature } from "@/components/ui/SiteUi";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { useToast } from "@/components/admin/Toaster";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { dBtn, dField, dGhost, l } from "../kit";

type Mate = { id: string; name: string; busy: number };
const T = { pass: l("Przekaż", "Hand over", "Passa"), who: l("Komu", "To whom", "A chi"), note: l("Notatka dla tej osoby", "A note for that person", "Una nota per lei"), noteP: l("Na co zwrócić uwagę, co już ustalone…", "What to look at, what is already agreed…", "A che cosa fare attenzione, che cosa è già deciso…"), busy: l("w kolejce: {n}", "in her queue: {n}", "in coda: {n}"), send: l("Przekaż czytanie", "Hand the reading over", "Passa la lettura"), no: l("Anuluj", "Cancel", "Annulla"), ok: l("Przekazane. Ta osoba dostała powiadomienie.", "Handed over. That person has been told.", "Passata. La persona ha ricevuto un avviso."), bad: l("Nie udało się przekazać", "It could not be handed over", "Non è stato possibile passarla") };
let mates: Promise<Mate[]> | null = null;
export function PassReading({ id, uid }: { id: string; uid: string }) {
  const L = useLocale() as "pl", t = (k: keyof typeof T, n?: number) => (T[k][L] ?? T[k].en).replace("{n}", String(n ?? "")), toast = useToast(), router = useRouter(), [team, setTeam] = useState<Mate[]>([]), [open, setOpen] = useState(false), [to, setTo] = useState(""), [note, setNote] = useState(""), [busy, setBusy] = useState(false), on = useFeature("readingPass");
  useEffect(() => { mates ??= Promise.resolve(supabaseBrowser().rpc("reading_team" as never)).then(({ data }) => (data as unknown as Mate[] | null) ?? []); void mates.then((x) => setTeam(x.filter((y) => y.id !== uid))); }, [uid]);
  if (!on || !team.length) return null;
  const go = async () => { setBusy(true); const { error } = await supabaseBrowser().rpc("reading_pass" as never, { p_id: id, p_to: to, p_note: note.trim() || null } as never); setBusy(false); toast(t(error ? "bad" : "ok"), error ? "error" : undefined); if (!error) { mates = null; setOpen(false); router.refresh(); } };
  if (!open) return <button type="button" onClick={() => setOpen(true)} className={dGhost}>{t("pass")}</button>;
  return (
    <div className="w-full min-w-[15rem] space-y-3 rounded-2xl border border-black/12 p-4 dark:border-white/18 md:w-72">
      <fieldset><legend className="text-[15px] opacity-75">{t("who")}</legend>{team.map((x) => <label key={x.id} className="flex min-h-11 items-center gap-3 text-[16.5px]"><input type="radio" name={`to-${id}`} checked={to === x.id} onChange={() => setTo(x.id)} className="h-5 w-5 accent-[#B8873B]" /><span className="min-w-0 flex-1">{x.name}</span>{x.busy > 0 && <span className="text-[14.5px] opacity-70">{t("busy", x.busy)}</span>}</label>)}</fieldset>
      <label className="block text-[15px]"><span className="opacity-75">{t("note")}</span><textarea rows={3} maxLength={600} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("noteP")} className={cn(dField, "mt-1.5 h-auto py-2.5")} /></label>
      <div className="flex flex-wrap gap-2.5"><button type="button" disabled={!to || busy} onClick={() => void go()} className={cn(dBtn, "disabled:opacity-50")}>{t("send")}</button><button type="button" onClick={() => setOpen(false)} className={dGhost}>{t("no")}</button></div>
    </div>
  );
}
