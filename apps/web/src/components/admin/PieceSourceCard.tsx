"use client";
// Dashboard › a piece › Where it comes from (C49, switch «supplierBook», administrators only): the supplier, what it cost, when, a note, the documents, the earning.
import { useLocale } from "next-intl";
import { useState } from "react";
import { NumInput } from "@/components/ui/NumInput";
import { Link } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import type { Doc } from "@/lib/docs";
import { supabaseBrowser } from "@/lib/supabase/client";
import { DocList } from "./DocList";
import { useToast } from "./Toaster";
import { btnPrimary, Card, Field, inputClass, textareaClass } from "./ui";

export type Source = { supplier_id: string | null; cost: number | null; currency: string; bought_on: string | null; note: string | null; docs: Doc[] };
export const NO_SOURCE: Source = { supplier_id: null, cost: null, currency: "PLN", bought_on: null, note: null, docs: [] };
const T = {
  pl: { title: "Skąd jest ta rzecz", who: "Dostawca", none: "Bez dostawcy", cost: "Koszt zakupu", on: "Data zakupu", note: "Notatka", docs: "Dokumenty", save: "Zapisz", saved: "Zapisano", err: "Nie udało się.", book: "Dostawcy", gain: "Zarobek dziś", only: "Widzą to tylko administratorzy." },
  en: { title: "Where this piece comes from", who: "Supplier", none: "No supplier", cost: "What it cost", on: "Bought on", note: "Note", docs: "Documents", save: "Save", saved: "Saved", err: "It did not work.", book: "Suppliers", gain: "Earning today", only: "Only administrators see this." },
  it: { title: "Da dove viene questo capo", who: "Fornitore", none: "Senza fornitore", cost: "Quanto è costato", on: "Comprato il", note: "Nota", docs: "Documenti", save: "Salva", saved: "Salvato", err: "Non è andata a buon fine.", book: "Fornitori", gain: "Guadagno oggi", only: "Lo vedono solo gli amministratori." },
} as const;

export function PieceSourceCard({ id, initial, suppliers, price, eur }: { id: string; initial: Source; suppliers: { id: string; name: string }[]; /** Price of the piece now, in złoty. */ price: number; eur: number }) {
  const loc = useLocale(), t = T[adminLang(loc)], toast = useToast(), [s, setS] = useState(initial), [busy, setBusy] = useState(false);
  const save = async (next: Source) => {
    const { error } = await supabaseBrowser().from("piece_sources" as never).upsert({ product_id: id, ...next, updated_at: new Date().toISOString() } as never);
    if (!error) setS(next);
    return !error;
  };
  const cost = s.cost == null ? null : s.currency === "EUR" ? s.cost * eur : s.cost, gain = cost == null || !price ? null : price - cost;
  return (
    <Card title={t.title} action={<Link href="/admin/products/suppliers" className="text-sm underline underline-offset-4">{t.book}</Link>}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Field label={t.who}><select value={s.supplier_id ?? ""} onChange={(e) => setS({ ...s, supplier_id: e.target.value || null })} className={inputClass}><option value="">{t.none}</option>{suppliers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        <Field label={t.cost}><span className="flex gap-2"><NumInput type="number" inputMode="decimal" min={0} step="0.01" value={s.cost ?? ""} onChange={(e) => setS({ ...s, cost: e.target.value === "" ? null : Math.max(0, Number(e.target.value)) })} className={cn(inputClass, "min-w-0 flex-1")} /><select aria-label={t.cost} value={s.currency} onChange={(e) => setS({ ...s, currency: e.target.value })} className={cn(inputClass, "w-20 shrink-0")}><option>PLN</option><option>EUR</option></select></span></Field>
        <Field label={t.on}><input type="date" value={s.bought_on ?? ""} onChange={(e) => setS({ ...s, bought_on: e.target.value || null })} className={inputClass} /></Field>
        <div><p className="mb-1.5 text-[11px] font-medium tracking-[0.08em] text-black/55 uppercase dark:text-white/55">{t.gain}</p><p className={cn("flex h-10 items-center text-lg tabular-nums", gain != null && gain < 0 && "text-red-700 dark:text-red-300")}>{gain == null ? "—" : `${Math.round(gain).toLocaleString(loc)} zł${price ? ` · ${Math.round((gain / price) * 100)}%` : ""}`}</p></div>
        <Field label={t.note} className="sm:col-span-2 xl:col-span-4"><textarea rows={2} maxLength={2000} value={s.note ?? ""} onChange={(e) => setS({ ...s, note: e.target.value || null })} className={textareaClass} /></Field>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2"><button type="button" disabled={busy} onClick={async () => { setBusy(true); const ok = await save(s); setBusy(false); toast(ok ? t.saved : t.err, ok ? "ok" : "error"); }} className={cn(btnPrimary, "h-11")}>{t.save}</button><p className="text-[13px] text-black/55 dark:text-white/55">{t.only}</p></div>
      <div className="mt-6 border-t border-black/8 pt-5 dark:border-white/10"><p className="mb-3 text-[11px] font-medium tracking-[0.08em] text-black/55 uppercase dark:text-white/55">{t.docs}</p><DocList docs={s.docs} folder={`pieces/${id}`} onChange={(docs) => save({ ...s, docs })} /></div>
    </Card>
  );
}
