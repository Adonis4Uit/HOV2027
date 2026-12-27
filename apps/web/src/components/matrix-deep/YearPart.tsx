"use client";
// E77: what she wrote to her Matrix some time ago (the diary of the Matrix, the twenty-two questions, the first and last day of a care) comes back to be answered again.
import { CardName } from "@/components/matrix/CardName";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { GOLD_BTN, H2, Kept, lineOf } from "@/components/mine/kit";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useItems } from "@/lib/my-items";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";
import { type Said, VoicePlay } from "./AloudPart";
import { DoorCard, useArc, useDay } from "./bits";
import type { Care } from "./CarePart";

type Old = { id: string; n: number; q: string; a: string; at: string; v?: string };
const AGES = [365, 182, 30] as const, D = 864e5;
export function YearPart({ app }: { app?: boolean }) {
  const t = useTranslations("MatrixDays"), tm = useTranslations("Mine"), arc = useArc(), day = useDay(), line = lineOf(app), { user } = useAuth(), uid = user?.id, said = useItems<Said>("maloud"), care = useItems<Care>("mdays"), then = useItems<{ a: string }>("mthen"), [notes, setNotes] = useState<Old[]>([]), [age, setAge] = useState<number>(365), [open, setOpen] = useState(""), [text, setText] = useState(""), [bad, setBad] = useState(false), [now, setNow] = useState(0);
  useEffect(() => setNow(Date.now()), []);
  useEffect(() => { if (!uid) return setNotes([]); void (supabaseBrowser().from("matrix_notes" as never) as unknown as ReturnType<ReturnType<typeof supabaseBrowser>["from"]>).select("id, arcanum, question, answer, updated_at").eq("user_id", uid).order("updated_at").limit(300).then(({ data }) => setNotes(((data as unknown as { id: string; arcanum: number; question: string; answer: string; updated_at: string }[]) ?? []).map((r) => ({ id: `n.${r.id}`, n: r.arcanum, q: r.question, a: r.answer, at: r.updated_at })))); }, [uid]);
  const all = useMemo<Old[]>(() => [...notes, ...(said.items ?? []).map((i) => ({ id: `s.${i.ref}`, n: Number(i.ref), q: i.data.q, a: i.data.a, at: i.at, v: i.data.v ? `m${i.ref}` : undefined })), ...(care.items ?? []).flatMap((i) => Object.entries(i.data.d ?? {}).filter(([k, v]) => v.t && ["1", "5", "22"].includes(k)).map(([k, v]) => ({ id: `c.${i.ref}.${k}`, n: i.data.n, q: t("careDay", { n: Number(k) }), a: v.t, at: v.at })))].sort((a, b) => (a.at < b.at ? -1 : 1)), [notes, said.items, care.items, t]);
  if (!now || !said.items || !care.items || !then.items) return <div className="min-h-80" />;
  const old = all.filter((o) => now - Date.parse(o.at) >= age * D), first = all[0], back = first ? new Date(Date.parse(first.at) + age * D) : null, new2 = new Map(then.items.map((i) => [i.ref, i]));
  const keep = async (id: string) => { const a = text.trim().slice(0, 1500), ok = a ? await then.put(id, { a }, new Date().toISOString()) : (await then.drop(id), true); setBad(!ok); if (ok) { setOpen(""); track("mdays.then"); } };
  return (
    <section>
      <h2 className={H2}>{t("yearT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("yearX")}</p>
      {all.length > 0 && <div role="group" aria-label={t("older")} className="mt-7 flex flex-wrap items-center gap-2.5"><span className="mr-1 text-[16px] opacity-80">{t("older")}</span>{AGES.map((d) => <button key={d} type="button" aria-pressed={age === d} onClick={() => setAge(d)} className={cn("min-h-12 rounded-full border px-5 text-[16px]", age === d ? "border-gold bg-gold/15" : cn(line, "hover:border-gold"))}>{t(`age.${d}`)}</button>)}</div>}
      {!all.length ? <div className={cn("mt-9 rounded-[26px] border p-6 sm:p-10", line)}><p className="font-display text-[clamp(1.5rem,3.4vw,2rem)] leading-snug">{t("none")}</p><div className="mt-5 flex flex-wrap gap-x-7 gap-y-2 text-[16.5px]"><Link href={app ? "/hovapp/oracle" : "/matrix#questions"} className="inline-flex min-h-12 items-center underline underline-offset-[6px] hover:text-gold">{t("toDiary")}</Link><Link href={app ? "/hovapp/matrix-days?part=aloud" : "/matrix/days?part=aloud"} onClick={(e) => { e.preventDefault(); location.assign(`${location.pathname}?part=aloud`); }} className="inline-flex min-h-12 items-center underline underline-offset-[6px] hover:text-gold">{t("toAloud")}</Link></div></div>
      : !old.length ? <p className="mt-9 max-w-2xl font-display text-[clamp(1.5rem,3.4vw,2rem)] leading-snug">{t("soon", { day: day(back!) })}</p>
      : <ol className={cn("mt-9 border-b", line)}>{old.map((o) => { const fresh = new2.get(o.id), on = open === o.id; return (
        <li key={o.id} className={cn("grid gap-x-9 gap-y-5 border-t py-9 md:grid-cols-[84px_minmax(0,1fr)]", line)}><DoorCard n={o.n} app={app} sizes="88px" className="w-[70px] md:w-full" /><div className="min-w-0"><p className="text-[15.5px] text-gold"><CardName t={arc.name(o.n)} /></p><h3 className="mt-1 font-display text-[clamp(1.4rem,3.2vw,1.85rem)] leading-tight">{o.q}</h3>
          <div className="mt-5 grid gap-6 lg:grid-cols-2"><blockquote className="rounded-[20px] bg-[#F4ECDF] p-5 text-[#3b2b30] sm:p-6"><p className="text-[15.5px] text-[#8a5a2c]">{day(o.at)}</p>{o.a && <p className="mt-2 text-[17.5px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{o.a}</p>}{o.v && <VoicePlay id={o.v} />}</blockquote>
            <div className={cn("rounded-[20px] border p-5 sm:p-6", line)}><p className="text-[15.5px] text-gold">{fresh && !on ? day(fresh.at) : t("today")}</p>
              {on ? <><label className="sr-only" htmlFor={`then-${o.id}`}>{t("changed")}</label><textarea id={`then-${o.id}`} autoFocus rows={4} maxLength={1500} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("changed")} className={cn("mt-2 block w-full resize-y rounded-xl border bg-transparent px-4 py-3 text-[17.5px] leading-relaxed outline-none focus:border-gold", line)} />{bad && <p role="alert" className="mt-2 text-[16px] text-red-700 dark:text-red-300">{tm("failed")}</p>}<button type="button" onClick={() => void keep(o.id)} className={cn(GOLD_BTN, "mt-4")}>{t("keep")}</button></>
              : <>{fresh && <p className="mt-2 text-[17.5px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{fresh.data.a}</p>}<button type="button" onClick={() => { setOpen(o.id); setText(fresh?.data.a ?? ""); setBad(false); }} className="mt-1 min-h-12 text-left text-[17px] underline underline-offset-[6px] hover:text-gold">{t(fresh ? "edit" : "changed")}</button></>}</div></div></div></li>); })}</ol>}
      <Kept signed={then.signed} where={then.where} app={app} here={app ? "/hovapp/matrix-days?part=year" : "/matrix/days?part=year"} className="mt-7" />
    </section>
  );
}
