"use client";
/* eslint-disable @next/next/no-img-element */
/** A model shown with where it comes from: provider favicon + "NanoGPT · Google · model", and an "i" that opens its card. */
import { favicon, modelSource } from "@/lib/ai-settings";
import { cn } from "@/lib/cn";
import { BillTag } from "./BillTag";
import { openModelCard } from "./ModelCard";

export function ModelChip({ id, unprefixed = "nano", compact, info = true, className, price, image, bill = true }: { id: string; unprefixed?: string; compact?: boolean; info?: boolean; className?: string; price?: number | null; image?: boolean; bill?: boolean }) {
  const s = modelSource(id, unprefixed);
  const full = s.k === unprefixed && !id.startsWith(`${s.k}:`) ? `${s.k}:${id}` : id;
  return (
    <span className={cn("inline-flex min-w-0 max-w-full flex-wrap items-center gap-x-1.5 gap-y-0.5", className)} title={`${s.provider}${s.maker ? ` · ${s.maker}` : ""} · ${s.model}`}>
      {s.host && <img src={favicon(s.host)} alt="" className="h-4 w-4 shrink-0 rounded-sm" />}
      <span className="shrink-0 rounded bg-black/[0.06] px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap dark:bg-white/10">{s.provider}</span>
      {s.maker && !compact && <span className="shrink-0 text-[10px] whitespace-nowrap text-black/50 dark:text-white/50">{s.maker}</span>}
      {s.uncensored && <span className="shrink-0 rounded bg-rose-100 px-1 text-[9px] font-semibold text-rose-800 dark:bg-rose-500/20 dark:text-rose-200">18+</span>}
      <span className={cn("min-w-0 font-mono text-[11px]", compact ? "truncate" : "break-all")}>{s.model}</span>
      {bill && <BillTag model={full} price={price} image={image} />}
      {info && (
        <span
          role="button"
          tabIndex={0}
          aria-label="Model card"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); openModelCard(full); }}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); openModelCard(full); } }}
          className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#B08D57]/60 font-serif text-[11px] text-[#B08D57] italic hover:bg-[#B08D57] hover:text-white"
        >i</span>
      )}
    </span>
  );
}
