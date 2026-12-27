"use client";
// G40 (switch «dayPoint»): one point of the Matrix lights up every day: what it says today and one gesture.
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { CardName } from "@/components/matrix/CardName";
import { useArcTexts } from "@/components/matrix/Side";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { matrixPro, type ProKey } from "@/lib/matrix-pro";
import { DoorCard, useArc } from "./bits";

/** Thirteen points in turn, what each says and which kind of gesture belongs to it. */
const TURN = [["E", "kn", "pd"], ["love", "li", "ld"], ["C", "ro", "md"], ["B", "gift", "pd"], ["family", "family", "ld"], ["money", "mi", "md"], ["A", "is", "pd"], ["balance", "lo", "ld"], ["D", "un", "pd"], ["social", "plus", "pd"], ["C2", "mo", "md"], ["personal", "purpose", "pd"], ["D2", "love", "ld"]] as const satisfies readonly (readonly [ProKey, string, string])[];
const AT: Partial<Record<ProKey, [number, number]>> = { A: [14, 100], B: [100, 14], C: [186, 100], D: [100, 186], E: [100, 100], love: [118, 146], balance: [132, 132], money: [146, 118], D2: [100, 156], C2: [156, 100], family: [66, 66], social: [134, 66], personal: [66, 134] };
export function DayPoint({ app, className }: { app?: boolean; className?: string }) {
  const t = useTranslations("DayPoint"), on = useFeature("dayPoint"), birth = useBirth(), book = useArcTexts(), arc = useArc(), [day, setDay] = useState(0);
  useEffect(() => { const d = new Date(); setDay(Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000)); }, []);
  const m = useMemo(() => (birth.date ? matrixPro(birth.date) : null), [birth.date]);
  if (!on || !day || !m) return null;
  const [k, says, does] = TURN[day % TURN.length]!, n = m[k];
  return (
    <section aria-label={t("title")} className={cn("grid gap-x-10 gap-y-7 overflow-hidden rounded-[26px] bg-[#1b0d18] p-6 text-[#F6ECDF] sm:grid-cols-[auto_minmax(0,1fr)] sm:p-9 lg:p-12", className)}>
      <div className="flex items-center gap-5 sm:block"><DoorCard n={n} app={app} sizes="200px" className="w-24 shrink-0 sm:w-40" />
        <svg viewBox="0 0 200 200" className="w-28 sm:mt-6 sm:w-40" aria-hidden><path d="M100 14 186 100 100 186 14 100Z M39 39H161V161H39Z" fill="none" stroke="#C9A46A" strokeOpacity=".4" />{Object.entries(AT).map(([p, [x, y]]) => <circle key={p} cx={x} cy={y} r={p === k ? 10 : 3.5} fill={p === k ? "#E8CB8F" : "#C9A46A"} fillOpacity={p === k ? 1 : 0.55} />)}</svg></div>
      <div className="min-w-0 self-center"><h2 className="text-[17px] text-[#E3C98F]">{t("title")}</h2>
        <p className="mt-1.5 font-display text-[clamp(1.9rem,5vw,3rem)] leading-[1.04] text-balance">{t(`p.${k}`)}</p><p className="mt-2 text-[17px] text-white/80">{n} · <CardName t={arc.name(n)} /></p>
        <p className="mt-5 max-w-2xl text-[18px] leading-relaxed">{book?.[n]?.[says] ?? t("wait")}</p>
        {book?.[n]?.[does] && <p className="mt-5 max-w-2xl border-t border-white/15 pt-5 text-[17.5px] leading-relaxed text-white/85"><span className="text-[#E3C98F]">{t("gesture")}</span> {book[n]![does]}</p>}
      </div>
    </section>
  );
}
