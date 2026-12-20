"use client";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { cn } from "@/lib/cn";

const dsum = (n: number) => String(Math.abs(n)).split("").reduce((s, x) => s + Number(x), 0);
/** The classic Pythagorean square (psychomatrix): the digits of the birth date plus the four working numbers. */
export function psychomatrix(date: string) {
  const [y, m, d] = date.split("-");
  const digits = `${d}${m}${y}`.split("").map(Number);
  const s1 = digits.reduce((a, b) => a + b, 0);
  const s2 = dsum(s1);
  const firstDay = Number(String(Number(d)).charAt(0));
  const s3 = Math.abs(s1 - 2 * firstDay);
  const s4 = dsum(s3);
  const all = [...digits, ...[s1, s2, s3, s4].flatMap((n) => String(n).split("").map(Number))].filter((x) => x > 0);
  const count = Array.from({ length: 10 }, (_, k) => all.filter((x) => x === k).length);
  return { work: [s1, s2, s3, s4], count };
}
/** Rows, columns and diagonals of the square (cells as digits). */
const LINES = { purpose: [1, 4, 7], family: [2, 5, 8], habits: [3, 6, 9], selfesteem: [1, 2, 3], money: [4, 5, 6], talent: [7, 8, 9], spirit: [1, 5, 9], temperament: [3, 5, 7] } as const;
type LineKey = keyof typeof LINES;
const GRID = [1, 4, 7, 2, 5, 8, 3, 6, 9];
const level = (n: number) => (n === 0 ? "none" : n === 1 ? "one" : n === 2 ? "two" : "many");
const ok = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** The interactive Pythagorean square: tap a cell for what it says, or a row, column or diagonal for its strength. */
export function PythagorasSquare() {
  const t = useTranslations("Square");
  const birth = useBirth();
  const [date, setDate] = useState("");
  const [shown, setShown] = useState("");
  const [cell, setCell] = useState<number>(5);
  const [line, setLine] = useState<LineKey | null>(null);
  useEffect(() => {
    if (birth.ready && birth.date) { setDate((x) => x || birth.date); setShown((x) => x || birth.date); }
  }, [birth.ready, birth.date]);
  const r = useMemo(() => (ok(shown) ? psychomatrix(shown) : null), [shown]);
  const strength = (k: LineKey) => (r ? LINES[k].reduce((s, d) => s + r.count[d]!, 0) : 0);
  const hot = new Set<number>(line ? LINES[line] : [cell]);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-start">
      <div>
        <p className="text-[11px] tracking-[0.32em] text-gold uppercase">{t("kicker")}</p>
        <h2 className="mt-4 font-display text-[clamp(2.2rem,4.5vw,4rem)] leading-[0.95]">{t("title")}</h2>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <form onSubmit={(e) => { e.preventDefault(); if (ok(date)) { setShown(date); setLine(null); } }} className="mt-6 flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1"><span className="block text-[10px] tracking-[0.24em] text-muted uppercase">{t("date")}</span><input type="date" required min="1900-01-01" max={today} value={date} onChange={(e) => setDate(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-base focus:outline-none" /></label>
          <button type="submit" className="h-12 shrink-0 bg-ink px-6 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{t("show")}</button>
        </form>
        {r && (
          <>
            <p className="mt-6 text-[10px] tracking-[0.24em] text-muted uppercase">{t("work")}</p>
            <p className="mt-2 flex flex-wrap gap-2">{r.work.map((n, i) => <span key={i} className="rounded-full border border-hairline px-3 py-1 font-mono text-sm">{n}</span>)}</p>
            <p className="mt-6 text-[10px] tracking-[0.24em] text-muted uppercase">{t("linesTitle")}</p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(Object.keys(LINES) as LineKey[]).map((k) => (
                <button key={k} type="button" onClick={() => setLine((x) => (x === k ? null : k))} aria-pressed={line === k} className={cn("flex min-h-12 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[12px] leading-tight transition", line === k ? "border-gold bg-gold/10" : "border-hairline hover:border-ink")}>
                  <span className="min-w-0">{t(`lines.${k}.name`)}</span><span className="shrink-0 font-display text-xl">{strength(k)}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      {r ? (
        <div>
          <div className="mx-auto grid max-w-[420px] grid-cols-3 gap-2">
            {GRID.map((d) => {
              const n = r.count[d]!;
              return (
                <button key={d} type="button" onClick={() => { setCell(d); setLine(null); }} aria-pressed={!line && cell === d} className={cn("relative flex aspect-square flex-col items-center justify-center rounded-2xl border transition duration-300", hot.has(d) ? "border-gold bg-gold/15 shadow-[0_0_30px_-10px_rgba(198,161,91,.8)]" : n ? "border-hairline bg-surface/60 hover:border-ink" : "border-dashed border-hairline text-muted hover:border-ink")}>
                  <span className="absolute top-2 left-2.5 font-mono text-[10px] text-muted">{d}</span>
                  <span className={cn("font-display leading-none break-all", n > 3 ? "text-xl" : "text-3xl sm:text-4xl")}>{n ? String(d).repeat(n) : "—"}</span>
                  <span className="mt-1.5 line-clamp-1 px-1 text-[9px] tracking-[0.14em] text-muted uppercase">{t(`cells.${d}.name`)}</span>
                </button>
              );
            })}
          </div>
          <div key={line ?? cell} className="hov-rise mx-auto mt-6 max-w-[420px] rounded-2xl border border-hairline p-5">
            {line ? (
              <>
                <p className="text-[10px] tracking-[0.26em] text-gold uppercase">{t("strength", { n: strength(line) })}</p>
                <h3 className="mt-1 font-display text-2xl leading-tight">{t(`lines.${line}.name`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{t(`lines.${line}.what`)}</p>
                <p className="mt-3 text-sm leading-relaxed">{t(strength(line) <= 2 ? "lineLow" : strength(line) <= 4 ? "lineMid" : "lineHigh")}</p>
              </>
            ) : (
              <>
                <p className="text-[10px] tracking-[0.26em] text-gold uppercase">{cell} · {r.count[cell] ? String(cell).repeat(r.count[cell]!) : "—"}</p>
                <h3 className="mt-1 font-display text-2xl leading-tight">{t(`cells.${cell}.name`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{t(`cells.${cell}.what`)}</p>
                <p className="mt-3 text-[15px] leading-relaxed">{t(`cells.${cell}.${level(r.count[cell]!)}`)}</p>
              </>
            )}
          </div>
          <p className="mx-auto mt-3 max-w-[420px] text-center text-xs text-muted">{t("tapHint")}</p>
        </div>
      ) : (
        <div className="mx-auto grid w-full max-w-[420px] grid-cols-3 gap-2 opacity-40" aria-hidden>
          {GRID.map((d) => <span key={d} className="flex aspect-square items-center justify-center rounded-2xl border border-dashed border-hairline font-mono text-muted">{d}</span>)}
        </div>
      )}
    </div>
  );
}
