"use client";
/** HOV APP › the member's reports, as a strip of cards above the shop (nothing when there are none). */
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { GenOrder } from "@/lib/gen";
import { genMine } from "@/lib/gen-client";

export function MyAppReports() {
  const t = useTranslations("Reports");
  const [rows, setRows] = useState<GenOrder[]>([]);
  useEffect(() => { void genMine().then(setRows); }, []);
  if (!rows.length) return null;
  return (
    <section>
      <p className="mb-2 text-[10px] tracking-[0.28em] text-[color:var(--app-gold)] uppercase">{t("mine")}</p>
      <ul className="hov-scroll-x -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
        {rows.map((r) => (
          <li key={r.id} className="w-56 shrink-0 snap-start">
            <Link href={`/hovapp/reports/${r.id}`} className="block h-full rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-[10px] tracking-[0.16em] text-[color:var(--app-ink)]/50 uppercase">#{r.number} · {t(`st.${r.status}` as "st.ready")}</p>
              <p className="mt-1 line-clamp-2 font-display text-lg leading-tight text-[color:var(--app-ink)]">{r.title || r.product}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
