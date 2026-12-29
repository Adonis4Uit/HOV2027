"use client";
// H31 (switch «dressFor»): dressing for someone one loves: their Venus and hers, without copying.
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import type { Lang } from "@/lib/tarot";
import { LOVED, MEET } from "@/lib/venus-five";
import { meet, uniformOf } from "@/lib/venus-rooms";
import { Garment } from "./Garment";
import { type RoomData, RoomTop, SignRing, useNames, usePick } from "./rooms";

type Dear = { id: string; name: string; venus: Sign };
export function DressFor(d: RoomData & { lang: Lang }) {
  const t = useTranslations("DressFor"), [s, pick, mine, ready] = usePick(), n = useNames(), line = lineOf(d.app), { user } = useAuth(), [o, setO] = useState<Sign>("taurus"), [dear, setDear] = useState<Dear[]>([]);
  useEffect(() => { if (!user) return setDear([]); void supabaseBrowser().from("saved_charts").select("id, label, venus_sign").order("created_at", { ascending: false }).limit(12).then(({ data }) => setDear(((data ?? []) as { id: string; label: string | null; venus_sign: string | null }[]).flatMap((x) => (SIGNS.includes(x.venus_sign as Sign) ? [{ id: x.id, name: x.label || d.signs[x.venus_sign as Sign], venus: x.venus_sign as Sign }] : [])))); }, [user, d.signs]);
  const L = LOVED[o], together = MEET[[ELEMENT_OF[s], ELEMENT_OF[o]].sort().join("-")]!, a = d.traits[s].colours.slice(0, 6), b = d.traits[o].colours.slice(0, 6), theirs = b[0]!, look = uniformOf(s, a).out.map((p, i, all) => (i === all.length - 1 ? { ...p, ink: theirs } : p)), { shared } = meet(a, b);
  return (
    <div data-sign-wait={ready ? undefined : ""} className="space-y-14 md:space-y-20">
      <RoomTop title={t("title")} lead={t("lead")} d={d} sign={s} pick={pick} mine={mine} label={t("mine")} />
      <section className="rounded-[26px] bg-[#2a1026] p-6 text-[#F3E9DD] sm:p-10"><h2 className="font-display text-[clamp(1.9rem,4.6vw,3rem)] leading-tight">{t("theirs")}</h2><p className="mt-2 max-w-2xl text-[17px] leading-relaxed text-white/80">{t("theirsX")} <Link href={d.app ? "/hovapp/passport" : "/venus"} className="underline underline-offset-4">{t("find")}</Link></p>
        {dear.length > 0 && <div className="mt-5 flex flex-wrap gap-2.5">{dear.map((x) => <button key={x.id} type="button" aria-pressed={o === x.venus} onClick={() => setO(x.venus)} className={cn("inline-flex min-h-12 items-center gap-2.5 rounded-full border px-5 text-[16.5px]", o === x.venus ? "border-[#C9A46A] bg-[#C9A46A]/20" : "border-white/25 hover:border-[#C9A46A]")}><SignGlyph sign={x.venus} variant="line" className="h-5 w-5 text-[#D9B877]" />{x.name}</button>)}</div>}
        <SignRing now={o} pick={setO} names={d.signsIn} label={t("theirs")} className="mt-6" /></section>
      <div aria-live="polite" className="space-y-14 md:space-y-20">
        <section><h2 className={H2}>{t("both", { a: d.signsIn[s], b: d.signsIn[o] })}</h2><p className="mt-5 max-w-3xl font-display text-[clamp(1.5rem,3.8vw,2.2rem)] leading-snug text-balance">{together[d.lang]}</p></section>
        <section className="grid gap-x-14 gap-y-10 md:grid-cols-3">{(["see", "give", "not"] as const).map((k) => <div key={k} className={cn("border-t pt-7", line)}><h3 className="font-display text-[1.75rem] leading-tight">{t(`h.${k}`)}</h3><p className="mt-3 text-[18px] leading-relaxed">{L[k][d.lang]}</p></div>)}</section>
        <section className="grid items-center gap-9 md:grid-cols-2 md:gap-14"><div className="rounded-[24px] bg-[#F4ECDF] px-4 pt-9 pb-7 text-[#2A1A20] sm:px-8"><span aria-hidden className="block h-1 rounded-full bg-[linear-gradient(90deg,#a87d3c,#ecd49b,#a87d3c)]" /><ul className="grid auto-cols-fr grid-flow-col gap-2 sm:gap-4">{look.map((p) => <li key={p.id} className="min-w-0 text-center"><span aria-hidden className="mx-auto block h-5 w-px bg-[#a87d3c]" /><Garment p={p} className="mx-auto aspect-square w-full max-w-32" /><span className="mt-2.5 block text-[15px] leading-tight">{n.name(p)}</span></li>)}</ul></div>
          <div><h2 className="font-display text-[clamp(1.9rem,5vw,2.8rem)] leading-[1.05]">{t("lookT")}</h2><p className="mt-4 max-w-xl text-[18px] leading-relaxed">{t("lookX", { sign: d.signsIn[o] })}</p><p aria-hidden className="mt-5 flex items-center gap-3">{shared.filter((c, i) => !i || c.hex !== shared[0].hex).map((c, i) => <span key={i} className="h-12 w-12 rounded-full ring-1 ring-current/20" style={{ background: c.hex }} />)}</p></div></section>
        <section className={cn("grid gap-6 border-t pt-9 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-14", line)}><h2 className={H2}>{t("ruleT")}</h2><ol className="max-w-2xl">{(["1", "2", "3"] as const).map((k) => <li key={k} className={cn("grid grid-cols-[2.2rem_minmax(0,1fr)] gap-x-4 py-5 text-[18px] leading-relaxed", k !== "1" && cn("border-t", line))}><span className="font-display text-2xl leading-none text-gold">{k}</span>{t(`rule.${k}`)}</li>)}</ol></section>
      </div>
    </div>
  );
}
