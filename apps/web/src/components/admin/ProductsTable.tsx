"use client";
import Image from "next/image";
import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/account/ui";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { Sign } from "@hov/astro/zodiac";
import { inputClass } from "./ui";

export type Row = { id: string; slug: string; title: string; era: string | null; category: string; size: string | null; price: number; status: string; venus: string[]; images: string[]; is_new: boolean };

export function ProductsTable({ rows, d }: { rows: Row[]; d: { search: string; all: string; none: string; status: Record<string, string>; categories: Record<string, string> } }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [cat, setCat] = useState("all");
  const list = useMemo(
    () =>
      rows.filter(
        (r) => (status === "all" || r.status === status) && (cat === "all" || r.category === cat) && (!q || `${r.title} ${r.slug} ${r.era} ${r.category}`.toLowerCase().includes(q.toLowerCase())),
      ),
    [rows, q, status, cat],
  );
  const counts = rows.reduce<Record<string, number>>((m, r) => ((m[r.status] = (m[r.status] ?? 0) + 1), m), {});
  return (
    <div className="rounded-xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-white/[0.03]">
      <div className="flex flex-col gap-3 border-b border-black/5 p-4 md:flex-row md:items-center md:justify-between dark:border-white/10">
        <div className="flex flex-wrap gap-1">
          {["all", "available", "reserved", "sold", "draft"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={cn("rounded-full px-3 py-1.5 text-xs transition", status === s ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 hover:bg-black/5 dark:text-white/60")}
            >
              {s === "all" ? d.all : d.status[s]} <span className="opacity-60">{s === "all" ? rows.length : counts[s] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
        <select value={cat} onChange={(e) => setCat(e.target.value)} className={cn(inputClass, "w-40")} aria-label="category">
          <option value="all">{d.all}</option>
          {Object.entries(d.categories).filter(([k]) => rows.some((r) => r.category === k)).map(([k, v]) => <option key={k} value={k}>{v} ({rows.filter((r) => r.category === k).length})</option>)}
        </select>
        <div className="relative flex-1 md:w-64">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/40" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={d.search} className={`${inputClass} pl-9`} />
        </div>
        </div>
      </div>
      {list.length === 0 ? (
        <p className="p-10 text-center text-sm text-black/45">{d.none}</p>
      ) : (
        <div className="overflow-x-auto hov-noscrollbar">
          <table className="w-full min-w-[720px] text-sm">
            <tbody className="divide-y divide-black/5 dark:divide-white/10">
              {list.map((r) => (
                <tr key={r.id} className="group transition hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                  <td className="w-16 py-3 pl-4">
                    <div className="relative h-14 w-11 overflow-hidden rounded bg-[#0C0B0D]">
                      {r.images[0] && <Image src={r.images[0]} alt="" fill sizes="44px" className="object-cover" />}
                    </div>
                  </td>
                  <td className="py-3">
                    <Link href={`/admin/products/${r.id}`} className="font-medium hover:text-[#B08D57]">{r.title}</Link>
                    <p className="text-xs text-black/45 dark:text-white/45">{[r.era, d.categories[r.category] ?? r.category, r.size].filter(Boolean).join(" · ")}</p>
                  </td>
                  <td className="py-3">
                    <span className="flex gap-1 text-[#B08D57]">
                      {r.venus.slice(0, 3).map((s) => <Icon key={s} name={ZODIAC_ICONS[s as Sign] ?? "star"} className="h-4 w-4" />)}
                    </span>
                  </td>
                  <td className="py-3">
                    <StatusBadge status={r.status} label={d.status[r.status] ?? r.status} />
                    {r.is_new && <span className="ml-2 text-[10px] tracking-wider text-[#B08D57] uppercase">new</span>}
                  </td>
                  <td className="py-3 text-right font-mono">{Number(r.price).toLocaleString("pl-PL")} zł</td>
                  <td className="py-3 pr-4 text-right">
                    <Link href={`/admin/products/${r.id}`} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-black/50 hover:bg-black/5 hover:text-black dark:text-white/50">
                      <Icon name="edit" className="h-4 w-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
