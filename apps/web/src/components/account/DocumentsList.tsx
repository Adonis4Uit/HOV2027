"use client";
import { EmptyBox } from "@/components/ui/EmptyBox";
import { useMemo, useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";

export type Doc = { id: string; kind: "report" | "reading" | "order"; title: string; number: string; date: string; dateLabel: string; href: string; status: string };
const ICON: Record<Doc["kind"], IconName> = { report: "journal", reading: "reading", order: "orders" };

/** Every document of the account in one list: search, filter by kind, newest first. */
export function DocumentsList({ docs, labels }: { docs: Doc[]; labels: { search: string; all: string; kinds: Record<Doc["kind"], string>; none: string; open: string } }) {
  const [q, setQ] = useState("");
  const [k, setK] = useState<Doc["kind"] | null>(null);
  const list = useMemo(() => {
    const hit = finder(q);
    return docs.filter((d) => (!k || d.kind === k) && (!hit || hit(`${d.title} ${d.number} ${d.dateLabel}`)));
  }, [docs, q, k]);
  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={labels.search} className="h-11 min-w-0 flex-1 border-b border-hairline bg-transparent text-[15px] focus:border-ink focus:outline-none" />
        <div className="hov-noscrollbar flex gap-1.5 overflow-x-auto">
          {[null, "report", "reading", "order"].map((x) => (
            <button key={x ?? "all"} type="button" onClick={() => setK(x as Doc["kind"] | null)} className={cn("h-10 shrink-0 rounded-full border px-4 text-[11px] whitespace-nowrap", k === x ? "border-ink bg-ink text-bg" : "border-hairline")}>{x ? labels.kinds[x as Doc["kind"]] : labels.all} <span className="opacity-60">{x ? docs.filter((d) => d.kind === x).length : docs.length}</span></button>
          ))}
        </div>
      </div>
      {list.length === 0 ? <EmptyBox className="mt-8" icon="orders" title={labels.none} /> : (
        <ul className="mt-6 divide-y divide-hairline border-y border-hairline">
          {list.map((d) => (
            <li key={`${d.kind}${d.id}`}>
              <Link href={d.href} className="group flex items-center gap-4 py-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-hairline text-gold group-hover:border-gold"><Icon name={ICON[d.kind]} className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] tracking-[0.18em] text-muted uppercase">{labels.kinds[d.kind]} · #{d.number} · {d.dateLabel}</span>
                  <span className="block truncate font-display text-lg leading-tight">{d.title}</span>
                </span>
                <span className="hidden shrink-0 text-[11px] tracking-[0.14em] text-muted uppercase sm:block">{d.status}</span>
                <span aria-hidden className="shrink-0 text-muted group-hover:text-ink">→</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
