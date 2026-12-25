"use client";
import type { Sign } from "@hov/astro/zodiac";
import Image from "next/image";
import { useLocale } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { StatusBadge } from "@/components/account/ui";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { bulkProducts, savePieceTexts } from "@/lib/actions/admin";
import { aiErrText } from "@/lib/ai-client";
import type { PieceI18n, PieceLang } from "@/lib/piece-i18n";
import { translatePiece } from "@/lib/piece-translate";
import { supabaseBrowser } from "@/lib/supabase/client";
import { printLabels } from "@/lib/admin-print";
import { adminLang, PRINT_TEXT } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { CsvButton } from "./CsvButton";
import { useToast } from "./Toaster";
import { inputClass } from "./ui";

export type Row = {
  id: string; slug: string; title: string; era: string | null; category: string; size: string | null; price: number; status: string;
  venus: string[]; images: string[]; is_new: boolean; sale_price?: number | null; sale_ends_at?: string | null; created_at?: string;
  /** Languages where some text is missing; `check` = translated by the machine and not read yet. */
  missing?: PieceLang[]; check?: boolean;
};

const X = {
  pl: {
    stock: "Wartość dostępnych", onSale: "W promocji", fewPhotos: "≤ 1 zdjęcie", noSign: "Bez znaku Wenus", drafts: "Szkice",
    selected: "zaznaczone", setStatus: "Status…", markNew: "Oznacz jako nowe", unmarkNew: "Usuń „nowe”", sale: "Promocja", apply: "Zastosuj", endSale: "Zakończ promocję", until: "do", label: "Etykieta (np. Zima)",
    clear: "Odznacz", done: "Zaktualizowano", hint: "Zaznacz rzeczy, aby zmienić je razem.", quick: "Szybkie filtry", isNew: "Nowe", photos: "zdj.",
    confirmSold: "Oznaczyć zaznaczone jako sprzedane?",
    langs: "Teksty do dopracowania", tr: "Przetłumacz brakujące", trBusy: "Tłumaczę", trDone: "Przetłumaczone rzeczy", trRead: "przeczytaj je w karcie rzeczy", read: "Teksty przeczytane", toRead: "do przeczytania", old: "Baza danych czeka na aktualizację dla tekstów w trzech językach.", none: "Zaznaczone rzeczy mają już wszystkie teksty.",
  },
  en: {
    stock: "Available stock value", onSale: "On sale", fewPhotos: "≤ 1 photo", noSign: "No Venus sign", drafts: "Drafts",
    selected: "selected", setStatus: "Status…", markNew: "Mark as new", unmarkNew: "Remove “new”", sale: "Sale", apply: "Apply", endSale: "End sale", until: "until", label: "Label (e.g. Winter)",
    clear: "Clear", done: "Updated", hint: "Tick pieces to change them together.", quick: "Quick filters", isNew: "New", photos: "photos",
    confirmSold: "Mark the selected pieces as sold?",
    langs: "Texts to finish", tr: "Translate what is missing", trBusy: "Translating", trDone: "Pieces translated", trRead: "read them in the piece", read: "Texts read", toRead: "to be read", old: "The database is waiting for its update for the texts in three languages.", none: "The selected pieces already have all their texts.",
  },
  it: {
    stock: "Valore capi disponibili", onSale: "In saldo", fewPhotos: "≤ 1 foto", noSign: "Senza segno di Venere", drafts: "Bozze",
    selected: "selezionati", setStatus: "Stato…", markNew: "Segna come nuovi", unmarkNew: "Togli “nuovo”", sale: "Saldo", apply: "Applica", endSale: "Termina saldo", until: "fino al", label: "Etichetta (es. Inverno)",
    clear: "Deseleziona", done: "Aggiornati", hint: "Spunta i capi per modificarli insieme.", quick: "Filtri rapidi", isNew: "Nuovi", photos: "foto",
    confirmSold: "Segnare i capi selezionati come venduti?",
    langs: "Testi da completare", tr: "Traduci i mancanti", trBusy: "Traduco", trDone: "Capi tradotti", trRead: "rileggili nella scheda del capo", read: "Testi riletti", toRead: "da rileggere", old: "Il database aspetta l'aggiornamento per i testi in tre lingue.", none: "I capi selezionati hanno già tutti i testi.",
  },
};

type Quick = "none" | "sale" | "photos" | "nosign" | "new" | "langs";

/** All pieces: insight tiles, quick filters, multi-select with bulk status / new / sale, CSV. */
const HEADS = {
  all: { pl: "Zaznacz wszystkie", en: "Select all", it: "Seleziona tutti" }, piece: { pl: "Rzecz", en: "Piece", it: "Capo" }, venus: { pl: "Wenus", en: "Venus", it: "Venere" },
  status: { pl: "Status", en: "Status", it: "Stato" }, price: { pl: "Cena", en: "Price", it: "Prezzo" },
} as const;

export function ProductsTable({ rows: initial, d, ai = false }: { /** The role may use the AI (translations). */ ai?: boolean; rows: Row[]; d: { search: string; all: string; none: string; status: Record<string, string>; categories: Record<string, string> } }) {
  const loc = useLocale();
  const hl = adminLang(loc);
  const x = X[(loc in X ? loc : "en") as keyof typeof X];
  const toast = useToast();
  const [rows, setRows] = useState(initial);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [cat, setCat] = useState("all");
  const [quick, setQuick] = useState<Quick>("none");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [pct, setPct] = useState(20);
  const [until, setUntil] = useState("");
  const [label, setLabel] = useState("");
  const [pending, start] = useTransition();

  const onSale = (r: Row) => r.sale_price != null && (!r.sale_ends_at || Date.parse(r.sale_ends_at) > Date.now());
  const quickOk = (r: Row) =>
    quick === "none" || (quick === "sale" ? onSale(r) : quick === "photos" ? r.images.length <= 1 : quick === "nosign" ? r.venus.length === 0 : quick === "langs" ? !!r.missing?.length || !!r.check : r.is_new);
  const list = useMemo(
    () =>
      rows.filter(
        (r) => (status === "all" || r.status === status) && (cat === "all" || r.category === cat) && quickOk(r) && (!q || `${r.title} ${r.slug} ${r.era} ${r.category}`.toLowerCase().includes(q.toLowerCase())),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, q, status, cat, quick],
  );
  const counts = rows.reduce<Record<string, number>>((m, r) => ((m[r.status] = (m[r.status] ?? 0) + 1), m), {});
  const pln = new Intl.NumberFormat(loc, { style: "currency", currency: "PLN", maximumFractionDigits: 0 });
  const stockValue = rows.filter((r) => r.status === "available").reduce((s, r) => s + Number(onSale(r) ? r.sale_price : r.price), 0);
  const tiles: { k: Quick | "drafts"; label: string; v: string; warn?: boolean }[] = [
    { k: "none", label: x.stock, v: pln.format(stockValue) },
    { k: "sale", label: x.onSale, v: String(rows.filter(onSale).length) },
    { k: "photos", label: x.fewPhotos, v: String(rows.filter((r) => r.images.length <= 1).length), warn: rows.some((r) => r.images.length <= 1 && r.status === "available") },
    { k: "nosign", label: x.noSign, v: String(rows.filter((r) => r.venus.length === 0).length), warn: rows.some((r) => r.venus.length === 0) },
    { k: "langs", label: x.langs, v: String(rows.filter((r) => r.missing?.length || r.check).length), warn: rows.some((r) => r.missing?.length) },
    { k: "drafts", label: x.drafts, v: String(counts.draft ?? 0) },
  ];

  const allOn = list.length > 0 && list.every((r) => sel.has(r.id));
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const run = (patch: Parameters<typeof bulkProducts>[1], local: (r: Row) => Row) => {
    const ids = [...sel];
    start(async () => {
      const res = await bulkProducts(ids, patch);
      if (res.ok) {
        setRows((rs) => rs.map((r) => (sel.has(r.id) ? local(r) : r)));
        setSel(new Set());
        toast(`${x.done}: ${ids.length}`);
      } else toast(res.error, "error");
    });
  };

  const [tr, setTr] = useState<string | null>(null);
  /** One piece after the other, so that a slow answer never loses the ones already done. */
  const translate = async () => {
    const ids = [...sel].filter((id) => rows.find((r) => r.id === id)?.missing?.length);
    if (!ids.length) return toast(x.none);
    let done = 0;
    for (const id of ids) {
      setTr(`${x.trBusy} ${done + 1}/${ids.length}…`);
      const { data: p } = await supabaseBrowser().from("products").select("*").eq("id", id).maybeSingle();
      const r = p ? await translatePiece(p as unknown as Parameters<typeof translatePiece>[0]).catch(() => null) : null;
      if (!r?.ok) { toast(r?.error && r.error !== "json" ? r.error : aiErrText("net"), "error"); break; }
      const s = await savePieceTexts(id, r.i18n);
      if (!s.ok) { toast(s.error === "i18n" ? x.old : s.error, "error"); break; }
      done++;
      setRows((rs) => rs.map((y) => (y.id === id ? { ...y, missing: [], check: true } : y)));
    }
    setTr(null);
    if (done) toast(`${x.trDone}: ${done} · ${x.trRead}`);
  };
  const markRead = () => start(async () => {
    const ids = [...sel].filter((id) => rows.find((r) => r.id === id)?.check);
    for (const id of ids) {
      const { data: p } = await supabaseBrowser().from("products").select("*").eq("id", id).maybeSingle(), i18n = (p as { i18n?: PieceI18n } | null)?.i18n;
      if (!i18n) continue;
      const s = await savePieceTexts(id, { ...i18n, check: [] });
      if (!s.ok) return toast(s.error === "i18n" ? x.old : s.error, "error");
      setRows((rs) => rs.map((y) => (y.id === id ? { ...y, check: false } : y)));
    }
    toast(`${x.done}: ${ids.length}`);
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {tiles.map((t) => (
          <button
            key={t.k}
            type="button"
            onClick={() => (t.k === "drafts" ? setStatus(status === "draft" ? "all" : "draft") : t.k !== "none" && setQuick(quick === t.k ? "none" : t.k))}
            className={cn(
              "flex flex-col justify-between rounded-xl border p-4 text-left transition",
              (t.k === quick && t.k !== "none") || (t.k === "drafts" && status === "draft") ? "border-[#B08D57] bg-[#B08D57]/5" : "border-black/[0.06] bg-white hover:border-black/20 dark:border-white/10 dark:bg-white/[0.03]",
            )}
          >
            <p className="flex items-center gap-2 text-[10px] tracking-[0.12em] text-black/45 uppercase dark:text-white/45">
              {t.label} {t.warn && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />}
            </p>
            <p className="mt-2 font-display text-2xl leading-none md:text-3xl">{t.v}</p>
          </button>
        ))}
      </div>

      {sel.size > 0 ? (
        <div className="sticky top-[calc(var(--admin-top,0px)+0.5rem)] z-20 space-y-2 rounded-xl bg-[#17151A] p-3 text-sm text-white shadow-xl dark:bg-[#2A272E]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 font-medium">{sel.size} {x.selected}</span>
            <select
              disabled={pending}
              value=""
              onChange={(e) => {
                const v = e.target.value;
                if (!v || (v === "sold" && !confirm(x.confirmSold))) return;
                run({ status: v }, (r) => ({ ...r, status: v }));
              }}
              className="h-9 rounded-md bg-white/10 px-2 text-sm"
              aria-label={x.setStatus}
            >
              <option value="">{x.setStatus}</option>
              {["available", "draft", "reserved", "sold"].map((s) => <option key={s} value={s} className="text-black">{d.status[s]}</option>)}
            </select>
            <button type="button" disabled={pending} onClick={() => run({ is_new: true }, (r) => ({ ...r, is_new: true }))} className="rounded-md bg-white/10 px-3 py-1.5 hover:bg-white/20">{x.markNew}</button>
            <button type="button" disabled={pending} onClick={() => run({ is_new: false }, (r) => ({ ...r, is_new: false }))} className="rounded-md bg-white/10 px-3 py-1.5 hover:bg-white/20">{x.unmarkNew}</button>
            <button type="button" onClick={() => { if (!printLabels(rows.filter((r) => sel.has(r.id)), adminLang(loc))) toast(PRINT_TEXT[adminLang(loc)].blocked, "error"); }} className="rounded-md bg-white/10 px-3 py-1.5 hover:bg-white/20">{PRINT_TEXT[adminLang(loc)].labels}</button>
            {ai && <button type="button" disabled={!!tr || pending} onClick={() => void translate()} className="rounded-md bg-white/10 px-3 py-1.5 hover:bg-white/20 disabled:opacity-60">{tr ?? x.tr}</button>}
            {rows.some((r) => sel.has(r.id) && r.check) && <button type="button" disabled={!!tr || pending} onClick={markRead} className="rounded-md bg-white/10 px-3 py-1.5 hover:bg-white/20 disabled:opacity-60">{x.read}</button>}
            <CsvButton label="CSV" filename="pieces-selected.csv" rows={rows.filter((r) => sel.has(r.id)).map((r) => ({ title: r.title, slug: r.slug, status: r.status, category: r.category, size: r.size ?? "", price: String(r.price), sale: r.sale_price != null ? String(r.sale_price) : "", photos: String(r.images.length), venus: r.venus.join(" ") }))} />
            <button type="button" onClick={() => setSel(new Set())} className="ml-auto px-3 py-1.5 text-white/60 hover:text-white">{x.clear}</button>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-2">
            <span className="px-2 text-white/60">{x.sale}</span>
            <div className="flex overflow-hidden rounded-md bg-white/10">
              {[10, 20, 30, 40, 50].map((p) => (
                <button key={p} type="button" onClick={() => setPct(p)} className={cn("px-2.5 py-1.5 font-mono text-xs", pct === p && "bg-[#C6A15B] text-black")}>−{p}%</button>
              ))}
            </div>
            <label className="flex items-center gap-1.5 text-white/60">{x.until}<input type="date" value={until} onChange={(e) => setUntil(e.target.value)} className="h-9 rounded-md bg-white/10 px-2 text-white" /></label>
            <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder={x.label} maxLength={40} className="h-9 w-40 rounded-md bg-white/10 px-2 text-white placeholder:text-white/40" />
            <button
              type="button"
              disabled={pending}
              onClick={() => run({ sale_percent: pct, sale_ends_at: until ? `${until}T23:59:00` : null, sale_label: label }, (r) => ({ ...r, sale_price: Math.round(r.price * (1 - pct / 100)), sale_ends_at: until ? `${until}T23:59:00` : null }))}
              className="rounded-md bg-[#C6A15B] px-3 py-1.5 font-medium text-black"
            >
              {x.apply}
            </button>
            <button type="button" disabled={pending} onClick={() => run({ clear_sale: true }, (r) => ({ ...r, sale_price: null, sale_ends_at: null }))} className="rounded-md bg-white/10 px-3 py-1.5 hover:bg-white/20">{x.endSale}</button>
          </div>
        </div>
      ) : (
        <p className="px-1 text-xs text-black/45 dark:text-white/45">{x.hint}</p>
      )}

      <div className="rounded-xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex flex-col gap-3 border-b border-black/5 p-4 md:flex-row md:items-center md:justify-between dark:border-white/10">
          <div className="flex flex-wrap gap-1">
            {["all", "available", "reserved", "sold", "draft"].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={cn("rounded-full px-3 py-1.5 text-xs transition", status === s ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 hover:bg-black/5 dark:text-white/60")}
              >
                {s === "all" ? d.all : d.status[s]} <span className="opacity-60">{s === "all" ? rows.length : counts[s] ?? 0}</span>
              </button>
            ))}
            {quick !== "none" && (
              <button type="button" onClick={() => setQuick("none")} className="rounded-full bg-[#B08D57]/15 px-3 py-1.5 text-xs text-[#8A6A33]">
                {quick === "sale" ? x.onSale : quick === "photos" ? x.fewPhotos : quick === "nosign" ? x.noSign : quick === "langs" ? x.langs : x.isNew} ×
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <select value={cat} onChange={(e) => setCat(e.target.value)} className={cn(inputClass, "w-40")} aria-label="category">
              <option value="all">{d.all}</option>
              {Object.entries(d.categories).filter(([k]) => rows.some((r) => r.category === k)).map(([k, v]) => <option key={k} value={k}>{v} ({rows.filter((r) => r.category === k).length})</option>)}
            </select>
            <div className="relative flex-1 md:w-64">
              <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/40" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={d.search} className={`${inputClass} pl-9`} />
            </div>
          </div>
        </div>
        {list.length === 0 ? (
          <p className="p-10 text-center text-sm text-black/45">{d.none}</p>
        ) : (
          <div className="overflow-x-auto hov-noscrollbar">
            <table className="w-full text-sm md:min-w-[760px]">
              <thead>
                <tr>
                  <th className="w-10 py-2 pl-4 text-left"><input type="checkbox" aria-label="all" checked={allOn} onChange={() => setSel(allOn ? new Set() : new Set(list.map((r) => r.id)))} className="h-4 w-4 accent-[#B08D57]" /></th>
                  <th className="py-2 text-left text-xs font-normal text-black/45 md:hidden dark:text-white/45" colSpan={6}>{HEADS.all[hl]}</th>
                  {(["piece", "venus", "status", "price"] as const).map((k) => <th key={k} scope="col" colSpan={k === "piece" ? 2 : 1} className={cn("hidden py-2 text-[11px] font-medium tracking-[0.08em] text-black/45 uppercase md:table-cell dark:text-white/45", k === "price" ? "text-right" : "text-left")}>{HEADS[k][hl]}</th>)}
                  <th className="hidden md:table-cell" />
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/10">
                {list.map((r) => {
                  const sale = onSale(r);
                  return (
                    <tr key={r.id} className={cn("group relative transition hover:bg-black/[0.02] dark:hover:bg-white/[0.03]", sel.has(r.id) && "bg-[#B08D57]/[0.06]")}>
                      <td className="pl-4"><input type="checkbox" aria-label={r.title} checked={sel.has(r.id)} onChange={() => toggle(r.id)} className="relative z-10 h-4 w-4 accent-[#B08D57]" /></td>
                      <td className="w-16 py-3">
                        <div className="relative h-14 w-11 overflow-hidden rounded bg-[#0C0B0D]">
                          {r.images[0] && <Image src={r.images[0]} alt="" fill sizes="44px" className="object-cover" />}
                          <span className={cn("absolute right-0 bottom-0 rounded-tl px-1 font-mono text-[9px] text-white", r.images.length <= 1 ? "bg-amber-600" : "bg-black/60")}>{r.images.length}</span>
                        </div>
                      </td>
                      <td className="min-w-0 py-3 pl-3 md:pl-0">
                        <Link href={`/admin/products/${r.id}`} className="font-medium after:absolute after:inset-0 hover:text-[#B08D57]">{r.title}</Link>
                        <p className="text-xs text-black/45 dark:text-white/45">{[r.era, d.categories[r.category] ?? r.category, r.size].filter(Boolean).join(" · ")}{r.missing?.length ? <span className="ml-2 font-mono text-[11px] text-red-600 uppercase dark:text-red-300" title={x.langs}>− {r.missing.join(" ")}</span> : r.check ? <span className="ml-2 text-[11px] text-amber-700 dark:text-amber-300">{x.toRead}</span> : null}</p>
                        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 md:hidden">
                          <StatusBadge status={r.status} label={d.status[r.status] ?? r.status} />
                          <span className={cn("font-mono text-[13px]", sale && "font-semibold text-[#6E2340] dark:text-[#E3B8C9]")}>{Number(sale ? r.sale_price : r.price).toLocaleString("pl-PL")} zł</span>
                          {!r.venus.length && <span className="text-xs text-amber-600">♀ —</span>}
                        </p>
                      </td>
                      <td className="hidden py-3 md:table-cell">
                        <span className="flex gap-1 text-[#B08D57]">
                          {r.venus.length ? r.venus.slice(0, 3).map((s) => <Icon key={s} name={ZODIAC_ICONS[s as Sign] ?? "star"} className="h-4 w-4" />) : <span className="text-xs text-amber-600">—</span>}
                        </span>
                      </td>
                      <td className="hidden py-3 md:table-cell">
                        <StatusBadge status={r.status} label={d.status[r.status] ?? r.status} />
                        {r.is_new && <span className="ml-2 text-[10px] tracking-wider text-[#B08D57] uppercase">new</span>}
                      </td>
                      <td className="hidden py-3 text-right font-mono md:table-cell">
                        {sale ? (
                          <>
                            <span className="font-semibold text-[#6E2340] dark:text-[#E3B8C9]">{Number(r.sale_price).toLocaleString("pl-PL")} zł</span>
                            <span className="block text-[11px] text-black/40 line-through">{Number(r.price).toLocaleString("pl-PL")} zł</span>
                          </>
                        ) : (
                          <>{Number(r.price).toLocaleString("pl-PL")} zł</>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-right">
                        <Link href={`/admin/products/${r.id}`} className="inline-flex h-10 w-10 items-center justify-center rounded-md text-black/50 md:h-8 md:w-8 hover:bg-black/5 hover:text-black dark:text-white/50">
                          <Icon name="edit" className="h-4 w-4" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
