"use client";
// Admin, «Many at once», pieces (F8): choose the pieces, choose one change, see every piece before and after, then save.
import Image from "next/image";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { tableProducts } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { roundTo } from "@/lib/many";
import { field, l, pill, soft, useL } from "../studio/kit";
import { useToast } from "../Toaster";
import { btnPrimary, Card, inputClass } from "../ui";
import type { QuickRow } from "../QuickTable";

const DO = ["percent", "plus", "sale", "nosale", "status", "category", "new", "old"] as const;
type Do = (typeof DO)[number];
const T = {
  one: l("1. Wybierz rzeczy", "1. Choose the pieces", "1. Scegli i capi"), two: l("2. Wybierz jedną zmianę", "2. Choose one change", "2. Scegli una modifica sola"), three: l("3. Zobacz i zapisz", "3. Look and save", "3. Guarda e salva"), find: l("Szukaj rzeczy", "Find a piece", "Cerca un capo"), all: l("Zaznacz widoczne", "Tick those shown", "Spunta quelli che vedi"), no: l("Odznacz wszystkie", "Untick all", "Togli tutte le spunte"), any: l("Wszystkie stany", "Every state", "Tutti gli stati"), anyC: l("Wszystkie kategorie", "Every category", "Tutte le categorie"), n: l("Wybrane: {n}", "Chosen: {n}", "Scelti: {n}"),
  D: { percent: l("Cena o ile procent", "Price by a percentage", "Prezzo in percentuale"), plus: l("Cena o ile złotych", "Price by an amount", "Prezzo di una cifra"), sale: l("Promocja w procentach", "Sale in percent", "Saldo in percentuale"), nosale: l("Koniec promocji", "End of the sale", "Fine del saldo"), status: l("Stan", "State", "Stato"), category: l("Kategoria", "Category", "Categoria"), new: l("Oznacz jako nowość", "Mark as new", "Segna come novità"), old: l("To już nie nowość", "No longer new", "Non è più novità") } satisfies Record<Do, ReturnType<typeof l>>,
  pct: l("Na przykład -10 albo 5", "For example -10 or 5", "Per esempio -10 oppure 5"), zl: l("Na przykład -20 albo 15", "For example -20 or 15", "Per esempio -20 oppure 15"), off: l("O ile taniej, na przykład 20", "How much less, for example 20", "Quanto in meno, per esempio 20"), round: l("Zaokrąglij do", "Round to", "Arrotonda a"), none: l("Ta zmiana niczego nie zmienia w wybranych rzeczach.", "This change alters nothing in the chosen pieces.", "Questa modifica non cambia niente nei capi scelti."), save: l("Zapisz {n}", "Save {n}", "Salva {n}"), saving: l("Zapisuję…", "Saving…", "Salvo…"), done: l("Zmienione: {n}", "Changed: {n}", "Cambiati: {n}"), err: l("Nie udało się. Spróbuj jeszcze raz.", "It did not work. Try again.", "Non è riuscito. Riprova."), yes: l("nowość", "new", "novità"), not: l("bez oznaczenia", "not marked", "senza segno"), nos: l("bez promocji", "no sale", "nessun saldo"), undo: l("Każdą zmianę możesz cofnąć w Dziś, Zmiany.", "Every change can be undone in Today, Changes.", "Ogni modifica si può annullare in Oggi, Modifiche."), first: l("Najpierw zaznacz kilka rzeczy.", "Tick some pieces first.", "Prima spunta qualche capo."),
};
export function ManyPieces({ rows, categories, status }: { rows: QuickRow[]; categories: { slug: string; label: string }[]; status: Record<string, string> }) {
  const L = useL(), toast = useToast(), router = useRouter(), [busy, go] = useTransition(), [q, setQ] = useState(""), [st, setSt] = useState(""), [ca, setCa] = useState(""), [sel, setSel] = useState<Set<string>>(new Set()), [act, setAct] = useState<Do>("percent"), [v, setV] = useState(""), [step, setStep] = useState(5), [to, setTo] = useState("available"), [cat, setCat] = useState(categories[0]?.slug ?? "");
  const shown = useMemo(() => { const f = finder(q); return rows.filter((r) => (!st || r.status === st) && (!ca || r.category === ca) && (!f || f(r.keys))); }, [rows, q, st, ca]);
  const cname = (s: string) => categories.find((c) => c.slug === s)?.label ?? s, num = Number(v.trim().replace(",", ".")), ok = v.trim() !== "" && Number.isFinite(num), zl = (n: number) => `${n} zł`;
  const plan = useMemo(() => rows.filter((r) => sel.has(r.id)).flatMap((r) => {
    const x = (patch: Record<string, unknown>, a: string, b: string) => (a === b ? [] : [{ r, patch, a, b }]);
    if (act === "percent" || act === "plus") { if (!ok || (act === "percent" && num <= -100)) return []; const p = roundTo(act === "percent" ? r.price * (1 + num / 100) : r.price + num, step); return p <= 0 || (r.sale !== null && r.sale >= p) ? [] : x({ price: p }, zl(r.price), zl(p)); }
    if (act === "sale") { if (!ok || num <= 0 || num >= 100) return []; const p = roundTo(r.price * (1 - num / 100), step); return p <= 0 || p >= r.price ? [] : x({ sale_price: p }, r.sale === null ? zl(r.price) : `${zl(r.price)} (${zl(r.sale)})`, `${zl(r.price)} (${zl(p)})`); }
    if (act === "nosale") return r.sale === null ? [] : x({ sale_price: null }, zl(r.sale), T.nos[L]);
    if (act === "status") return x({ status: to }, status[r.status] ?? r.status, status[to] ?? to);
    if (act === "category") return x({ category: cat }, cname(r.category), cname(cat));
    return x({ is_new: act === "new" }, r.is_new ? T.yes[L] : T.not[L], act === "new" ? T.yes[L] : T.not[L]);
  }), [rows, sel, act, v, step, to, cat, L]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = () => go(async () => { const r = await tableProducts(plan.map((p) => ({ id: p.r.id, patch: p.patch }))); toast(r.ok ? T.done[L].replace("{n}", String(r.done?.length ?? 0)) : T.err[L], r.ok ? "ok" : "error"); if (r.ok) setV(""); router.refresh(); });
  const flip = (id: string) => { const n = new Set(sel); if (n.has(id)) n.delete(id); else n.add(id); setSel(n); };
  const full = shown.length > 0 && shown.every((r) => sel.has(r.id)), pic = (r: QuickRow, w: string) => <span className={cn("relative block shrink-0 overflow-hidden rounded-md bg-black/5 dark:bg-white/10", w)}>{r.image && <Image src={r.image} alt="" fill sizes="120px" className="object-cover" />}</span>;
  return (
    <div className="space-y-5">
      <Card>
        <h2 className="font-display text-2xl">{T.one[L]}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_13rem_13rem]"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label={T.find[L]} placeholder={T.find[L]} className={cn(inputClass, "h-12 sm:max-lg:col-span-2")} /><select value={st} onChange={(e) => setSt(e.target.value)} aria-label={T.any[L]} className={cn(inputClass, "h-12")}><option value="">{T.any[L]}</option>{["available", "reserved", "sold", "draft"].map((s) => <option key={s} value={s}>{status[s] ?? s}</option>)}</select><select value={ca} onChange={(e) => setCa(e.target.value)} aria-label={T.anyC[L]} className={cn(inputClass, "h-12")}><option value="">{T.anyC[L]}</option>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}</select></div>
        <div className="mt-3 flex flex-wrap items-center gap-x-5"><p className="text-[16px]">{T.n[L].replace("{n}", String(sel.size))}</p><button type="button" onClick={() => setSel(full ? new Set([...sel].filter((id) => !shown.some((r) => r.id === id))) : new Set([...sel, ...shown.map((r) => r.id)]))} className="min-h-11 text-[15px] underline underline-offset-4">{full ? T.no[L] : T.all[L]}</button></div>
        <ul className="mt-2 grid max-h-[26rem] gap-2 overflow-y-auto pr-1 sm:grid-cols-2 xl:grid-cols-3">{shown.map((r) => { const on = sel.has(r.id); return <li key={r.id}><button type="button" aria-pressed={on} onClick={() => flip(r.id)} className={cn("flex w-full items-center gap-3 rounded-xl border p-2.5 text-left", on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>{pic(r, "h-16 w-12")}<span className="min-w-0 flex-1"><span className="line-clamp-2 text-[15px] leading-snug">{r.title}</span><span className={soft}>{zl(r.sale ?? r.price)}, {status[r.status] ?? r.status}</span></span></button></li>; })}</ul>
      </Card>
      <Card>
        <h2 className="font-display text-2xl">{T.two[L]}</h2>
        <div className="mt-4 flex flex-wrap gap-2">{DO.map((k) => <button key={k} type="button" aria-pressed={act === k} onClick={() => { setAct(k); setV(""); }} className={pill(act === k)}>{T.D[k][L]}</button>)}</div>
        {["percent", "plus", "sale"].includes(act) && <div className="mt-5 flex flex-wrap gap-4"><label className="block min-w-0 flex-1 basis-56 sm:max-w-xs"><span className={field}>{act === "sale" ? T.off[L] : act === "plus" ? T.zl[L] : T.pct[L]}</span><input inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} className={cn(inputClass, "h-12 text-lg")} /></label><label className="block"><span className={field}>{T.round[L]}</span><select value={step} onChange={(e) => setStep(Number(e.target.value))} className={cn(inputClass, "h-12 min-w-28")}>{[1, 5, 10].map((n) => <option key={n} value={n}>{n} zł</option>)}</select></label></div>}
        {act === "status" && <select value={to} onChange={(e) => setTo(e.target.value)} aria-label={T.D.status[L]} className={cn(inputClass, "mt-5 h-12 max-w-xs")}>{["available", "reserved", "sold", "draft"].map((s) => <option key={s} value={s}>{status[s] ?? s}</option>)}</select>}
        {act === "category" && <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label={T.D.category[L]} className={cn(inputClass, "mt-5 h-12 max-w-xs")}>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}</select>}
      </Card>
      <Card>
        <h2 className="font-display text-2xl">{T.three[L]}</h2>
        {!plan.length ? <p className={cn(soft, "mt-2")}>{!sel.size ? T.first[L] : T.none[L]}</p> : <><ul className="mt-3 divide-y divide-black/[0.06] dark:divide-white/10">{plan.map((p) => <li key={p.r.id} className="flex items-center gap-4 py-2.5">{pic(p.r, "h-14 w-11")}<span className="min-w-0 flex-1 text-[15px] leading-snug sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center sm:gap-4"><span className="block">{p.r.title}</span><span className="block tabular-nums"><s className="text-black/50 dark:text-white/50">{p.a}</s> <span aria-hidden>→</span> <b className="font-medium">{p.b}</b></span></span></li>)}</ul>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2"><button type="button" disabled={busy} onClick={save} className={cn(btnPrimary, "!h-12 !px-6")}>{busy ? T.saving[L] : T.save[L].replace("{n}", String(plan.length))}</button><p className={soft}>{T.undo[L]}</p></div></>}
      </Card>
    </div>
  );
}
