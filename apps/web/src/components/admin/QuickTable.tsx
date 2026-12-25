"use client";
// Dashboard › Products › Quick table (C46): price, sale, state, category, size and «new» of many pieces on one screen, like a spreadsheet, saved once.
// Enter and the arrows move up and down the same column. On a phone every piece is a small card with the same fields.
import Image from "next/image";
import { useLocale } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { tableProducts } from "@/lib/actions/admin";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { pieceKeys } from "@/lib/piece-words";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, inputClass } from "./ui";

export type QuickRow = { id: string; title: string; image: string | null; keys: string; price: number; sale: number | null; status: string; category: string; size: string; is_new: boolean };
type Cell = "price" | "sale" | "status" | "category" | "size" | "is_new";
type Patch = Partial<Pick<QuickRow, Cell>>;
const T = {
  pl: { find: "Szukaj rzeczy", all: "Wszystkie stany", cols: ["Rzecz", "Cena", "Cena promocyjna", "Stan", "Kategoria", "Rozmiar", "Nowość"], none: "Nic nie pasuje.", save: "Zapisz", saving: "Zapisuję…", undo: "Cofnij wszystko", changed: (n: number) => `${n} ${n === 1 ? "rzecz zmieniona" : n < 5 ? "rzeczy zmienione" : "rzeczy zmienionych"}`, saved: "Zapisano. Strona już się odświeża.", bad: "Sprawdź cenę: ma być liczbą.", low: "Cena promocyjna powinna być niższa od zwykłej.", err: "Nie udało się zapisać.", hint: "Enter i strzałki przechodzą w górę i w dół kolumny. Nic się nie zmienia, dopóki nie zapiszesz.", pct: "Zmień ceny widocznych o", go: "Zastosuj", round: "zaokrąglone do 5 zł" },
  en: { find: "Find a piece", all: "Every state", cols: ["Piece", "Price", "Sale price", "State", "Category", "Size", "New"], none: "Nothing matches.", save: "Save", saving: "Saving…", undo: "Undo everything", changed: (n: number) => `${n} ${n === 1 ? "piece" : "pieces"} changed`, saved: "Saved. The site is refreshing.", bad: "Check the price: it must be a number.", low: "The sale price should be lower than the normal one.", err: "It could not be saved.", hint: "Enter and the arrows move up and down a column. Nothing changes until you save.", pct: "Change the prices shown by", go: "Apply", round: "rounded to 5 zł" },
  it: { find: "Cerca un capo", all: "Tutti gli stati", cols: ["Capo", "Prezzo", "Prezzo in saldo", "Stato", "Categoria", "Taglia", "Novità"], none: "Nessun capo corrisponde.", save: "Salva", saving: "Salvo…", undo: "Annulla tutto", changed: (n: number) => `${n} ${n === 1 ? "capo modificato" : "capi modificati"}`, saved: "Salvato. Il sito si sta aggiornando.", bad: "Controlla il prezzo: deve essere un numero.", low: "Il prezzo in saldo dovrebbe essere più basso di quello normale.", err: "Non è stato possibile salvare.", hint: "Invio e le frecce vanno su e giù nella colonna. Non cambia niente finché non salvi.", pct: "Cambia i prezzi visibili del", go: "Applica", round: "arrotondati a 5 zł" },
} as const;
const GRID = "xl:grid xl:grid-cols-[minmax(0,1fr)_7rem_8rem_9.5rem_11rem_5.5rem_4.5rem] xl:items-center xl:gap-3";
const cell = "h-11 w-full rounded-lg border bg-white px-3 text-[15px] outline-none transition focus:border-[#B08D57] focus:ring-2 focus:ring-[#B08D57]/20 dark:bg-white/5";

export function QuickTable({ rows, categories, status }: { rows: QuickRow[]; categories: { slug: string; label: string }[]; status: Record<string, string> }) {
  const t = T[adminLang(useLocale())], toast = useToast(), router = useRouter(), [busy, start] = useTransition();
  const [q, setQ] = useState(""), [st, setSt] = useState("");
  // What was typed, as text, so that a price can be emptied and written again.
  const [draft, setDraft] = useState<Record<string, Partial<Record<Cell, string | boolean>>>>({}), [pct, setPct] = useState("");
  const shown = useMemo(() => { const f = finder(q); return rows.filter((r) => (!st || r.status === st) && (!f || f(r.keys))); }, [rows, q, st]);
  const orig = (r: QuickRow, k: Cell) => (k === "is_new" ? r.is_new : k === "sale" ? (r.sale == null ? "" : String(r.sale)) : String(r[k]));
  const val = (r: QuickRow, k: Cell) => draft[r.id]?.[k] ?? orig(r, k);
  const put = (r: QuickRow, k: Cell, v: string | boolean) => setDraft((d) => {
    const mine = { ...d[r.id], [k]: v }; if (v === orig(r, k)) delete mine[k];
    const next = { ...d, [r.id]: mine }; if (!Object.keys(mine).length) delete next[r.id];
    return next;
  });
  const num = (s: unknown) => Number(String(s).trim().replace(/\s/g, "").replace(",", "."));
  const touched = Object.keys(draft).length;
  const move = (e: React.KeyboardEvent<HTMLElement>, k: Cell, i: number) => {
    const by = e.key === "ArrowDown" || (e.key === "Enter" && !e.shiftKey) ? 1 : e.key === "ArrowUp" || (e.key === "Enter" && e.shiftKey) ? -1 : 0;
    if (!by || (e.currentTarget.tagName === "SELECT" && e.key !== "Enter")) return;
    e.preventDefault(); document.getElementById(`q-${k}-${i + by}`)?.focus();
  };
  const save = () => {
    const out: { id: string; patch: Record<string, unknown> }[] = [];
    for (const r of rows) {
      const d = draft[r.id]; if (!d) continue;
      const patch: Record<string, unknown> & Patch = {};
      for (const k of ["status", "category", "size", "is_new"] as const) if (k in d) patch[k] = d[k] as never;
      const price = num(val(r, "price")), sale = String(val(r, "sale")).trim();
      if (!String(val(r, "price")).trim() || !Number.isFinite(price) || price < 0 || (sale && !Number.isFinite(num(sale)))) return toast(`${r.title}: ${t.bad}`, "error");
      if (sale && num(sale) >= price) return toast(`${r.title}: ${t.low}`, "error");
      if ("price" in d) patch.price = price;
      if ("sale" in d) patch.sale_price = sale ? num(sale) : null;
      out.push({ id: r.id, patch });
    }
    start(async () => {
      const x = await tableProducts(out);
      // What went through is no longer a change, also when the save stopped half way.
      if (x.done?.length) setDraft((d) => Object.fromEntries(Object.entries(d).filter(([id]) => !x.done!.includes(id))));
      toast(x.ok ? t.saved : t.err, x.ok ? "ok" : "error"); router.refresh();
    });
  };
  const byPercent = () => { const p = num(pct); if (!pct.trim() || !Number.isFinite(p) || p <= -100) return; for (const r of shown) { const now = num(val(r, "price")); if (Number.isFinite(now)) put(r, "price", String(Math.max(0, Math.round((now * (1 + p / 100)) / 5) * 5))); } setPct(""); };
  const edge = (r: QuickRow, k: Cell) => (draft[r.id] && k in draft[r.id]! ? "border-[#B08D57] bg-[#C6A15B]/10 dark:bg-[#C6A15B]/15" : "border-black/12 dark:border-white/15");
  const Lab = ({ i }: { i: number }) => <span className="mb-1 block text-[13px] text-black/55 xl:sr-only dark:text-white/55">{t.cols[i]}</span>;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.find} aria-label={t.find} className={cn(inputClass, "!h-11 min-w-0 flex-1 basis-56 text-[15px] sm:max-w-sm")} />
        <select value={st} onChange={(e) => setSt(e.target.value)} aria-label={t.cols[3]} className={cn(inputClass, "!h-11 !w-auto text-[15px]")}><option value="">{t.all}</option>{["available", "reserved", "sold", "draft"].map((s) => <option key={s} value={s}>{status[s] ?? s}</option>)}</select>
        <span className="flex flex-wrap items-center gap-2 text-sm xl:ml-auto"><label htmlFor="q-pct" className="text-black/60 dark:text-white/60">{t.pct}</label><input id="q-pct" inputMode="text" value={pct} onChange={(e) => setPct(e.target.value)} placeholder="-10" className={cn(inputClass, "!h-11 !w-20 text-center text-[15px]")} />%<button type="button" onClick={byPercent} disabled={!pct.trim()} className={cn(btnGhost, "!h-11")}>{t.go}</button><span className="text-[13px] text-black/50 dark:text-white/50">{t.round}</span></span>
      </div>
      <p className="mb-4 hidden text-[13px] text-black/55 xl:block dark:text-white/55">{t.hint}</p>
      <div className="rounded-xl border border-black/[0.07] bg-white dark:border-white/10 dark:bg-white/[0.03]">
        <div className={cn("sticky top-[var(--admin-top,0px)] z-10 hidden rounded-t-xl border-b border-black/8 bg-[#FAF8F4] px-4 py-3 text-[13px] text-black/60 dark:border-white/10 dark:bg-[#1a181d] dark:text-white/60", GRID)}>{t.cols.map((c) => <span key={c}>{c}</span>)}</div>
        {!shown.length && <p className="p-6 text-sm text-black/60 dark:text-white/60">{t.none}</p>}
        <ul className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
          {shown.map((r, i) => (
            <li key={r.id} className={cn("p-4 xl:py-2.5", GRID)}>
              <Link href={`/admin/products/${r.id}`} className="flex min-w-0 items-center gap-3 max-xl:mb-3">
                <span className="relative block h-14 w-11 shrink-0 overflow-hidden rounded-md bg-black/5 dark:bg-white/10">{r.image && <Image src={r.image} alt="" fill sizes="44px" className="object-cover" />}</span>
                <span className="min-w-0 text-[15px] leading-snug hover:text-[#8f6d38] dark:hover:text-[#D9BC82]">{r.title}</span>
              </Link>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:contents">
                {(["price", "sale"] as const).map((k, n) => <label key={k} className="block"><Lab i={n + 1} /><input id={`q-${k}-${i}`} inputMode="decimal" value={String(val(r, k))} placeholder={k === "sale" ? "—" : undefined} onFocus={(e) => e.currentTarget.select()} onKeyDown={(e) => move(e, k, i)} onChange={(e) => put(r, k, e.target.value)} className={cn(cell, edge(r, k), "text-right tabular-nums")} /></label>)}
                <label className="block"><Lab i={3} /><select id={`q-status-${i}`} value={String(val(r, "status"))} onKeyDown={(e) => move(e, "status", i)} onChange={(e) => put(r, "status", e.target.value)} className={cn(cell, edge(r, "status"), "dark:[&>option]:bg-[#1a181d]")}>{["available", "reserved", "sold", "draft"].map((s) => <option key={s} value={s}>{status[s] ?? s}</option>)}</select></label>
                <label className="block"><Lab i={4} /><select id={`q-category-${i}`} value={String(val(r, "category"))} onKeyDown={(e) => move(e, "category", i)} onChange={(e) => put(r, "category", e.target.value)} className={cn(cell, edge(r, "category"), "dark:[&>option]:bg-[#1a181d]")}>{!categories.some((c) => c.slug === r.category) && <option value={r.category}>{r.category}</option>}{categories.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}</select></label>
                <label className="block"><Lab i={5} /><input id={`q-size-${i}`} value={String(val(r, "size"))} maxLength={20} onKeyDown={(e) => move(e, "size", i)} onChange={(e) => put(r, "size", e.target.value)} className={cn(cell, edge(r, "size"))} /></label>
                <label className="block"><Lab i={6} /><span className="flex h-11 items-center xl:justify-center"><input id={`q-is_new-${i}`} type="checkbox" checked={Boolean(val(r, "is_new"))} onChange={(e) => put(r, "is_new", e.target.checked)} className="h-5 w-5 accent-[#B08D57]" /></span></label>
              </div>
            </li>
          ))}
        </ul>
      </div>
      {touched > 0 && (
        <div className="sticky bottom-4 z-20 mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-[#C6A15B]/50 bg-white/95 p-3 pl-5 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.45)] backdrop-blur dark:bg-[#1a181d]/95">
          <p role="status" className="min-w-0 flex-1 text-[15px]">{t.changed(touched)}</p>
          <button type="button" disabled={busy} onClick={() => setDraft({})} className={cn(btnGhost, "!h-11")}>{t.undo}</button>
          <button type="button" disabled={busy} onClick={save} className={cn(btnPrimary, "!h-11")}>{busy ? t.saving : t.save}</button>
        </div>
      )}
    </>
  );
}
/** What a piece is found by, in the language of the dashboard. */
export const quickKeys = pieceKeys;
