"use client";
// Overview of the dashboard: a thin strip, only while the AI is working on something. It leads to «AI at work» (/admin/ailive).
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { kindName, LIVE_TEXT, readAiLive } from "@/lib/ai-live";
import { supabaseBrowser } from "@/lib/supabase/client";

export function AiStrip({ locale, titles }: { locale: string; titles: Record<string, string> }) {
  const l = (["pl", "en", "it"].includes(locale) ? locale : "en") as "it", t = LIVE_TEXT[l];
  const [now, setNow] = useState<string[]>([]);
  useEffect(() => {
    let stop = false;
    const look = async () => {
      if (document.hidden) return;
      const { rows, orders } = await readAiLive(supabaseBrowser()).catch(() => ({ rows: [], orders: [] }));
      if (stop) return;
      const busy = orders.filter((o) => o.status !== "retry"), ids = new Set(busy.map((o) => o.id));
      setNow([...busy.map((o) => kindName(`gen:${o.product}`, l, titles)), ...rows.filter((r) => !r.order_id || !ids.has(r.order_id)).map((r) => kindName(r.kind, l, titles))]);
    };
    void look();
    const id = window.setInterval(() => void look(), 8000);
    return () => { stop = true; window.clearInterval(id); };
  }, [l, titles]);
  if (!now.length) return null;
  return (
    <Link href="/admin/ailive" className="col-span-full flex min-h-11 items-center gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/[0.08] px-4 text-sm transition hover:border-emerald-500">
      <span aria-hidden className="relative flex h-2.5 w-2.5 shrink-0"><span className="absolute inset-0 rounded-full bg-emerald-500 opacity-60 motion-safe:animate-ping" /><span className="relative h-2.5 w-2.5 rounded-full bg-emerald-500" /></span>
      <span className="min-w-0 flex-1 truncate"><b className="font-medium">{t.strip}</b><span className="text-black/60 dark:text-white/60"> · {now.length > 1 ? `${now.length}: ` : ""}{now.join(", ")}</span></span>
      <span className="shrink-0 font-medium text-emerald-700 dark:text-emerald-300">{t.open} →</span>
    </Link>
  );
}
