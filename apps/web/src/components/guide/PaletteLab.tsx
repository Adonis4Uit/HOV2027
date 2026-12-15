"use client";
import { useState } from "react";
import { cn } from "@/lib/cn";

/** The sign's three colours as tall panels (hover widens, tap copies) plus an outfit formula to shuffle. */
export function PaletteLab({ colors, roles, items, labels }: { colors: string[]; roles: string[]; items: string[]; labels: { formula: string; shuffle: string; copied: string } }) {
  const [copied, setCopied] = useState("");
  const [seed, setSeed] = useState(0);
  const copy = async (c: string) => {
    try {
      await navigator.clipboard.writeText(c);
      setCopied(c);
      setTimeout(() => setCopied(""), 1400);
    } catch {
      /* clipboard refused */
    }
  };
  const pick = (k: number) => items[(seed * 3 + k) % items.length]!;
  const ink = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return l > 0.6 ? "#0C0B0D" : "#F6F1E9";
  };
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="flex h-[460px] flex-col gap-2 sm:h-[340px] sm:flex-row md:h-[420px]">
        {colors.map((c, i) => (
          <button
            key={c}
            type="button"
            onClick={() => copy(c)}
            className="group relative min-h-[92px] flex-1 overflow-hidden transition-[flex-grow] duration-700 ease-[var(--hov-ease)] hover:grow-[2.2] sm:min-h-0 sm:min-w-[96px]"
            style={{ background: c, color: ink(c), flexGrow: [6, 3, 1.6][i] }}
          >
            <span className="absolute inset-0 bg-[linear-gradient(120deg,transparent_30%,rgba(255,255,255,0.18)_50%,transparent_70%)] opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
            <span className="absolute top-5 left-5 text-left">
              <span className="block text-[10px] tracking-[0.24em] uppercase opacity-70">{roles[i]}</span>
            </span>
            <span className="absolute bottom-5 left-5 font-mono text-sm tracking-wider uppercase">{copied === c ? labels.copied : c}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-col justify-between border border-hairline p-6 md:p-8">
        <div>
          <p className="text-[11px] tracking-[0.28em] text-muted uppercase">{labels.formula}</p>
          <ul key={seed} className="mt-6 space-y-4">
            {colors.map((c, i) => (
              <li key={c} className="flex animate-[hov-pop_0.6s_both] items-center gap-4 border-b border-hairline pb-4" style={{ animationDelay: `${i * 90}ms` }}>
                <span className="h-10 w-10 shrink-0 rounded-full ring-1 ring-hairline" style={{ background: c }} />
                <span className="font-display text-xl leading-snug">{pick(i)}</span>
              </li>
            ))}
          </ul>
        </div>
        <button type="button" onClick={() => setSeed((s) => s + 1)} className={cn("mt-8 inline-flex h-11 w-fit items-center gap-3 border border-ink px-6 text-[11px] tracking-[0.24em] uppercase transition-colors hover:bg-ink hover:text-bg")}>
          <span className="inline-block transition-transform duration-500 hover:rotate-180">↻</span> {labels.shuffle}
        </button>
      </div>
    </div>
  );
}
