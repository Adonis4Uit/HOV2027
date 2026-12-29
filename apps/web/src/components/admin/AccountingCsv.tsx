"use client";
// Idea 8 of the dashboard (22/12): one file with everything that was paid in a month (orders, readings, reports, HOV APP) for the accountant.
// Read with the rights of who is signed in; semicolons and a BOM so that Excel and Google Sheets open it well in Poland and Italy.
// Test orders are left out. PLN = the amount at the rate saved with the order, or today's rate of the house when it has none.
import type { StyleKind } from "@/lib/arc-cfg";
import { STYLE_NAMES } from "./style-names";
import { useLocale } from "next-intl";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnGhost, inputClass } from "./ui";
import { cn } from "@/lib/cn";

const L = {
  pl: { title: "Plik dla księgowości", get: "Pobierz CSV", none: "Brak płatności w tym miesiącu.", all: "Cały rok", month: "Miesiąc", kinds: { order: "Zamówienie", reading: "Czytanie", report: "Raport", app: "Aplikacja HOV", book: "Moja książka", style: "Styl i Matryca" }, cols: ["Data", "Rodzaj", "Numer", "Klient", "E-mail", "Kraj", "Opis", "Status", "Płatność", "Waluta", "Kwota", "Kurs", "Kwota PLN"] },
  en: { title: "File for the accountant", get: "Download CSV", none: "No payments in this month.", all: "Whole year", month: "Month", kinds: { order: "Order", reading: "Reading", report: "Report", app: "HOV APP", book: "My book", style: "Style and Matrix" }, cols: ["Date", "Kind", "Number", "Client", "E-mail", "Country", "Description", "Status", "Payment", "Currency", "Amount", "Rate", "Amount PLN"] },
  it: { title: "File per la contabilità", get: "Scarica CSV", none: "Nessun pagamento in questo mese.", all: "Tutto l'anno", month: "Mese", kinds: { order: "Ordine", reading: "Lettura", report: "Report", app: "HOV APP", book: "Il mio libro", style: "Stile e Matrice" }, cols: ["Data", "Tipo", "Numero", "Cliente", "E-mail", "Paese", "Descrizione", "Stato", "Pagamento", "Valuta", "Importo", "Cambio", "Importo PLN"] },
} as const;
type Row = { at: string; kind: keyof (typeof L)["it"]["kinds"]; number: string; name: string; email: string; country: string; text: string; status: string; method: string; cur: string; amount: number; rate: number; /** The PLN amount already saved with the payment. */ pln?: number };

export function AccountingCsv({ eurRate }: { eurRate: number }) {
  const loc = useLocale();
  const t = L[(loc in L ? loc : "en") as keyof typeof L];
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [which, setWhich] = useState("");
  const now = new Date();
  const months = Array.from({ length: 13 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - i, 1));
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const years = [...new Set(months.map((d) => d.getFullYear()))];

  const run = async () => {
    const w = which || key(months[0]!), [y, m] = w.split("-").map(Number) as [number, number | undefined];
    // Months of the visitor's own clock (Warsaw for the house).
    const from = new Date(y, m ? m - 1 : 0, 1).toISOString(), to = new Date(m ? y : y + 1, m ? m : 0, 1).toISOString();
    setBusy(true);
    const db = supabaseBrowser(), done = ["paid", "shipped", "delivered", "refunded"];
    const [o, r, g, a, k, sty] = await Promise.all([
      db.from("orders").select("number, email, status, currency, total, fx_rate, created_at, shipping_address, is_test, order_items(title)").in("status", done).gte("created_at", from).lt("created_at", to).limit(5000),
      db.from("readings").select("number, contact_email, kind, status, currency, price, fx_rate, created_at, is_test").in("status", done).gte("created_at", from).lt("created_at", to).limit(5000),
      db.from("gen_orders").select("number, email, product, title, status, method, currency, price, paid_at, is_test, invoice").in("method", ["transfer", "blik"]).not("paid_at", "is", null).gte("paid_at", from).lt("paid_at", to).limit(5000),
      db.from("app_orders").select("id, email, kind, credits, status, method, currency, amount, amount_pln, fx_rate, paid_at, is_test").eq("status", "paid").gte("paid_at", from).lt("paid_at", to).limit(5000),
      // The books sold («My book»); a book given as a present costs nothing and stays out.
      db.from("book_orders" as "gen_orders").select("number, email, status, method, currency, price, paid_at, is_test").in("method", ["transfer", "blik"]).not("paid_at", "is", null).gte("paid_at", from).lt("paid_at", to).limit(5000),
      // The Matrix pack and the consultations of style (N103).
      db.from("style_orders" as "gen_orders").select("number, email, kind, status, method, currency, price, paid_at, is_test" as "number, email, status, method, currency, price, paid_at, is_test").in("method", ["transfer", "blik"]).not("paid_at", "is", null).gte("paid_at", from).lt("paid_at", to).limit(5000),
    ]);
    setBusy(false);
    const bad = [o, r, g, a, k, sty].find((x) => x.error);
    if (bad) return toast(bad.error!.message, "error");
    const rows: Row[] = [
      ...(o.data ?? []).filter((x) => !x.is_test).map((x): Row => { const ad = (x.shipping_address ?? {}) as Record<string, string>; return { at: x.created_at, kind: "order", number: String(x.number), name: ad.name ?? "", email: x.email ?? "", country: ad.country ?? "", text: ((x.order_items ?? []) as { title: string }[]).map((i) => i.title).join(", "), status: x.status, method: "", cur: x.currency, amount: Number(x.total), rate: Number(x.fx_rate) || 0 }; }),
      ...(r.data ?? []).filter((x) => !x.is_test).map((x): Row => ({ at: x.created_at, kind: "reading", number: String(x.number), name: "", email: x.contact_email ?? "", country: "", text: x.kind, status: x.status, method: "", cur: x.currency, amount: Number(x.price), rate: Number(x.fx_rate) || 0 })),
      ...(g.data ?? []).filter((x) => !x.is_test).map((x): Row => { const iv = (x.invoice ?? {}) as Record<string, string>; return { at: x.paid_at as string, kind: "report", number: String(x.number), name: iv.name ?? "", email: x.email ?? "", country: "", text: [x.title || x.product, iv.tax].filter(Boolean).join(" · "), status: x.status === "refunded" ? "refunded" : "paid", method: x.method ?? "", cur: x.currency, amount: Number(x.price), rate: 0 }; }),
      ...(a.data ?? []).filter((x) => !x.is_test).map((x): Row => ({ at: x.paid_at as string, kind: "app", number: String(x.id), name: "", email: x.email ?? "", country: "", text: x.kind === "credits" ? `${x.credits} Venus Point` : x.kind, status: x.status, method: x.method ?? "", cur: x.currency ?? "PLN", amount: Number(x.amount ?? x.amount_pln), rate: Number(x.fx_rate) || 0, pln: Number(x.amount_pln) || undefined })),
      ...(k.data ?? []).filter((x) => !x.is_test && Number(x.price) > 0).map((x): Row => ({ at: x.paid_at as string, kind: "book", number: String(x.number), name: "", email: x.email ?? "", country: "", text: t.kinds.book, status: x.status === "refunded" ? "refunded" : "paid", method: x.method ?? "", cur: x.currency, amount: Number(x.price), rate: 0 })),
      ...(sty.data ?? []).filter((x) => !x.is_test && Number(x.price) > 0).map((x): Row => ({ at: x.paid_at as string, kind: "style", number: `STYLE-${x.number}`, name: "", email: x.email ?? "", country: "", text: STYLE_NAMES[(x as unknown as { kind: StyleKind }).kind][(loc in L ? loc : "en") as keyof typeof L], status: x.status === "refunded" ? "refunded" : "paid", method: x.method ?? "", cur: x.currency, amount: Number(x.price), rate: 0 })),
    ].sort((p, q) => p.at.localeCompare(q.at));
    if (!rows.length) return toast(t.none, "error");
    const n = (v: number, k = 2) => v.toFixed(k).replace(".", ",");
    // A cell that starts like a formula gets an apostrophe: a client's name can never run in the accountant's sheet.
    const esc = (v: string) => `"${(/^[=+\-@\t]/.test(v) && !/^-?[\d,]+$/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
    const lines = rows.map((x) => { const eur = x.cur === "EUR", rate = eur ? x.rate || eurRate : 1, sign = x.status === "refunded" ? 0 : 1; return [new Date(x.at).toLocaleDateString("sv-SE"), t.kinds[x.kind], x.number, x.name, x.email, x.country, x.text, x.status, x.method, x.cur, n(x.amount), eur ? n(rate, 4) : "", n((x.pln ?? x.amount * rate) * sign)].map(esc).join(";"); });
    const url = URL.createObjectURL(new Blob(["\uFEFF" + [t.cols.map(esc).join(";"), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" }));
    Object.assign(document.createElement("a"), { href: url, download: `house-of-venus-${w}.csv` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-black/[0.06] bg-white p-3 pl-4 dark:border-white/10 dark:bg-white/[0.03]">
      <span className="mr-auto text-sm">{t.title}</span>
      <select aria-label={t.month} value={which || key(months[0]!)} onChange={(e) => setWhich(e.target.value)} className={cn(inputClass, "w-auto")}>
        {months.map((d) => <option key={key(d)} value={key(d)}>{d.toLocaleDateString(loc, { month: "long", year: "numeric" })}</option>)}
        {years.map((y) => <option key={y} value={String(y)}>{t.all} {y}</option>)}
      </select>
      <button type="button" disabled={busy} onClick={() => void run()} className={btnGhost}>{t.get}</button>
    </div>
  );
}
