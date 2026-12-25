"use client";
// Dashboard › Products › Suppliers (C49, switch «supplierBook», administrators only): from whom the pieces come, what they cost and what they brought in, contacts, visits, documents.
import { useLocale } from "next-intl";
import { useMemo, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import type { Doc } from "@/lib/docs";
import { finder } from "@/lib/find";
import { supabaseBrowser } from "@/lib/supabase/client";
import { DocList } from "./DocList";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, Empty, Field, inputClass, textareaClass } from "./ui";

export const SUPPLIER_KINDS = ["market", "auction", "private", "shop", "online", "other"] as const;
type Kind = (typeof SUPPLIER_KINDS)[number];
export type Supplier = { id: string; name: string; kind: string; city: string | null; country: string | null; address: string | null; contact: string | null; phone: string | null; email: string | null; web: string | null; notes: string | null; rating: number | null; last_visit: string | null; next_visit: string | null; docs: Doc[] };
export type Bought = { id: string; title: string; supplier: string | null; /** In złoty. */ cost: number | null; /** What it brought in, only when sold. */ sold: number | null; on: string | null };
const T = {
  pl: { add: "Nowy dostawca", find: "Szukaj po nazwie, mieście, notatce", kinds: { market: "Targ", auction: "Aukcja", private: "Osoba prywatna", shop: "Sklep", online: "Internet", other: "Inne" }, name: "Nazwa", kind: "Rodzaj", city: "Miasto", country: "Kraj", address: "Adres", contact: "Osoba", phone: "Telefon", email: "E-mail", web: "Strona", notes: "Notatki", rating: "Ocena", last: "Ostatnia wizyta", next: "Następna wizyta", save: "Zapisz", saved: "Zapisano", cancel: "Anuluj", edit: "Zmień", del: "Usuń dostawcę", sure: "Usunąć tego dostawcę? Rzeczy zostają, tylko bez dostawcy.", err: "Nie udało się.", docs: "Dokumenty", none: "Jeszcze żadnego dostawcy. Dodaj pierwszego, a potem wybierz go na stronie rzeczy.", miss: "Nikt nie pasuje.", pieces: "Rzeczy", spent: "Wydane", sold: "Sprzedane", gain: "Zarobek", empty: (n: number) => `Rzeczy bez kosztu zakupu: ${n}`, emptyT: "Wpisz go na stronie rzeczy, w „Skąd jest ta rzecz”.", all: "Razem", avg: "Średnio na rzeczy" },
  en: { add: "New supplier", find: "Search by name, city, note", kinds: { market: "Market", auction: "Auction", private: "Private person", shop: "Shop", online: "Online", other: "Other" }, name: "Name", kind: "Kind", city: "City", country: "Country", address: "Address", contact: "Person", phone: "Phone", email: "E-mail", web: "Website", notes: "Notes", rating: "Rating", last: "Last visit", next: "Next visit", save: "Save", saved: "Saved", cancel: "Cancel", edit: "Change", del: "Delete the supplier", sure: "Delete this supplier? The pieces stay, only without a supplier.", err: "It did not work.", docs: "Documents", none: "No supplier yet. Add the first one, then choose it on the page of a piece.", miss: "Nobody matches.", pieces: "Pieces", spent: "Spent", sold: "Sold", gain: "Earned", empty: (n: number) => `Pieces without a purchase cost: ${n}`, emptyT: "Write it on the page of the piece, under «Where this piece comes from».", all: "In all", avg: "On average for a piece" },
  it: { add: "Nuovo fornitore", find: "Cerca per nome, città, nota", kinds: { market: "Mercato", auction: "Asta", private: "Privato", shop: "Negozio", online: "Internet", other: "Altro" }, name: "Nome", kind: "Tipo", city: "Città", country: "Paese", address: "Indirizzo", contact: "Persona", phone: "Telefono", email: "Email", web: "Sito", notes: "Note", rating: "Voto", last: "Ultima visita", next: "Prossima visita", save: "Salva", saved: "Salvato", cancel: "Annulla", edit: "Modifica", del: "Elimina il fornitore", sure: "Eliminare questo fornitore? I capi restano, solo senza fornitore.", err: "Non è andata a buon fine.", docs: "Documenti", none: "Ancora nessun fornitore. Aggiungi il primo, poi sceglilo nella pagina di un capo.", miss: "Nessuno corrisponde.", pieces: "Capi", spent: "Speso", sold: "Venduto", gain: "Guadagno", empty: (n: number) => `Capi senza il costo di acquisto: ${n}`, emptyT: "Scrivilo nella pagina del capo, in «Da dove viene questo capo».", all: "In tutto", avg: "In media per capo" },
} as const;
const NEW: Omit<Supplier, "id"> = { name: "", kind: "market", city: null, country: null, address: null, contact: null, phone: null, email: null, web: null, notes: null, rating: null, last_visit: null, next_visit: null, docs: [] };
const small = "text-[11px] font-medium tracking-[0.08em] text-black/55 uppercase dark:text-white/55";

export function SupplierBook({ suppliers, bought }: { suppliers: Supplier[]; bought: Bought[] }) {
  const loc = useLocale(), t = T[adminLang(loc)], toast = useToast(), router = useRouter();
  const [q, setQ] = useState(""), [edit, setEdit] = useState<(Omit<Supplier, "id"> & { id?: string }) | null>(null), [open, setOpen] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const zl = (n: number) => `${Math.round(n).toLocaleString(loc)} zł`, day = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString(loc, { day: "numeric", month: "long", year: "numeric" });
  const sums = (xs: Bought[]) => { const done = xs.filter((x) => x.sold != null && x.cost != null); return { n: xs.length, spent: xs.reduce((a, x) => a + (x.cost ?? 0), 0), sold: xs.reduce((a, x) => a + (x.sold ?? 0), 0), gain: done.reduce((a, x) => a + x.sold! - x.cost!, 0), done: done.length }; };
  const shown = useMemo(() => { const f = finder(q); return suppliers.filter((s) => !f || f([s.name, s.city, s.country, s.contact, s.notes, t.kinds[s.kind as Kind]].filter(Boolean).join(" "))); }, [q, suppliers, t]);
  const db = () => supabaseBrowser().from("suppliers" as never);
  const save = async () => {
    if (!edit?.name.trim()) return;
    setBusy(true);
    const { id, docs: _docs, ...row } = edit, web = row.web?.trim(), full = { ...row, name: row.name.trim(), web: web ? (/^https?:\/\//i.test(web) ? web : `https://${web}`) : null, updated_at: new Date().toISOString() };
    const { error } = id ? await db().update(full as never).eq("id", id) : await db().insert(full as never);
    setBusy(false);
    toast(error ? t.err : t.saved, error ? "error" : "ok");
    if (!error) { setEdit(null); router.refresh(); }
  };
  const total = sums(bought), empty = bought.filter((x) => x.cost == null).length;
  const field = (k: "city" | "country" | "address" | "contact" | "phone" | "email" | "web" | "last_visit" | "next_visit", type: string, max: number) => (
    <Field label={k === "last_visit" ? t.last : k === "next_visit" ? t.next : t[k]}><input type={type} maxLength={max} value={edit?.[k] ?? ""} onChange={(e) => setEdit({ ...edit!, [k]: e.target.value || null })} className={inputClass} /></Field>
  );
  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {([[t.pieces, String(total.n)], [t.spent, zl(total.spent)], [t.gain, zl(total.gain)], [t.avg, total.done ? zl(total.gain / total.done) : "—"]] as const).map(([k, v]) => <div key={k} className="rounded-xl border border-black/[0.06] bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]"><dt className={small}>{k}</dt><dd className="mt-2 font-display text-2xl tabular-nums md:text-3xl">{v}</dd></div>)}
      </dl>
      {empty > 0 && <p className="text-sm text-black/60 dark:text-white/60">{t.empty(empty)}. {t.emptyT}</p>}
      <div className="flex flex-wrap gap-2"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.find} aria-label={t.find} className={cn(inputClass, "h-11 min-w-0 flex-1 basis-56")} /><button type="button" onClick={() => setEdit({ ...NEW })} className={cn(btnPrimary, "h-11")}>{t.add}</button></div>
      {edit && (
        <Card title={edit.id ? edit.name : t.add}>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Field label={t.name} className="sm:col-span-2"><input autoFocus maxLength={160} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} className={inputClass} /></Field>
            <Field label={t.kind}><select value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value })} className={inputClass}>{SUPPLIER_KINDS.map((k) => <option key={k} value={k}>{t.kinds[k]}</option>)}</select></Field>
            <Field label={t.rating}><select value={edit.rating ?? ""} onChange={(e) => setEdit({ ...edit, rating: e.target.value ? Number(e.target.value) : null })} className={inputClass}><option value="">—</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}</select></Field>
            {field("contact", "text", 120)}{field("phone", "tel", 40)}{field("email", "email", 160)}{field("web", "text", 300)}
            {field("city", "text", 80)}{field("country", "text", 80)}{field("last_visit", "date", 10)}{field("next_visit", "date", 10)}
            <div className="sm:col-span-2 xl:col-span-4">{field("address", "text", 200)}</div>
            <Field label={t.notes} className="sm:col-span-2 xl:col-span-4"><textarea rows={3} maxLength={4000} value={edit.notes ?? ""} onChange={(e) => setEdit({ ...edit, notes: e.target.value || null })} className={textareaClass} /></Field>
          </div>
          <div className="mt-5 flex flex-wrap gap-2"><button type="button" disabled={busy || !edit.name.trim()} onClick={() => void save()} className={cn(btnPrimary, "h-11")}>{t.save}</button><button type="button" onClick={() => setEdit(null)} className={cn(btnGhost, "h-11")}>{t.cancel}</button></div>
        </Card>
      )}
      {!suppliers.length ? !edit && <Empty>{t.none}</Empty> : !shown.length ? <Empty>{t.miss}</Empty> : (
        <ul className="grid items-start gap-4 lg:grid-cols-2">
          {shown.map((s) => {
            const mine = bought.filter((x) => x.supplier === s.id), m = sums(mine), on = open === s.id, where = [s.city, s.country].filter(Boolean).join(", ");
            return (
              <li key={s.id} className="rounded-xl border border-black/[0.06] bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
                <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-display text-2xl leading-tight break-words">{s.name}</h3><p className="mt-1 text-sm text-black/60 dark:text-white/60">{t.kinds[s.kind as Kind] ?? s.kind}{where && ` · ${where}`}{!!s.rating && <span className="ml-2 text-[#8a6a33] dark:text-[#C6A15B]">{"★".repeat(s.rating)}</span>}</p></div><button type="button" onClick={() => { setEdit({ ...s }); window.scrollTo({ top: 0, behavior: "smooth" }); }} className={cn(btnGhost, "h-10 shrink-0")}>{t.edit}</button></div>
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">{([[t.pieces, String(m.n)], [t.spent, zl(m.spent)], [t.sold, zl(m.sold)], [t.gain, m.done ? zl(m.gain) : "—"]] as const).map(([k, v]) => <div key={k}><dt className={small}>{k}</dt><dd className="mt-1 text-[15px] tabular-nums">{v}</dd></div>)}</dl>
                {(s.contact || s.phone || s.email || s.web || s.address) && <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm [&_a]:underline [&_a]:underline-offset-4">{s.contact && <span>{s.contact}</span>}{s.phone && <a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`}>{s.phone}</a>}{s.email && <a href={`mailto:${s.email}`}>{s.email}</a>}{s.web && /^https?:\/\//i.test(s.web) && <a href={s.web} target="_blank" rel="noopener noreferrer">{s.web.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "").slice(0, 40)}</a>}{s.address && <span>{s.address}</span>}</p>}
                {(s.last_visit || s.next_visit) && <p className="mt-2 text-sm text-black/60 dark:text-white/60">{[s.last_visit && `${t.last}: ${day(s.last_visit)}`, s.next_visit && `${t.next}: ${day(s.next_visit)}`].filter(Boolean).join(" · ")}</p>}
                {s.notes && <p className="mt-3 text-sm leading-relaxed whitespace-pre-line">{s.notes}</p>}
                <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : s.id)} className="mt-4 flex min-h-11 w-full items-center justify-between border-t border-black/8 pt-3 text-sm dark:border-white/10"><span>{t.pieces} ({m.n}) · {t.docs} ({s.docs.length})</span><span aria-hidden>{on ? "−" : "+"}</span></button>
                {on && (
                  <div className="space-y-4 pt-2">
                    {mine.length > 0 && <ul className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">{mine.map((x) => <li key={x.id} className="flex items-baseline justify-between gap-3 py-2 text-sm"><Link href={`/admin/products/${x.id}`} className="min-w-0 truncate hover:underline">{x.title}</Link><span className="shrink-0 tabular-nums">{x.cost == null ? "—" : zl(x.cost)}{x.sold != null && ` → ${zl(x.sold)}`}</span></li>)}</ul>}
                    <DocList docs={s.docs} folder={`suppliers/${s.id}`} onChange={async (docs) => { const { error } = await db().update({ docs } as never).eq("id", s.id); if (!error) router.refresh(); return !error; }} />
                    <button type="button" onClick={async () => { if (!confirm(t.sure)) return; const { error } = await db().delete().eq("id", s.id); if (error) return toast(t.err, "error"); if (s.docs.length) await supabaseBrowser().storage.from("house-docs").remove(s.docs.map((x) => x.path)); router.refresh(); }} className={btnDanger}>{t.del}</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
