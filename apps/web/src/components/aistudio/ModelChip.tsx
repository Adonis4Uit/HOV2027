/* eslint-disable @next/next/no-img-element */
/** A model shown with where it comes from: provider favicon + "NanoGPT · Google · model". */
import { favicon, modelSource } from "@/lib/ai-settings";
import { cn } from "@/lib/cn";

export function ModelChip({ id, unprefixed = "nano", compact, className }: { id: string; unprefixed?: string; compact?: boolean; className?: string }) {
  const s = modelSource(id, unprefixed);
  return (
    <span className={cn("inline-flex min-w-0 max-w-full flex-wrap items-center gap-x-1.5 gap-y-0.5", className)} title={`${s.provider}${s.maker ? ` · ${s.maker}` : ""} · ${s.model}`}>
      {s.host && <img src={favicon(s.host)} alt="" className="h-4 w-4 shrink-0 rounded-sm" />}
      <span className="shrink-0 rounded bg-black/[0.06] px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap dark:bg-white/10">{s.provider}</span>
      {s.maker && !compact && <span className="shrink-0 text-[10px] whitespace-nowrap text-black/50 dark:text-white/50">{s.maker}</span>}
      {s.uncensored && <span className="shrink-0 rounded bg-rose-100 px-1 text-[9px] font-semibold text-rose-800 dark:bg-rose-500/20 dark:text-rose-200">18+</span>}
      <span className={cn("min-w-0 font-mono text-[11px]", compact ? "truncate" : "break-all")}>{s.model}</span>
    </span>
  );
}
