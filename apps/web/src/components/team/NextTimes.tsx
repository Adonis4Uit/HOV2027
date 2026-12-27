"use client";
/** The next free hours of one person who reads (Warsaw time, as everywhere at the live table). */
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { liveSlots } from "@/lib/live";

const Z = "Europe/Warsaw";
export function NextTimes({ id, days, href, title, none, go }: { id: string; days: number; href: string; title: string; none: string; go: string }) {
  const loc = useLocale(), [rows, setRows] = useState<[string, string[]][] | null>(null);
  useEffect(() => { void liveSlots(days, id).then((x) => { const m = new Map<string, string[]>(); for (const s of x ?? []) { const d = new Date(s.at).toLocaleDateString("sv-SE", { timeZone: Z }); m.set(d, [...(m.get(d) ?? []), s.at]); } setRows([...m].slice(0, 4)); }); }, [id, days]);
  if (!rows) return <div aria-hidden className="mt-14 h-52 md:mt-20" />;
  return (
    <section className="mt-14 md:mt-20"><h2 className="font-display text-[clamp(1.9rem,5vw,2.9rem)] leading-tight">{title}</h2>
      {rows.length ? <ul className="mt-6 grid gap-x-10 gap-y-7 sm:grid-cols-2 xl:grid-cols-4">{rows.map(([d, at]) => <li key={d} className="border-t border-current/20 pt-4"><p className="text-[17px] first-letter:uppercase">{new Date(`${d}T12:00:00Z`).toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}</p><p className="mt-2 text-[16px] leading-relaxed tabular-nums opacity-80">{[0, Math.floor(at.length / 3), Math.floor((2 * at.length) / 3), at.length - 1].filter((x, i, l) => l.indexOf(x) === i).map((i) => new Date(at[i]!).toLocaleTimeString("sv-SE", { timeZone: Z, hour: "2-digit", minute: "2-digit" })).join(" · ")}</p></li>)}</ul> : <p className="mt-4 text-[17px] opacity-80">{none}</p>}
      {!!rows.length && <Link href={href} className="mt-7 inline-flex min-h-12 items-center rounded-full border border-current/40 px-6 text-[16.5px] transition-colors hover:border-gold hover:text-gold">{go}</Link>}
    </section>
  );
}
