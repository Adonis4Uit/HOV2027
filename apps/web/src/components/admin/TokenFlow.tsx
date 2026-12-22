"use client";
// Info of a report › Tokens, step by step: every call to every model, from the first token asked to the text that was kept.
import { cn } from "@/lib/cn";

type L = "pl" | "en" | "it";
type Ev = { id: number; at: string; step: string; model: string | null; ms: number | null; msg: string | null; detail: Record<string, unknown> | null };
type Pass = { n: number; why: string; max: number | null; sentEst: number | null; sent: number | null; out: number | null; think: number | null; total: number | null; finish: string | null; chars: number | null; ms: number | null; kept: boolean | null; error: string | null; cost?: number | null };
type Try = { model: string; at: string; res: "ok" | "error" | "running"; passes: Pass[]; old: boolean; cost: number | null; final: number | null };

const X = {
  it: { title: "Token, passo per passo", lead: "Ogni chiamata a ogni modello, nell'ordine in cui è successa. «Token» sono i pezzetti di parola con cui i modelli contano il testo (circa 4 caratteri l'uno).", call: "Chiamata", why: { first: "prima richiesta", room: "richiesto di nuovo con più spazio (li aveva spesi tutti per ragionare)", cut: "richiesto di nuovo perché il testo era tagliato", language: "tradotto di nuovo (lingua mista)" } as Record<string, string>, max: "Massimo permesso", sent: "Inviati (il prompt)", think: "Usati per ragionare", out: "Scritti (risposta)", left: "Non usati", total: "Totale contato dal servizio", chars: "Caratteri", secs: "Secondi", end: "Come è finita", ends: { stop: "completa", length: "TAGLIATA al limite", content_filter: "bloccata dal filtro", error: "errore" } as Record<string, string>, kept: "testo tenuto", thrown: "testo scartato", run: "in corso…", sum: "Riepilogo", s: { asked: "Richiesti in tutto (somma dei massimi)", sent: "Inviati in tutto", think: "Spesi per ragionare", out: "Scritti in tutto", used: "Finiti nel report", lost: "Scritti e scartati", cut: "Tagli", calls: "Chiamate", chars: "Caratteri finali", words: "Parole finali, circa", cost: "Costo", time: "Tempo dei modelli" }, join: "I pezzi tagliati non vengono uniti: il testo si riscrive intero con più spazio, così il filo del discorso non si spezza.", old: "Report scritto prima del 22/12 sera: alcune voci non erano ancora salvate.", est: "stima" },
  en: { title: "Tokens, step by step", lead: "Every call to every model, in the order it happened. «Tokens» are the bits of words models count text with (about 4 characters each).", call: "Call", why: { first: "first request", room: "asked again with more room (it had spent all of them thinking)", cut: "asked again because the text was cut", language: "translated again (mixed language)" } as Record<string, string>, max: "Most allowed", sent: "Sent (the prompt)", think: "Used for thinking", out: "Written (answer)", left: "Not used", total: "Total counted by the service", chars: "Characters", secs: "Seconds", end: "How it ended", ends: { stop: "complete", length: "CUT at the limit", content_filter: "stopped by the filter", error: "error" } as Record<string, string>, kept: "text kept", thrown: "text thrown away", run: "running…", sum: "Summary", s: { asked: "Asked in all (sum of the limits)", sent: "Sent in all", think: "Spent thinking", out: "Written in all", used: "Ended in the report", lost: "Written and thrown away", cut: "Cuts", calls: "Calls", chars: "Final characters", words: "Final words, about", cost: "Cost", time: "Time of the models" }, join: "Cut pieces are not joined: the text is written again whole with more room, so its thread does not break.", old: "Report written before the evening of 22/12: some values were not saved yet.", est: "estimate" },
  pl: { title: "Tokeny krok po kroku", lead: "Każde wywołanie każdego modelu, w kolejności. „Tokeny” to kawałki słów, którymi modele liczą tekst (ok. 4 znaki każdy).", call: "Wywołanie", why: { first: "pierwsza prośba", room: "ponowna prośba z większym limitem (wszystko zużył na rozumowanie)", cut: "ponowna prośba, bo tekst był ucięty", language: "ponowne tłumaczenie (mieszany język)" } as Record<string, string>, max: "Dozwolone maks.", sent: "Wysłane (prompt)", think: "Zużyte na rozumowanie", out: "Napisane (odpowiedź)", left: "Niewykorzystane", total: "Suma według usługi", chars: "Znaki", secs: "Sekundy", end: "Jak się skończyło", ends: { stop: "kompletne", length: "UCIĘTE na limicie", content_filter: "zatrzymane przez filtr", error: "błąd" } as Record<string, string>, kept: "tekst zachowany", thrown: "tekst odrzucony", run: "w toku…", sum: "Podsumowanie", s: { asked: "Zamówione łącznie (suma limitów)", sent: "Wysłane łącznie", think: "Zużyte na rozumowanie", out: "Napisane łącznie", used: "Trafiły do raportu", lost: "Napisane i odrzucone", cut: "Ucięcia", calls: "Wywołania", chars: "Znaki końcowe", words: "Słowa końcowe, ok.", cost: "Koszt", time: "Czas modeli" }, join: "Uciętych fragmentów nie łączymy: tekst pisany jest od nowa w całości z większym limitem, więc wątek się nie urywa.", old: "Raport napisany przed wieczorem 22/12: części wartości jeszcze nie zapisywano.", est: "szac." },
} as const;

const num = (v: unknown) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

function readTries(evs: Ev[]): Try[] {
  const out: Try[] = [];
  let cur: Try | null = null;
  for (const e of evs) {
    const d = e.detail ?? {};
    if (e.step === "try") { cur = { model: e.model ?? "?", at: e.at, res: "running", passes: [], old: true, cost: null, final: null }; (cur as Try & { est?: number | null; max?: number | null }).est = num(d.tokensInEst); (cur as Try & { max?: number | null }).max = num(d.max_tokens); out.push(cur); continue; }
    if (!cur) continue;
    const c = cur as Try & { est?: number | null; max?: number | null };
    if (e.step === "tokens" && d.pass) { c.old = false; c.passes.push(d.pass as Pass); }
    else if (e.step === "cut" && c.old) c.passes.push({ n: 1, why: "first", max: num(d.cutAt) ?? c.max ?? null, sentEst: c.est ?? null, sent: null, out: null, think: null, total: null, finish: "length", chars: null, ms: null, kept: false, error: null });
    else if (e.step === "written") {
      c.res = "ok"; c.cost = num(d.cost); c.final = num(d.final);
      if (Array.isArray(d.passes)) { c.old = false; c.passes = d.passes as Pass[]; }
      else c.passes.push({ n: c.passes.length + 1, why: c.passes.length ? "cut" : "first", max: c.passes.length ? 16000 : c.max ?? null, sentEst: c.est ?? null, sent: num(d.tokensIn), out: num(d.tokensOut), think: null, total: null, finish: String(d.finish ?? "stop"), chars: c.final, ms: e.ms, kept: true, error: null });
      cur = null;
    } else if (e.step === "failed" || e.step === "stopped") {
      c.res = "error";
      if (Array.isArray(d.passes) && d.passes.length) { c.old = false; c.passes = d.passes as Pass[]; }
      else if (c.old) c.passes.push({ n: c.passes.length + 1, why: "first", max: c.max ?? null, sentEst: c.est ?? null, sent: null, out: null, think: null, total: null, finish: "error", chars: null, ms: e.ms, kept: false, error: e.msg });
      cur = null;
    }
  }
  return out;
}

export function TokenFlow({ evs, lang, words }: { evs: Ev[]; lang: L; words?: number | null }) {
  const x = X[lang], tries = readTries(evs), all = tries.flatMap((t) => t.passes);
  if (!all.length) return null;
  const f = (n: number | null | undefined) => (n == null ? "—" : n.toLocaleString());
  const sum = (k: "max" | "sent" | "out" | "think" | "ms") => all.reduce((a, p) => a + ((k === "sent" ? p.sent ?? p.sentEst : p[k]) ?? 0), 0);
  const used = all.filter((p) => p.kept).reduce((a, p) => a + (p.out ?? 0), 0), ok = [...tries].reverse().find((t) => t.res === "ok");
  const facts: [string, string][] = [
    [x.s.calls, String(all.length)], [x.s.asked, f(sum("max"))], [x.s.sent, f(sum("sent"))], [x.s.think, sum("think") ? f(sum("think")) : "—"], [x.s.out, f(sum("out"))], [x.s.used, f(used)], [x.s.lost, f(tries.filter((t) => t.res !== "running").flatMap((t) => t.passes).filter((p) => !p.kept).reduce((a, p) => a + (p.out ?? 0), 0))],
    [x.s.cut, String(all.filter((p) => p.finish === "length").length)], [x.s.time, `${Math.round(sum("ms") / 1000)} s`], [x.s.chars, f(ok?.final)], [x.s.words, words ? f(words) : "—"], [x.s.cost, ok?.cost != null ? `$${ok.cost.toFixed(4)}` : "—"],
  ];
  return (
    <section className="rounded-2xl border border-[#B08D57]/40 p-3 sm:p-4">
      <h3 className="text-[15px] font-semibold">{x.title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-black/60 dark:text-white/60">{x.lead}</p>
      <ol className="mt-4 space-y-4">
        {tries.map((t, i) => (
          <li key={i}>
            <p className="flex flex-wrap items-baseline gap-x-2 text-sm"><b className="font-mono text-[13px] font-medium [overflow-wrap:anywhere]">{i + 1}. {t.model}</b><span className={t.res === "ok" ? "text-emerald-700 dark:text-emerald-300" : t.res === "error" ? "text-red-700 dark:text-red-300" : "text-amber-700 dark:text-amber-300"}>{t.res === "ok" ? "✓" : t.res === "error" ? "✕" : x.run}</span></p>
            <ol className="mt-2 space-y-2 border-l-2 border-[#B08D57]/35 pl-3">
              {t.passes.map((p, j) => {
                const cap = p.max ?? Math.max(1, (p.out ?? 0) + (p.think ?? 0)), a = Math.min(100, ((p.think ?? 0) / cap) * 100), b = Math.min(100 - a, ((p.out ?? 0) / cap) * 100), cut = p.finish === "length";
                const row: [string, string][] = [[x.max, f(p.max)], [x.sent, p.sent != null ? f(p.sent) : p.sentEst != null ? `~${f(p.sentEst)} (${x.est})` : "—"], [x.think, p.think ? f(p.think) : "—"], [x.out, f(p.out)], [x.left, p.max != null && p.out != null ? f(Math.max(0, p.max - p.out - (p.think ?? 0))) : "—"], [x.total, f(p.total)], [x.chars, f(p.chars)], [x.secs, p.ms != null ? String(Math.round(p.ms / 100) / 10) : "—"]];
                return (
                  <li key={j} className={cn("rounded-xl p-3 text-xs", p.kept ? "bg-emerald-500/[0.07]" : cut || p.error ? "bg-red-500/[0.05]" : "bg-black/[0.03] dark:bg-white/5")}>
                    <p className="flex flex-wrap items-baseline gap-x-2 text-[13px]"><b className="font-medium">{x.call} {p.n}</b><span className="text-black/65 dark:text-white/65">{x.why[p.why] ?? p.why}</span></p>
                    <div aria-hidden className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10"><span className="bg-violet-500" style={{ width: `${a}%` }} /><span className={cut ? "bg-red-500" : "bg-emerald-500"} style={{ width: `${b}%` }} /></div>
                    <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-4">
                      {row.map(([k, v], z) => <div key={k} className="min-w-0"><dt className="text-black/55 dark:text-white/55">{z === 2 && <span aria-hidden className="mr-1 inline-block h-2 w-2 rounded-full bg-violet-500" />}{z === 3 && <span aria-hidden className={cn("mr-1 inline-block h-2 w-2 rounded-full", cut ? "bg-red-500" : "bg-emerald-500")} />}{k}</dt><dd className="font-mono text-[13px]">{v}</dd></div>)}
                    </dl>
                    <p className={cn("mt-2", cut || p.error ? "text-red-700 dark:text-red-300" : "")}>{x.end}: <b className="font-medium">{p.error ? p.error : x.ends[p.finish ?? ""] ?? p.finish ?? "—"}</b>{!p.error && t.res !== "running" ? ` · ${p.kept ? x.kept : x.thrown}` : ""}</p>
                  </li>
                );
              })}
            </ol>
          </li>
        ))}
      </ol>
      <h4 className="mt-5 text-[13px] font-semibold">{x.sum}</h4>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-xl bg-black/[0.03] p-3 text-xs sm:grid-cols-4 dark:bg-white/5">{facts.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-black/55 dark:text-white/55">{k}</dt><dd className="mt-0.5 font-mono text-[14px]">{v}</dd></div>)}</dl>
      <p className="mt-3 text-xs leading-relaxed text-black/60 dark:text-white/60">{x.join}{tries.some((t) => t.old) ? ` ${x.old}` : ""}</p>
    </section>
  );
}
