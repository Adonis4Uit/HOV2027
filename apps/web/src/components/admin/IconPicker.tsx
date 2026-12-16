"use client";
import { useState } from "react";
import { Icon, ICON_NAMES, type IconName } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

const GLYPHS = ["♀", "☾", "✦", "☉", "★", "♡", "✧", "❂", "☿", "♄", "♃", "♂"];

/** A grid of every house icon (and a few glyphs), opened from a small button. */
export function IconPicker({ value, onChange, glyphs = false, label = "Icon" }: { value?: string; onChange: (v: string) => void; glyphs?: boolean; label?: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const isIcon = !!value && (ICON_NAMES as string[]).includes(value);
  const list = ICON_NAMES.filter((n) => !q || n.includes(q.toLowerCase()));
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex h-10 items-center gap-2 rounded-md border border-black/10 px-3 text-sm dark:border-white/15">
        <span className="flex h-6 w-6 items-center justify-center">{isIcon ? <Icon name={value as IconName} className="h-5 w-5" /> : value && !/^https?:/.test(value) ? <span className="font-display text-lg">{value}</span> : "·"}</span>
        {label} ▾
      </button>
      {open && (
        <div className="absolute left-0 z-30 mt-2 w-[min(88vw,340px)] rounded-xl border border-black/10 bg-white p-3 shadow-2xl dark:border-white/15 dark:bg-[#17151A]">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="…" className="mb-2 h-9 w-full rounded-md border border-black/10 bg-transparent px-2 text-sm dark:border-white/15" />
          {glyphs && (
            <div className="mb-2 flex flex-wrap gap-1 border-b border-black/5 pb-2 dark:border-white/10">
              {GLYPHS.map((g) => <button key={g} type="button" onClick={() => { onChange(g); setOpen(false); }} className={cn("flex h-9 w-9 items-center justify-center rounded-md font-display text-lg hover:bg-black/5 dark:hover:bg-white/10", value === g && "bg-[#C6A15B]/20")}>{g}</button>)}
            </div>
          )}
          <div className="grid max-h-60 grid-cols-7 gap-1 overflow-y-auto" data-lenis-prevent>
            {list.map((n) => (
              <button key={n} type="button" title={n} onClick={() => { onChange(n); setOpen(false); }} className={cn("flex h-9 w-9 items-center justify-center rounded-md hover:bg-black/5 dark:hover:bg-white/10", value === n && "bg-[#C6A15B]/20 ring-1 ring-[#C6A15B]")}>
                <Icon name={n} className="h-5 w-5" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
