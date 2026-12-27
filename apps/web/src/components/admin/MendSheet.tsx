"use client";
// G14 (switch «mendSheet», off: Admin › Tailoring): what has to be mended on a piece, who does it, what it costs, before and after. In the card of a piece and, for all the pieces, in Admin › Tailoring.
import { useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { NumInput } from "@/components/ui/NumInput";
import { Link } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { hereAdmin } from "@/lib/desks";
import { supabaseBrowser } from "@/lib/supabase/client";
import { ImageUploader } from "./ImageUploader";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass, textareaClass } from "./ui";

type State = "todo" | "out" | "done";
type Mend = { id: number; product_id: string | null; what: string; who: string | null; cost: number | null; before: string | null; after: string | null; note: string | null; state: State; due: string | null; products?: { title: string } | null };
const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const X = {
  title: l("Naprawy tej rzeczy", "Mending of this piece", "Rammendi di questo capo"), all: l("Wszystkie naprawy", "All the mending", "Tutti i rammendi"), lead: l("Widzi to tylko zespół.", "Only the team sees this.", "Lo vede solo il team."), none: l("Nic do naprawy.", "Nothing to mend.", "Niente da sistemare."), noneAll: l("Nie ma jeszcze żadnej naprawy. Dodasz ją w karcie rzeczy.", "No mending yet. Add it in the card of a piece.", "Ancora nessun rammendo. Si aggiunge dalla scheda di un capo."),
  add: l("Dodaj naprawę", "Add a mending", "Aggiungi un rammendo"), what: l("Co trzeba zrobić", "What has to be done", "Che cosa serve"), whatPh: l("Guzik, podłożenie, plama…", "Button, hem, stain…", "Bottone, orlo, macchia…"), who: l("Kto", "Who", "Chi lo fa"), cost: l("Koszt w zł", "Cost in PLN", "Costo in PLN"), due: l("Na kiedy", "By when", "Entro il"), note: l("Notatka", "Note", "Nota"),
  before: l("Zdjęcie przed", "Photo before", "Foto prima"), after: l("Zdjęcie po", "Photo after", "Foto dopo"), todo: l("Do zrobienia", "To do", "Da fare"), out: l("U krawcowej", "At the tailor's", "Dalla sarta"), done: l("Gotowe", "Done", "Fatto"), save: l("Zapisz", "Save", "Salva"), cancel: l("Anuluj", "Cancel", "Annulla"), del: l("Usuń", "Delete", "Elimina"), edit: l("Zmień", "Change", "Modifica"), saved: l("Zapisano", "Saved", "Salvato"), total: l("Razem", "In total", "In tutto"), late: l("po terminie", "late", "in ritardo"), piece: l("Otwórz rzecz", "Open the piece", "Apri il capo"),
  upload: l("Wgraj", "Upload", "Carica"), uploading: l("Wgrywanie…", "Uploading…", "Caricamento…"), one: l("Jedno zdjęcie", "One photo", "Una foto"), drop: l("Upuść tutaj", "Drop here", "Trascina qui"),
};
const EMPTY = { what: "", who: "", cost: null as number | null, before: "", after: "", note: "", state: "todo" as State, due: "" };

export function MendSheet({ product }: { /** Without it: every piece (Admin › Tailoring). */ product?: string }) {
  const L = adminLang(useLocale()), t = (k: keyof typeof X) => X[k][L], toast = useToast(), [rows, setRows] = useState<Mend[] | null>(null), [edit, setEdit] = useState<(typeof EMPTY & { id?: number }) | null>(null), [busy, setBusy] = useState(false), [today, setToday] = useState("");
  const load = useCallback(async () => { const db = supabaseBrowser(); let q = db.from("mendings" as never).select("*, products(title)").order("created_at", { ascending: false }).limit(500); if (product) q = q.eq("product_id", product); const { data } = await q; setRows((data ?? []) as unknown as Mend[]); }, [product]);
  useEffect(() => { setToday(new Date().toISOString().slice(0, 10)); void load(); }, [load]);
  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => { setBusy(true); const { error } = await p; setBusy(false); toast(error?.message ?? t("saved"), error ? "error" : "ok"); if (!error) { setEdit(null); void load(); } };
  const save = () => { if (!edit?.what.trim()) return; const { id, ...e } = edit, row = { ...e, what: e.what.trim(), who: e.who.trim() || null, note: e.note.trim() || null, before: e.before || null, after: e.after || null, due: e.due || null, updated_at: new Date().toISOString(), ...(id ? {} : { product_id: product ?? null }) }, tab = supabaseBrowser().from("mendings" as never); void run(id ? tab.update(row as never).eq("id", id) : tab.insert(row as never)); };
  const total = (rows ?? []).reduce((a, r) => a + Number(r.cost ?? 0), 0), order: State[] = ["todo", "out", "done"], zl = (n: number) => `${n.toLocaleString(L, { maximumFractionDigits: 2 })} zł`, up = <K extends keyof typeof EMPTY>(k: K, v: (typeof EMPTY)[K]) => setEdit((e) => (e ? { ...e, [k]: v } : e));
  return (
    <Card title={t(product ? "title" : "all")}>
      <p className="text-[15px] text-black/60 dark:text-white/60">{t("lead")}{total > 0 && <> {t("total")}: <b className="font-medium text-black dark:text-white">{zl(total)}</b></>}</p>
      {rows && !rows.length && !edit && <p className="mt-4 text-[15px]">{t(product ? "none" : "noneAll")}</p>}
      <ul className="mt-3 divide-y divide-black/10 dark:divide-white/10">{[...(rows ?? [])].sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state)).map((r) => (
        <li key={r.id} className="py-4">
          {!product && r.product_id && <Link href={hereAdmin(`/admin/products/${r.product_id}`)} className="text-[15px] underline underline-offset-4">{r.products?.title ?? t("piece")}</Link>}
          <p className={cn("text-[16px] leading-snug", r.state === "done" && "opacity-60")}><b className="font-medium">{r.what}</b>{r.who && ` · ${r.who}`}{r.cost != null && ` · ${zl(Number(r.cost))}`}</p>
          {(r.due || r.note) && <p className="mt-1 text-[15px] leading-relaxed text-black/65 dark:text-white/65">{r.due && <>{t("due")} {new Date(`${r.due}T12:00:00`).toLocaleDateString(L)}{today && r.state !== "done" && r.due < today && <span className="text-red-700 dark:text-red-300"> ({t("late")})</span>}. </>}{r.note}</p>}
          {(r.before || r.after) && <div className="mt-3 flex gap-2">{[r.before, r.after].filter((x): x is string => !!x).map((x) => <img key={x} src={x} alt="" className="h-24 w-20 rounded-lg object-cover" />)}</div>}
          <div className="mt-3 flex flex-wrap items-center gap-2"><select aria-label={t("todo")} value={r.state} disabled={busy} onChange={(e) => void run(supabaseBrowser().from("mendings" as never).update({ state: e.target.value, updated_at: new Date().toISOString() } as never).eq("id", r.id))} className={cn(inputClass, "w-auto")}>{order.map((s) => <option key={s} value={s}>{t(s)}</option>)}</select><button type="button" onClick={() => setEdit({ id: r.id, what: r.what, who: r.who ?? "", cost: r.cost == null ? null : Number(r.cost), before: r.before ?? "", after: r.after ?? "", note: r.note ?? "", state: r.state, due: r.due ?? "" })} className={btnGhost}>{t("edit")}</button></div>
        </li>))}</ul>
      {!edit && product && <button type="button" onClick={() => setEdit(EMPTY)} className={cn(btnPrimary, "mt-4")}>{t("add")}</button>}
      {edit && <div className="mt-4 space-y-4 border-t border-black/10 pt-5 dark:border-white/10">
        <Field label={t("what")}><input value={edit.what} maxLength={200} placeholder={t("whatPh")} onChange={(e) => up("what", e.target.value)} className={inputClass} /></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field label={t("who")}><input value={edit.who} maxLength={120} onChange={(e) => up("who", e.target.value)} className={inputClass} /></Field><Field label={t("cost")}><NumInput type="number" inputMode="decimal" min={0} step="0.01" value={edit.cost ?? ""} onChange={(e) => up("cost", e.target.value ? Number(e.target.value) : null)} className={inputClass} /></Field><Field label={t("due")}><input type="date" value={edit.due} onChange={(e) => up("due", e.target.value)} className={inputClass} /></Field></div>
        <Field label={t("note")}><textarea rows={3} maxLength={1000} value={edit.note} onChange={(e) => up("note", e.target.value)} className={textareaClass} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">{(["before", "after"] as const).map((k) => <div key={k}><p className="mb-2 text-[15px] font-medium">{t(k)}</p><ImageUploader value={edit[k] ? [edit[k]] : []} onChange={(v) => up(k, v[0] ?? "")} folder="mending" max={1} labels={{ upload: t("upload"), uploading: t("uploading"), help: t("one"), setCover: "", dropHere: t("drop") } as never} /></div>)}</div>
        <div className="flex flex-wrap gap-2"><button type="button" disabled={busy || !edit.what.trim()} onClick={save} className={btnPrimary}>{t("save")}</button><button type="button" onClick={() => setEdit(null)} className={btnGhost}>{t("cancel")}</button>{edit.id && <button type="button" disabled={busy} onClick={() => void run(supabaseBrowser().from("mendings" as never).delete().eq("id", edit.id!))} className={btnDanger}>{t("del")}</button>}</div>
      </div>}
    </Card>
  );
}
