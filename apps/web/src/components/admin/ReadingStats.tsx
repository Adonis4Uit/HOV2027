"use client";
/**
 * Idea 49 · Admin › Readings: the figures of who writes. Everything is counted from the readings themselves: `written_by` is filled by the
 * database at the first text saved (trigger reading_writer), `body_at` is the last time the text was saved.
 */
import { useLocale } from "next-intl";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { Card } from "./ui";

export type StatRow = { number: number; kind: string; status: string; price: number; currency: string; created: string; done: string | null; words: number; by: string | null; test: boolean };
const L = {
  it: { title: "I numeri di chi scrive", lead: "Letture scritte, tempo dall'ordine al testo e chi le ha scritte.", days: { 30: "30 giorni", 90: "3 mesi", 365: "Un anno", 0: "Sempre" }, tests: "Conta anche le prove", written: "Letture scritte", waiting: "Da scrivere", time: "Tempo medio", words: "Parole in media", none: "Ancora nessuna lettura scritta in questo periodo.", noneYet: "I numeri partono dalla prima lettura scritta da adesso in poi.", who: "Chi scrive", unknown: "Scritte prima del 24/12/2026", value: "Valore", months: "Letture scritte per mese", late: "Aspettano da più tempo", h: "ore", d: "giorni", d1: "giorno", since: "da" },
  en: { title: "The figures of who writes", lead: "Readings written, time from the order to the text and who wrote them.", days: { 30: "30 days", 90: "3 months", 365: "A year", 0: "Always" }, tests: "Count the tests too", written: "Readings written", waiting: "To write", time: "Average time", words: "Average words", none: "No reading written in this period yet.", noneYet: "The figures start from the first reading written from now on.", who: "Who writes", unknown: "Written before 24/12/2026", value: "Value", months: "Readings written each month", late: "Waiting the longest", h: "hours", d: "days", d1: "day", since: "for" },
  pl: { title: "Liczby osób, które piszą", lead: "Napisane odczyty, czas od zamówienia do tekstu i kto je napisał.", days: { 30: "30 dni", 90: "3 miesiące", 365: "Rok", 0: "Zawsze" }, tests: "Licz też testowe", written: "Napisane odczyty", waiting: "Do napisania", time: "Średni czas", words: "Średnio słów", none: "W tym okresie nie napisano jeszcze żadnego odczytu.", noneYet: "Liczby zaczną się od pierwszego odczytu napisanego od teraz.", who: "Kto pisze", unknown: "Napisane przed 24.12.2026", value: "Wartość", months: "Odczyty napisane w miesiącu", late: "Czekają najdłużej", h: "godz.", d: "dni", d1: "dzień", since: "od" },
};
type Days = 0 | 30 | 90 | 365;
const DAY = 86_400_000, HOUR = 3_600_000;

export function ReadingStats({ rows, names, kinds, now }: { rows: StatRow[]; names: Record<string, string>; kinds: Record<string, string>; now: string }) {
  const loc = useLocale(), t = L[(loc in L ? loc : "en") as keyof typeof L], at = +new Date(now), [days, setDays] = useState<Days>(90), [tests, setTests] = useState(false);
  const span = (ms: number) => (ms < 48 * HOUR ? `${Math.max(1, Math.round(ms / HOUR))} ${t.h}` : `${Math.round(ms / DAY)} ${Math.round(ms / DAY) === 1 ? t.d1 : t.d}`);
  const money = (v: number, c: string) => new Intl.NumberFormat(loc, { style: "currency", currency: c, maximumFractionDigits: 0 }).format(v);
  const s = useMemo(() => {
    const real = rows.filter((r) => (tests || !r.test) && r.status !== "cancelled"), all = real.filter((r) => r.done), done = all.filter((r) => !days || at - +new Date(r.done!) <= days * DAY);
    const sum = (l: StatRow[]) => ({
      n: l.length, time: l.length ? l.reduce((a, r) => a + Math.max(0, +new Date(r.done!) - +new Date(r.created)), 0) / l.length : 0, words: l.length ? Math.round(l.reduce((a, r) => a + r.words, 0) / l.length) : 0,
      value: [...new Set(l.map((r) => r.currency))].map((c) => money(l.filter((r) => r.currency === c).reduce((a, r) => a + r.price, 0), c)).join(" + "),
      kinds: Object.entries(l.reduce<Record<string, number>>((a, r) => ({ ...a, [r.kind]: (a[r.kind] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]),
    });
    const who = [...new Set(done.map((r) => r.by ?? ""))].map((id) => ({ id, name: id ? names[id] || "…" : t.unknown, ...sum(done.filter((r) => (r.by ?? "") === id)) })).sort((a, b) => b.n - a.n);
    const waiting = real.filter((r) => !r.done && r.status === "paid").sort((a, b) => +new Date(a.created) - +new Date(b.created));
    const d0 = new Date(at), months = Array.from({ length: 6 }, (_, i) => { const d = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() - 5 + i, 1)), key = d.toISOString().slice(0, 7); return { key, name: new Intl.DateTimeFormat(loc, { month: "short", timeZone: "UTC" }).format(d), n: all.filter((r) => r.done!.slice(0, 7) === key).length }; });
    return { ...sum(done), who, waiting, months, ever: all.length, top: Math.max(1, ...months.map((m) => m.n)) };
  }, [rows, names, days, tests, at]); // eslint-disable-line react-hooks/exhaustive-deps
  const soft = "text-[14px] leading-snug text-black/60 dark:text-white/60";
  const tiles = [[t.written, String(s.n)], [t.waiting, String(s.waiting.length)], [t.time, s.n ? span(s.time) : "–"], [t.words, s.n ? new Intl.NumberFormat(loc).format(s.words) : "–"]] as const;
  return (
    <Card title={t.title} className="mb-8">
      <p className={cn(soft, "max-w-3xl")}>{t.lead}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {([30, 90, 365, 0] as const).map((d) => <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)} className={cn("min-h-11 rounded-full border px-4 text-[14px]", days === d ? "border-transparent bg-black text-white dark:bg-white dark:text-black" : "border-black/15 dark:border-white/20")}>{t.days[d]}</button>)}
        <label className="flex min-h-11 items-center gap-2.5 px-2 text-[14px]"><input type="checkbox" className="h-5 w-5" checked={tests} onChange={(e) => setTests(e.target.checked)} />{t.tests}</label>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(([k, v]) => <div key={k} className="flex flex-col-reverse justify-end rounded-xl border border-black/[0.08] p-4 dark:border-white/10"><dt className={cn(soft, "mt-1")}>{k}</dt><dd className="text-[26px] leading-tight font-medium tabular-nums">{v}</dd></div>)}
      </dl>
      {s.n === 0 ? <p className={cn(soft, "mt-5")}>{s.ever ? t.none : t.noneYet}</p> : (
        <div className="mt-7 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <section><h3 className="text-[16px] font-medium">{t.who}</h3>
            <ul className="mt-3 divide-y divide-black/[0.07] dark:divide-white/10">
              {s.who.map((w) => (
                <li key={w.id} className="py-3.5">
                  <p className="flex items-baseline justify-between gap-4 text-[15px]"><span className="min-w-0 font-medium">{w.name}</span><span className="shrink-0 tabular-nums">{w.n}</span></p>
                  <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/10"><i className="block h-full rounded-full bg-[#A8834F]" style={{ width: `${Math.round((w.n / s.who[0]!.n) * 100)}%` }} /></span>
                  <p className={cn(soft, "mt-2")}>{t.time} {span(w.time)} · {t.words} {new Intl.NumberFormat(loc).format(w.words)} · {t.value} {w.value}</p>
                  <p className={cn(soft, "mt-0.5")}>{w.kinds.map(([k, n]) => `${kinds[k] ?? k} ${n}`).join(" · ")}</p>
                </li>
              ))}
            </ul>
          </section>
          <section><h3 className="text-[16px] font-medium">{t.months}</h3>
            <ol className="mt-4 flex h-44 items-end gap-2">
              {s.months.map((m) => <li key={m.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5 text-[13px]"><span className="tabular-nums">{m.n}</span><i aria-hidden className="block w-full max-w-12 rounded-t-[5px] bg-[#A8834F]" style={{ height: `${Math.max(m.n ? 6 : 1, (m.n / s.top) * 70)}%` }} /><span className="text-black/60 dark:text-white/60">{m.name}</span></li>)}
            </ol>
          </section>
        </div>
      )}
      {!!s.waiting.length && (
        <section className="mt-7"><h3 className="text-[16px] font-medium">{t.late}</h3>
          <ul className="mt-3 flex flex-wrap gap-2">{s.waiting.slice(0, 6).map((r) => <li key={r.number}><a href={`#r-${r.number}`} className="flex min-h-11 items-center gap-2 rounded-full border border-black/15 px-4 text-[14px] dark:border-white/20"><b className="font-medium">#{r.number}</b> {kinds[r.kind] ?? r.kind} · {t.since} {span(at - +new Date(r.created))}</a></li>)}</ul>
        </section>
      )}
    </Card>
  );
}
