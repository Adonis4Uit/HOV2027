"use client";
/** G5 (N96): when a client comes back, whoever reads sees in a few lines what the last reading was about. Only the reader's side asks for it. */
import { useFeature } from "@/components/ui/SiteUi";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import type { LiveView } from "@/lib/live";
import { supabaseBrowser } from "@/lib/supabase/client";

type Last = { n: number; id: string; at: string; q: string | null; body: string | null; note: string | null; by: string | null; stars: number | null; words: string | null };
const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const T = {
  back: l("Już u Ciebie była: czytań {n}", "She has been here before: readings {n}", "È già stata qui: letture {n}"), last: l("Ostatnio, {d}", "Last time, {d}", "L'ultima volta, {d}"), q: l("Pytanie", "Question", "Domanda"), said: l("Usłyszała na koniec", "What she was told at the end", "Che cosa si è sentita dire alla fine"), note: l("Notatka zespołu", "The team's note", "Nota del team"), after: l("Jak było potem", "How it went afterwards", "Com'è andata dopo"), all: l("Całe czytanie", "The whole reading", "Tutta la lettura"), by: l("czytała {n}", "read by {n}", "lettura di {n}"),
};
/** The last two or three sentences: at the end of a reading stands the answer. */
const tail = (s: string) => { const x = s.replace(/\s+/g, " ").trim().match(/[^.!?…]+[.!?…]+/g) ?? [s]; let o = ""; for (const y of x.reverse()) { if ((y + o).length > 320 && o) break; o = y + o; } return o.trim(); };

export function Before({ v }: { v: Pick<LiveView, "id" | "key"> }) {
  const L = useLocale() as "pl", t = (k: keyof typeof T, x = "") => (T[k][L] ?? T[k].en).replace(/\{[nd]\}/, x), [d, setD] = useState<Last | null>(null), on = useFeature("liveBefore");
  useEffect(() => { if (!on) return; let off = false; void supabaseBrowser().rpc("live_before" as never, { p_id: v.id, p_key: v.key } as never).then(({ data }) => { if (!off && (data as Last | null)?.at) setD(data as unknown as Last); }); return () => { off = true; }; }, [v.id, v.key, on]);
  if (!d) return null;
  const day = new Date(d.at).toLocaleDateString(L, { day: "numeric", month: "long", year: "numeric" });
  return (
    <details className="group relative z-20 shrink-0 border-b border-white/12 bg-[#2a1424] text-[#FBF3E8]">
      <summary className="mx-auto flex min-h-12 max-w-5xl cursor-pointer list-none items-center gap-3 px-4 text-[15.5px] leading-snug sm:px-6 [&::-webkit-details-marker]:hidden"><Icon name="journal" className="h-5 w-5 shrink-0 text-[#E3C98F]" /><span className="min-w-0 flex-1">{t("back", String(d.n))}<span className="text-white/65"> · {day}</span></span><Icon name="arrow" className="h-4 w-4 shrink-0 rotate-90 transition-transform group-open:-rotate-90" /></summary>
      <div className="mx-auto max-h-[42dvh] max-w-5xl overflow-y-auto px-4 pb-5 sm:px-6">
        <dl className="grid gap-x-10 gap-y-4 text-[16.5px] leading-relaxed md:grid-cols-2">{([["q", d.q], ["said", d.body && tail(d.body)], ["note", d.note], ["after", d.words]] as const).filter(([, x]) => !!x).map(([k, x]) => <div key={k}><dt className="text-[15px] text-[#E3C98F]">{t(k)}</dt><dd className="mt-0.5">{x}</dd></div>)}</dl>
        <p className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-[15.5px]">{d.by && <span className="text-white/70">{t("by", d.by)}</span>}<a href={`/${L}/readings/view/${d.id}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">{t("all")}</a></p>
      </div>
    </details>
  );
}
