"use client";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { LETTER, letters, reduce, VOWELS } from "@/lib/numerology";

/** The Pythagorean table, live: type a name and watch each letter light its number, vowels and consonants apart. */
export function LetterGrid({ labels }: { labels: { kicker: string; title: string; lead: string; ph: string; total: string; vowels: string; consonants: string } }) {
  const [name, setName] = useState("");
  const l = useMemo(() => letters(name), [name]);
  const used = new Set(l);
  const sum = (pick: (c: string) => boolean) => [...l].filter(pick).reduce((s, c) => s + (LETTER[c] ?? 0), 0);
  const rows = Array.from({ length: 3 }, (_, r) => Array.from({ length: 9 }, (_, c) => "abcdefghijklmnopqrstuvwxyz"[r * 9 + c] ?? ""));
  const out = [
    [labels.total, sum(() => true)],
    [labels.vowels, sum((c) => VOWELS.has(c))],
    [labels.consonants, sum((c) => !VOWELS.has(c))],
  ] as const;
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
      <div>
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{labels.kicker}</p>
        <h2 className="mt-4 font-display text-[clamp(2rem,4vw,3.4rem)] leading-[0.95]">{labels.title}</h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">{labels.lead}</p>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={labels.ph} className="mt-8 h-14 w-full border-b border-hairline bg-transparent font-display text-2xl focus:border-gold focus:outline-none" />
        <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
          {out.map(([k, v]) => (
            <div key={k} className="min-w-0 border border-hairline px-1.5 py-4 text-center sm:p-4">
              <p className="text-[13px] leading-tight text-muted sm:text-[15px]">{k}</p>
              <p key={v} className="mt-2 animate-[hov-pop_.4s_both] font-display text-4xl">{v ? reduce(v) : "—"}</p>
              {v > 9 && <p className="font-mono text-[11px] text-muted">{v}</p>}
            </div>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[440px] border-collapse text-center">
          <thead>
            <tr>{Array.from({ length: 9 }, (_, i) => <th key={i} className="pb-3 font-display text-2xl text-gold">{i + 1}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j} className="p-1">
                    {c && (
                      <span className={cn("flex aspect-square items-center justify-center rounded-full border font-mono text-sm uppercase transition-all duration-300", used.has(c) ? (VOWELS.has(c) ? "scale-110 border-plum bg-plum text-white dark:border-gold dark:bg-gold dark:text-black" : "scale-105 border-ink bg-ink text-bg") : "border-hairline text-muted")}>
                        {c}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
