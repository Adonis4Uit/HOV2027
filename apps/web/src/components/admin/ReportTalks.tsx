"use client";
// Admin › AI › HOV reports › Questions and explanations (owner, 24/12/2026): the diary of everything readers asked about their reports. For each one: who, which
// report and part, the words, the answer, the models tried, time, tokens, cost, Venus Points, what was sent and the raw answer. Source: gen_events, steps «explain» and «ask».
import { useCallback, useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnGhost, Card, inputClass } from "./ui";

type L = "pl" | "en" | "it";
type Ev = { id: number; at: string; order_id: string; job: string | null; level: string; step: string; model: string | null; ms: number | null; msg: string | null; detail: Record<string, unknown> | null };
type Order = { id: string; number: number; title: string | null; product: string; email: string | null; lang: string; is_test: boolean | null };
type Talk = { ev: Ev; order: Order | null; tries: Ev[] };
const T = {
  lead: { pl: "Wszystko, o co czytelniczki prosiły w swoich raportach: «Wyjaśnij prosto» i pytania. Pełny zapis techniczny.", en: "Everything readers asked inside their reports: «Explain it simply» and the questions. The whole technical record.", it: "Tutto quello che è stato chiesto dentro i report: «Spiegamelo semplice» e le domande. Con la registrazione tecnica completa." },
  all: { pl: "Wszystko", en: "All", it: "Tutto" }, explain: { pl: "Wyjaśnij prosto", en: "Explain it simply", it: "Spiegamelo semplice" }, ask: { pl: "Pytanie", en: "Question", it: "Domanda" },
  ok: { pl: "Odpowiedź gotowa", en: "Answered", it: "Risposta data" }, error: { pl: "Bez odpowiedzi", en: "No answer", it: "Senza risposta" }, kind: { pl: "Rodzaj", en: "Kind", it: "Tipo" }, out: { pl: "Wynik", en: "Result", it: "Esito" }, period: { pl: "Kiedy", en: "When", it: "Quando" }, d1: { pl: "24 godziny", en: "24 hours", it: "24 ore" }, d7: { pl: "7 dni", en: "7 days", it: "7 giorni" }, d30: { pl: "30 dni", en: "30 days", it: "30 giorni" },
  search: { pl: "Szukaj: słowa, e-mail, numer raportu, model…", en: "Search: words, email, report number, model…", it: "Cerca: parole, email, numero del report, modello…" },
  sTot: { pl: "Zapytań", en: "Requests", it: "Richieste" }, sBad: { pl: "Bez odpowiedzi", en: "Without an answer", it: "Senza risposta" }, sMs: { pl: "Średni czas", en: "Average time", it: "Tempo medio" }, sTok: { pl: "Tokenów razem", en: "Tokens in all", it: "Token in tutto" },
  report: { pl: "Raport", en: "Report", it: "Report" }, open: { pl: "Otwórz raport i jego dziennik", en: "Open the report and its diary", it: "Apri il report e il suo registro" }, more: { pl: "Szczegóły", en: "Details", it: "Dettagli" }, less: { pl: "Zwiń", en: "Fold", it: "Chiudi" },
  part: { pl: "Część raportu", en: "Part of the report", it: "Parte del report" }, answer: { pl: "Odpowiedź", en: "Answer", it: "Risposta" }, tech: { pl: "Dane techniczne", en: "Technical data", it: "Dati tecnici" }, tries: { pl: "Nieudane próby wcześniej", en: "Attempts that failed before", it: "Tentativi falliti prima" }, sys: { pl: "Instrukcja wysłana do modelu", en: "Instruction sent to the model", it: "Istruzione inviata al modello" }, raw: { pl: "Surowa odpowiedź", en: "Raw answer", it: "Risposta grezza" },
  asked: { pl: "Model wywołany", en: "Model called", it: "Modello chiamato" }, real: { pl: "Model, który odpowiedział", en: "Model that answered", it: "Modello che ha risposto" }, prov: { pl: "Usługa", en: "Service", it: "Servizio" }, bill: { pl: "Rozliczenie", en: "Billing", it: "Tipo di costo" }, time: { pl: "Czas", en: "Time", it: "Tempo" }, tok: { pl: "Tokeny wej. / wyj.", en: "Tokens in / out", it: "Token entrata / uscita" }, cost: { pl: "Koszt", en: "Cost", it: "Costo" }, vp: { pl: "Venus Pointy", en: "Venus Points", it: "Venus Point" }, note: { pl: "Id zapisu w raporcie", en: "Id of the saved note", it: "Id della nota salvata" }, evid: { pl: "Id zdarzenia", en: "Event id", it: "Id dell'evento" }, who: { pl: "Kto", en: "Who", it: "Chi" }, team: { pl: "zespół", en: "team", it: "team" },
  billing: { pl: { free: "darmowy", sub: "abonament", paid: "płatny" }, en: { free: "free", sub: "subscription", paid: "paid" }, it: { free: "gratis", sub: "abbonamento", paid: "a consumo" } },
  copy: { pl: "Kopiuj zapis", en: "Copy the record", it: "Copia la registrazione" }, copied: { pl: "Skopiowano", en: "Copied", it: "Copiato" }, csv: { pl: "Pobierz CSV", en: "Download CSV", it: "Scarica CSV" }, reload: { pl: "Odśwież", en: "Refresh", it: "Aggiorna" },
  none: { pl: "Nic w tym okresie z tymi filtrami.", en: "Nothing in this period with these filters.", it: "Niente in questo periodo con questi filtri." }, erased: { pl: "Klientka usunęła treść: zostały tylko liczby.", en: "The client deleted the words: only the numbers are left.", it: "La cliente ha eliminato il testo: restano solo i numeri." }, older: { pl: "Pokaż więcej", en: "Show more", it: "Mostra altre" }, err: { pl: "Nie udało się wczytać.", en: "Could not load.", it: "Caricamento non riuscito." }, noText: { pl: "Tekst zapisujemy od 24/12.", en: "The words are saved since 24/12.", it: "Il testo si salva dal 24/12." },
} as const;
const str = (x: unknown) => (typeof x === "string" ? x : ""), num = (x: unknown) => (typeof x === "number" ? x : null);
const plain = (x: string) => x.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[̀-ͯ]/g, "");

export function ReportTalks({ L, titles, onOpen }: { L: L; /** Names of the report products. */ titles: Record<string, string>; onOpen: (order: string) => void }) {
  const toast = useToast(), [rows, setRows] = useState<Talk[] | null>(null), [bad, setBad] = useState(false), [open, setOpen] = useState<number | null>(null), [max, setMax] = useState(30);
  const [q, setQ] = useState(""), [kind, setKind] = useState("all"), [out, setOut] = useState("all"), [days, setDays] = useState(30), [prod, setProd] = useState("all");
  const load = useCallback(async () => {
    const sb = supabaseBrowser(); setBad(false);
    let e = sb.from("gen_events").select("*").in("step", ["explain", "ask"]).order("at", { ascending: false }).limit(1000);
    if (days) e = e.gte("at", new Date(Date.now() - days * 864e5).toISOString());
    const { data, error } = await e;
    if (error) { setBad(true); return setRows([]); }
    const evs = (data ?? []) as unknown as Ev[], ids = [...new Set(evs.map((x) => x.order_id).filter(Boolean))], orders = new Map<string, Order>();
    for (let i = 0; i < ids.length; i += 100) { const { data: o } = await sb.from("gen_orders").select("id, number, title, product, email, lang, is_test").in("id", ids.slice(i, i + 100)); for (const x of (o ?? []) as unknown as Order[]) orders.set(x.id, x); }
    // The attempts that failed belong to the request that followed them: same report, same note or same few minutes.
    const same = (a: Ev, b: Ev) => a.order_id === b.order_id && a.step === b.step && (a.step === "ask" ? a.detail?.note === b.detail?.note : Math.abs(Date.parse(a.at) - Date.parse(b.at)) < 240_000);
    const ends = evs.filter((x) => x.level !== "warn"), tries = evs.filter((x) => x.level === "warn"), used = new Set<number>();
    const list: Talk[] = ends.map((ev) => { const mine = tries.filter((t) => !used.has(t.id) && same(t, ev) && t.at <= ev.at); mine.forEach((t) => used.add(t.id)); return { ev, order: orders.get(ev.order_id) ?? null, tries: mine.reverse() }; });
    // Attempts without an end: the page was closed or the function stopped.
    for (const t of tries) if (!used.has(t.id)) { const mine = tries.filter((x) => !used.has(x.id) && same(x, t)); mine.forEach((x) => used.add(x.id)); list.push({ ev: { ...t, level: "error" }, order: orders.get(t.order_id) ?? null, tries: mine.reverse() }); }
    setRows(list.sort((a, b) => b.ev.at.localeCompare(a.ev.at)));
  }, [days]);
  useEffect(() => { setRows(null); void load(); }, [load]);
  const list = useMemo(() => (rows ?? []).filter((x) => {
    if ((kind !== "all" && x.ev.step !== kind) || (out !== "all" && (x.ev.level === "ok") !== (out === "ok")) || (prod !== "all" && x.order?.product !== prod)) return false;
    const w = plain(q).split(/\s+/).filter(Boolean); if (!w.length) return true;
    const d = x.ev.detail ?? {}, hay = plain([str(d.question), str(d.part), str(d.answer), x.order?.email, x.order?.title, `#${x.order?.number}`, x.ev.model, x.ev.msg, str(d.provider)].join(" "));
    return w.every((y) => hay.includes(y));
  }), [rows, kind, out, prod, q]);
  const okd = list.filter((x) => x.ev.level === "ok"), ms = okd.map((x) => x.ev.ms ?? 0).filter(Boolean), tok = list.reduce((a, x) => a + (num(x.ev.detail?.tokensIn) ?? 0) + (num(x.ev.detail?.tokensOut) ?? 0), 0);
  const secs = (n: number | null) => (n ? `${(n / 1000).toFixed(1)} s` : "—"), when = (d: string) => new Date(d).toLocaleString(L, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const bill = (b: string) => (T.billing[L] as Record<string, string>)[b] ?? b ?? "—";
  const csv = () => {
    const cell = (x: unknown) => { const s = String(x ?? ""); return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
    const lines = [["at", "kind", "result", "report", "product", "email", "question", "part", "answer", "model", "provider", "billing", "ms", "tokens_in", "tokens_out", "venus_points", "failed_attempts", "note_id", "event_id"], ...list.map(({ ev, order, tries }) => { const d = ev.detail ?? {}; return [ev.at, ev.step, ev.level, order?.number, order?.product, order?.email, d.question, d.part, d.answer, ev.model, d.provider, d.billing, ev.ms, d.tokensIn, d.tokensOut, d.credits, tries.length, d.note, ev.id]; })];
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + lines.map((l) => l.map(cell).join(";")).join("\r\n")], { type: "text/csv" })); a.download = "house-of-venus-report-questions.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const sel = (v: string, set: (x: string) => void, label: string, o: [string, string][]) => <label className="block min-w-0 text-sm"><span className="mb-1.5 block text-black/65 dark:text-white/65">{label}</span><select value={v} onChange={(e) => { set(e.target.value); setMax(30); }} className={inputClass}>{o.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>;
  const long = (label: string, text: string, mono = false) => text && <details className="rounded-lg border border-black/10 dark:border-white/10"><summary className="min-h-11 cursor-pointer px-3 py-2.5 text-sm">{label} <span className="opacity-55">· {text.length.toLocaleString(L)}</span></summary><p className={cn("max-h-96 overflow-auto border-t border-black/5 p-3 whitespace-pre-wrap dark:border-white/10", mono ? "font-mono text-[12.5px] leading-relaxed" : "text-[14px] leading-relaxed")}>{text}</p></details>;

  return (
    <Card>
      <p className="max-w-3xl text-sm leading-relaxed text-black/70 dark:text-white/70">{T.lead[L]}</p>
      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{([[T.sTot[L], rows ? list.length : "…"], [T.sBad[L], rows ? list.length - okd.length : "…"], [T.sMs[L], ms.length ? secs(ms.reduce((a, b) => a + b, 0) / ms.length) : "—"], [T.sTok[L], tok ? tok.toLocaleString(L) : "—"]] as const).map(([k, v]) => <div key={k} className="rounded-xl border border-black/[0.07] p-3 dark:border-white/10"><dd className="font-display text-2xl leading-none">{v}</dd><dt className="mt-1.5 text-[13px] text-black/65 dark:text-white/65">{k}</dt></div>)}</dl>
      <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setMax(30); }} placeholder={T.search[L]} aria-label={T.search[L]} className={cn(inputClass, "mt-5 h-11 text-base")} />
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {sel(kind, setKind, T.kind[L], [["all", T.all[L]], ["explain", T.explain[L]], ["ask", T.ask[L]]])}
        {sel(out, setOut, T.out[L], [["all", T.all[L]], ["ok", T.ok[L]], ["error", T.error[L]]])}
        {sel(String(days), (x) => setDays(Number(x)), T.period[L], [["1", T.d1[L]], ["7", T.d7[L]], ["30", T.d30[L]], ["0", T.all[L]]])}
        {sel(prod, setProd, T.report[L], [["all", T.all[L]], ...[...new Set((rows ?? []).map((x) => x.order?.product).filter((x): x is string => !!x))].map((k) => [k, titles[k] ?? k] as [string, string])])}
      </div>
      <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => void load()} className={btnGhost}>{T.reload[L]}</button>{list.length > 0 && <button type="button" onClick={csv} className={btnGhost}>{T.csv[L]}</button>}</div>
      {!rows ? <div className="mt-6 h-40 animate-pulse rounded-xl bg-black/[0.04] dark:bg-white/[0.05]" aria-busy /> : !list.length ? <p className="mt-6 text-sm">{bad ? T.err[L] : T.none[L]}</p> : (
        <ul className="mt-6 divide-y divide-black/[0.07] border-y border-black/[0.07] dark:divide-white/10 dark:border-white/10">
          {list.slice(0, max).map(({ ev, order, tries }) => {
            const d = ev.detail ?? {}, on = open === ev.id, good = ev.level === "ok", words = str(d.question) || str(d.part);
            return (
              <li key={ev.id} className="py-4">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-black/65 dark:text-white/65"><span className={cn("rounded-full px-2 py-0.5", good ? "bg-emerald-600/10 text-emerald-800 dark:text-emerald-300" : "bg-red-600/10 text-red-800 dark:text-red-300")}>{good ? T.ok[L] : T.error[L]}</span><span>{ev.step === "ask" ? T.ask[L] : T.explain[L]}</span><span>{when(ev.at)}</span><span className="break-all">{order?.email}{order?.is_test ? " · test" : ""}</span></p>
                <p className={cn("mt-1.5 text-[15px] leading-relaxed", !on && "line-clamp-2")}>{words || (d.erased ? T.erased[L] : (ev.msg ?? T.noText[L]))}</p>
                <p className="mt-1 text-[13px] text-black/60 dark:text-white/60">{order ? `#${order.number} · ${order.title ?? titles[order.product] ?? order.product}` : ""} · {ev.model ?? "—"} · {secs(ev.ms)}</p>
                <div className="mt-1 flex flex-wrap gap-x-5"><button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : ev.id)} className="min-h-11 text-sm underline underline-offset-4">{on ? T.less[L] : T.more[L]}</button>{order && <button type="button" onClick={() => onOpen(order.id)} className="min-h-11 text-sm text-[#7A5C2C] underline underline-offset-4 dark:text-[#C6A15B]">{T.open[L]}</button>}</div>
                {on && (
                  <div className="mt-2 space-y-3">
                    {str(d.question) && long(T.part[L], str(d.part))}
                    {str(d.answer) ? <div className="rounded-lg bg-black/[0.03] p-3 dark:bg-white/[0.05]"><p className="text-[13px] text-black/60 dark:text-white/60">{T.answer[L]}</p><p className="mt-1 text-[15px] leading-relaxed whitespace-pre-wrap">{str(d.answer)}</p></div> : !good && <p className="text-sm text-red-800 dark:text-red-300">{ev.msg}</p>}
                    <dl className="grid grid-cols-1 gap-x-6 text-[14px] sm:grid-cols-2">{([[T.who[L], `${order?.email ?? "—"}`], [T.asked[L], str(d.asked) || ev.model || "—"], [T.real[L], ev.model ?? "—"], [T.prov[L], str(d.provider) || "—"], [T.bill[L], bill(str(d.billing))], [T.time[L], secs(ev.ms)], [T.tok[L], `${num(d.tokensIn) ?? "?"} / ${num(d.tokensOut) ?? "?"}`], [T.cost[L], num(d.cost) != null ? `$${num(d.cost)!.toFixed(4)}` : "—"], [T.vp[L], String(num(d.credits) ?? 0) + (num(d.refunded) ? ` (−${num(d.refunded)})` : "")], [T.note[L], str(d.note) || "—"], [T.evid[L], String(ev.id)]] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-black/[0.06] py-2 dark:border-white/10"><dt className="text-black/60 dark:text-white/60">{k}</dt><dd className="min-w-0 text-right break-all">{v}</dd></div>)}</dl>
                    {tries.length > 0 && <div><p className="text-[13px] text-black/60 dark:text-white/60">{T.tries[L]}</p><ul className="mt-1 text-[14px]">{tries.map((t) => <li key={t.id} className="py-1">{t.model ?? "—"} · {secs(t.ms)} · <span className="text-red-800 dark:text-red-300">{t.msg}</span></li>)}</ul></div>}
                    {long(T.sys[L], str(d.system), true)}
                    {long(T.raw[L], str(d.raw), true)}
                    <button type="button" onClick={() => { void navigator.clipboard?.writeText(JSON.stringify({ event: ev, report: order, attempts: tries }, null, 2)); toast(T.copied[L]); }} className={btnGhost}>{T.copy[L]}</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {list.length > max && <p className="mt-4 text-center"><button type="button" onClick={() => setMax((m) => m + 30)} className={btnGhost}>{T.older[L]} ({list.length - max})</button></p>}
    </Card>
  );
}
