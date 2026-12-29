"use client";
// Admin › Statistics: the report of the month as a PDF (idea E30). The rows are read with the rights of who is signed in; the text is made by lib/month-report.ts.
import type { StyleKind } from "@/lib/arc-cfg";
import { STYLE_NAMES } from "./style-names";
import { useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { Markdown } from "@/lib/markdown";
import { type MonthData, monthKey, monthRange, type MonthReport as Made, monthReport, type Sale } from "@/lib/month-report";
import { downloadPdf } from "@/lib/pdf/download";
import { supabaseBrowser } from "@/lib/supabase/client";
import { l, soft, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

const T = {
  title: l("Raport miesiąca", "Report of the month", "Resoconto del mese"), lead: l("Sprzedaż, czytania, koszty, odwiedziny i trzy wskazówki, porównane z poprzednim miesiącem.", "Sales, readings, costs, visits and three tips, compared with the month before.", "Vendite, letture, costi, visite e tre consigli, confrontati con il mese prima."),
  book: l("Moja książka", "My book", "Il mio libro"), bookGift: l("Moja książka na prezent", "My book, a gift", "Il mio libro, in regalo"), month: l("Miesiąc", "Month", "Mese"), now: l("trwa", "still running", "in corso"), test: l("Licz też zamówienia próbne", "Count the test orders too", "Conta anche gli ordini di prova"),
  read: l("Przeczytaj tutaj", "Read it here", "Leggi qui"), hide: l("Ukryj", "Hide", "Nascondi"), pdf: l("Pobierz PDF", "Download the PDF", "Scarica il PDF"), wait: l("Liczę…", "Counting…", "Faccio i conti…"),
};
type Res = { data: unknown; error: { message: string } | null; count?: number | null };

export function MonthReport({ eur, usd, subs, reports, readings }: { eur: number; usd: number; subs: { name: string; usd: number }[]; reports: Record<string, string>; readings: Record<string, string> }) {
  const L = useL(), toast = useToast(), ready = useSyncExternalStore(() => () => {}, () => true, () => false), [pick, setPick] = useState(""), [test, setTest] = useState(false), [busy, setBusy] = useState(false), [made, setMade] = useState<{ k: string; r: Made } | null>(null), [open, setOpen] = useState(false);
  // The months are those of this device: the list is drawn only in the browser.
  const now = new Date(), months = ready ? Array.from({ length: 13 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - i, 1)) : [], month = pick || (months[1] ? monthKey(months[1]) : ""), key = `${month}|${test}|${L}`;

  const load = async (): Promise<Made | null> => {
    if (made?.k === key) return made.r;
    setBusy(true);
    try {
      const db = supabaseBrowser(), [from, to] = monthRange(month), prev = new Date(from.getFullYear(), from.getMonth() - 1, 1), A = from.toISOString(), B = to.toISOString(), P = prev.toISOString(), day = (d: Date) => d.toLocaleDateString("sv-SE"), done = ["paid", "shipped", "delivered", "refunded"], last = new Date(+to - 1);
      const stats = async () => { const out: MonthData["stats"] = []; for (let i = 0; i < 40000; i += 1000) { const { data, error } = await db.from("site_stats").select("day, kind, key, n").gte("day", day(from)).lte("day", day(last)).order("day").order("kind").order("key").range(i, i + 999); if (error) throw new Error(error.message); out.push(...((data ?? []) as MonthData["stats"])); if ((data?.length ?? 0) < 1000) break; } return out; };
      const [st, o, r, g, a, bk, sy, was, src, pcs, us, deep, ai, wait, fail] = await Promise.all([
        stats(),
        db.from("orders").select("status, currency, total, fx_rate, created_at, is_test, order_items(title, price, product_id)").in("status", done).gte("created_at", P).lt("created_at", B).limit(5000),
        db.from("readings").select("kind, status, currency, price, fx_rate, created_at, is_test").in("status", done).gte("created_at", P).lt("created_at", B).limit(5000),
        db.from("gen_orders").select("product, status, currency, price, paid_at, is_test").in("method", ["transfer", "blik"]).not("paid_at", "is", null).gte("paid_at", P).lt("paid_at", B).limit(5000),
        db.from("app_orders").select("kind, credits, currency, amount, amount_pln, fx_rate, paid_at, is_test").eq("status", "paid").gte("paid_at", P).lt("paid_at", B).limit(5000),
        db.from("book_orders" as never).select("kind, status, currency, price, paid_at, is_test").in("status", ["paid", "refunded"]).not("paid_at", "is", null).gte("paid_at", P).lt("paid_at", B).limit(5000),
        db.from("style_orders" as never).select("kind, status, currency, price, paid_at, is_test").in("status", ["paid", "refunded"]).not("paid_at", "is", null).gte("paid_at", P).lt("paid_at", B).limit(5000),
        db.from("site_stats").select("n").eq("kind", "visit").gte("day", day(prev)).lt("day", day(from)).limit(1000),
        db.from("piece_sources" as never).select("product_id, cost, currency").limit(5000), db.from("products").select("slug, title, status, created_at").limit(3000),
        db.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", A).lt("created_at", B), db.from("app_deep_readings").select("id", { count: "exact", head: true }).gte("created_at", A).lt("created_at", B),
        db.from("vision_calls").select("cost_usd", { count: "exact" }).gte("at", A).lt("at", B).gt("cost_usd", 0).limit(5000),
        db.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending").eq("is_test", test).gte("created_at", A).lt("created_at", B), db.from("gen_orders").select("id", { count: "exact", head: true }).in("status", ["retry", "failed"]).is("resolved_at", null).gte("created_at", A).lt("created_at", B),
      ]) as unknown as [MonthData["stats"], ...Res[]];
      const bad = [o, r, g, a, was, pcs].find((x) => x!.error); if (bad) throw new Error(bad.error!.message);
      const { count: calls } = await db.from("vision_calls").select("id", { count: "exact", head: true }).gte("at", A).lt("at", B);
      const cost = new Map(((src!.data ?? []) as { product_id: string; cost: number | null; currency: string }[]).filter((x) => x.cost != null).map((x) => [x.product_id, Number(x.cost) * (x.currency === "EUR" ? eur : 1)]));
      type Row = { at: string } & Sale; const rate = (x: { currency: string; fx_rate?: unknown }) => (x.currency === "EUR" ? Number(x.fx_rate) || eur : 1), rows: Row[] = [];
      for (const x of (o!.data ?? []) as { status: string; currency: string; total: number; fx_rate: unknown; created_at: string; is_test: boolean; order_items: { title: string; price: number; product_id: string | null }[] }[]) {
        if (x.is_test && !test) continue;
        // One line for each piece: what was really paid is shared among them.
        const it = x.order_items?.length ? x.order_items : [{ title: "House of Venus", price: 1, product_id: null }], full = it.reduce((s, i) => s + Number(i.price), 0) || it.length;
        for (const i of it) rows.push({ at: x.created_at, kind: "piece", name: i.title, pln: Number(x.total) * rate(x) * ((Number(i.price) || 1) / full), refunded: x.status === "refunded", cost: i.product_id ? cost.get(i.product_id) ?? null : null });
      }
      for (const x of (r!.data ?? []) as { kind: string; status: string; currency: string; price: number; fx_rate: unknown; created_at: string; is_test: boolean }[]) if (!x.is_test || test) rows.push({ at: x.created_at, kind: "reading", name: readings[x.kind] ?? x.kind, pln: Number(x.price) * rate(x), refunded: x.status === "refunded" });
      for (const x of (g!.data ?? []) as { product: string; status: string; currency: string; price: number; paid_at: string; is_test: boolean }[]) if (!x.is_test || test) rows.push({ at: x.paid_at, kind: "report", name: reports[x.product] || x.product, pln: Number(x.price) * rate(x), refunded: x.status === "refunded" });
      for (const x of (a!.data ?? []) as { kind: string; credits: number; currency: string | null; amount: number | null; amount_pln: number | null; fx_rate: unknown; paid_at: string; is_test: boolean }[]) if (!x.is_test || test) rows.push({ at: x.paid_at, kind: "app", name: x.kind === "credits" ? `${x.credits} Venus Point` : "Premium", pln: Number(x.amount_pln) || Number(x.amount) * rate({ currency: x.currency ?? "PLN", fx_rate: x.fx_rate }), refunded: false });
      // «My book»: counted with the reports; without its table the report still comes out.
      for (const x of (bk!.data ?? []) as { kind: string; status: string; currency: string; price: number; paid_at: string; is_test: boolean }[]) if (!x.is_test || test) rows.push({ at: x.paid_at, kind: "report", name: T[x.kind === "gift" ? "bookGift" : "book"][L], pln: Number(x.price) * rate(x), refunded: x.status === "refunded" });
      for (const x of (sy!.data ?? []) as { kind: StyleKind; status: string; currency: string; price: number; paid_at: string; is_test: boolean }[]) if (!x.is_test || test) rows.push({ at: x.paid_at, kind: "report", name: STYLE_NAMES[x.kind][L], pln: Number(x.price) * rate(x), refunded: x.status === "refunded" });
      const inside = (x: Row) => Date.parse(x.at) >= +from;
      const made = monthReport({
        month, test, sales: rows.filter(inside), before: { sales: rows.filter((x) => !inside(x)), visits: ((was!.data ?? []) as { n: number }[]).reduce((s, x) => s + x.n, 0) }, stats: st,
        pieces: ((pcs!.data ?? []) as { slug: string; title: string; status: string; created_at: string }[]).map((x) => ({ slug: x.slug, title: x.title, status: x.status, at: x.created_at })), users: us!.count ?? 0, deep: deep!.count ?? 0,
        ai: { calls: calls ?? 0, usd: ((ai!.data ?? []) as { cost_usd: number }[]).reduce((s, x) => s + Number(x.cost_usd), 0) }, subs, usd, pending: wait!.count ?? 0, failed: fail!.count ?? 0,
      }, L);
      setMade({ k: key, r: made }); return made;
    } catch (e) { toast(e instanceof Error ? e.message : String(e), "error"); return null; } finally { setBusy(false); }
  };
  const pdf = async () => { const r = await load(); if (r) await downloadPdf({ title: r.title, subtitle: r.subtitle, body: r.body, lang: L, footer: "House of Venus", file: `house-of-venus-${month}` , hero: { facts: r.facts } }); };
  const show = open && made?.k === key ? made.r : null;
  return (
    <div id="month" className="mt-6 scroll-mt-24">
      <Card title={T.title[L]}>
        <p className={soft}>{T.lead[L]}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <select aria-label={T.month[L]} value={month} onChange={(e) => setPick(e.target.value)} className={cn(inputClass, "w-full sm:w-64")}>{months.map((d, i) => <option key={monthKey(d)} value={monthKey(d)}>{new Intl.DateTimeFormat(L, { month: "long", year: "numeric" }).format(d)}{i ? "" : ` (${T.now[L]})`}</option>)}</select>
          <button type="button" disabled={busy || !month} onClick={() => void pdf()} className={btnPrimary}>{busy ? T.wait[L] : T.pdf[L]}</button>
          <button type="button" disabled={busy || !month} aria-expanded={!!show} onClick={() => { if (show) setOpen(false); else void load().then((r) => setOpen(!!r)); }} className={btnGhost}>{T[show ? "hide" : "read"][L]}</button>
          <label className="flex min-h-11 items-center gap-2 text-[15px]"><input type="checkbox" checked={test} onChange={(e) => setTest(e.target.checked)} className="h-5 w-5 shrink-0 accent-[#B08D57]" />{T.test[L]}</label>
        </div>
        {show && <div className="mt-6 max-w-3xl border-t border-black/10 pt-5 dark:border-white/15"><p className="font-display text-2xl first-letter:uppercase">{show.subtitle}</p><dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">{show.facts.map(([a, b]) => <div key={a}><dt className="text-[14px] text-black/65 dark:text-white/65">{a}</dt><dd className="font-display text-2xl tabular-nums">{b}</dd></div>)}</dl><div className="mt-4"><Markdown source={show.body} /></div></div>}
      </Card>
    </div>
  );
}
