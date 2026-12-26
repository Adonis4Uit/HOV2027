"use client";
// E97 (switch «numberDreams»): a number seen in a dream, where it was, and what it has to do with her date. The ones she keeps make a small diary.
import { useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";
import { rememberBirth, useBirth } from "@/components/auth/useBirth";
import { useDay } from "@/components/matrix-deep/bits";
import { GOLD_BTN, H2, Kept, lineOf } from "@/components/mine/kit";
import type { NumTexts } from "@/lib/brain/number-deep";
import { cn } from "@/lib/cn";
import { useItems } from "@/lib/my-items";
import { dreamNumber } from "@/lib/number-deep";
import { numberBond, numerology } from "@/lib/numerology";
import { track } from "@/lib/track";
import { Path } from "./bits";

const FORMS = ["clock", "door", "phone", "money", "date", "many", "said"] as const;
type Form = (typeof FORMS)[number];
type Dream = { v: string; f?: Form; t?: string };
export function NumberDreams({ texts: x, app }: { texts: NumTexts; app?: boolean }) {
  const t = useTranslations("NumberDreams"), tm = useTranslations("Mine"), id = useId(), birth = useBirth(), day = useDay(), line = lineOf(app), { items, put, drop, where, signed } = useItems<Dream>("dreamnum"), [raw, setRaw] = useState(""), [form, setForm] = useState<Form | null>(null), [note, setNote] = useState(""), [now, setNow] = useState<Date | null>(null), [kept, setKept] = useState(""), [bad, setBad] = useState(false);
  useEffect(() => setNow(new Date()), []);
  const date = birth.ready && /^(19|20)\d{2}-\d{2}-\d{2}$/.test(birth.date) ? birth.date : null, r = now ? dreamNumber(raw, date, now) : null, life = date ? numerology(date).lifePath : 0, bond = r && r.n && life && !r.links.length ? numberBond(r.n, life) : null, before = r ? (items ?? []).filter((i) => i.data.v === r.v && i.ref !== kept) : [];
  const keep = async () => { if (!r) return; const ref = kept || `${Date.now()}`, ok = await put(ref, { v: r.v, ...(form ? { f: form } : {}), ...(note.trim() ? { t: note.trim().slice(0, 600) } : {}) }); setBad(!ok); if (ok) { setKept(ref); if (!kept) track("ndream.kept"); } };
  const fresh = (v: string) => { setRaw(v.replace(/[^\d:.,/ -]/g, "").slice(0, 14)); setKept(""); setNote(""); };
  return (
    <div className="space-y-14 md:space-y-20">
      <Opening2 title={t("title")} lead={t("lead")} v={raw.replace(/\D/g, "").slice(0, 6)}>
        <form className="mt-8 max-w-md" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); if (r) { track("ndream.read"); document.getElementById(`${id}r`)?.scrollIntoView({ behavior: "smooth", block: "start" }); } }}><label htmlFor={`${id}v`} className="block text-[16px] text-white/80">{t("field")}</label><input id={`${id}v`} value={raw} inputMode="numeric" autoComplete="off" enterKeyHint="done" placeholder="04:44" onChange={(e) => fresh(e.target.value)} className="mt-2 block h-20 w-full rounded-2xl border border-white/25 bg-white/[0.05] px-5 font-display text-[2.6rem] text-white outline-none placeholder:text-white/25 focus:border-[#C9A46A]" /></form>
      </Opening2>
      {r && <section id={`${id}r`} className="scroll-mt-28">
        <div className="grid items-start gap-x-12 gap-y-6 md:grid-cols-[minmax(0,3fr)_minmax(0,7fr)]"><div><p className="font-display text-[8rem] leading-[0.78] text-gold">{r.n}</p>{r.path.length > 1 && <p className="mt-6 text-[19px]"><Path p={r.path} /></p>}</div>
          <div className="min-w-0"><p key={r.n} className="hov-two-in font-display text-[clamp(1.6rem,3.6vw,2.3rem)] leading-snug">{x.say[`dream.${r.n}`]}</p>
            <h2 className="mt-9 text-[17px] opacity-80">{t("whereT")}</h2><div role="group" aria-label={t("whereT")} className="mt-3 flex flex-wrap gap-2.5">{FORMS.map((k) => <button key={k} type="button" aria-pressed={form === k} onClick={() => { setForm(form === k ? null : k); }} className={cn("min-h-12 rounded-full border px-5 text-[16.5px]", form === k ? "border-gold bg-gold/15" : cn(line, "hover:border-gold"))}>{t(`form.${k}`)}</button>)}</div>
            {form && <p key={form} className="hov-two-in mt-5 text-[18px] leading-[1.65]">{x.say[`form.${form}`]}</p>}</div></div>
        {r.n > 0 && <div className={cn("mt-11 border-t pt-8", line)}><h2 className={H2}>{t("youT")}</h2>{date ? <div className="mt-4 max-w-3xl space-y-3 text-[18px] leading-[1.65]">{r.links.length ? r.links.map((k) => <p key={k}>{x.say[`link.${k}`]}</p>) : <><p>{x.say["link.none"]}</p>{(bond === "friends" || bond === "challenge") && <p>{x.say[`link.${bond}`]}</p>}</>}</div> : <BirthLine onSet={(d) => rememberBirth({ date: d, time: "", city: null })} />}</div>}
        {before.length > 0 && <p className={cn("mt-8 border-t pt-7 font-display text-[clamp(1.4rem,3vw,1.9rem)] leading-snug", line)}>{t("again", { n: before.length + 1, day: day(before.at(-1)!.at) })}</p>}
        <div className={cn("mt-11 rounded-[26px] border p-6 sm:p-9", line)}><label htmlFor={`${id}t`} className="block font-display text-[1.6rem] leading-tight">{t("noteT")}</label><textarea id={`${id}t`} rows={3} maxLength={600} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("notePh")} className={cn("mt-4 block w-full resize-y rounded-2xl border bg-transparent px-4 py-3 text-[17.5px] leading-relaxed outline-none focus:border-gold", line)} />{bad && <p role="alert" className="mt-3 text-[16px] text-red-700 dark:text-red-300">{tm("failed")}</p>}<div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2"><button type="button" onClick={() => void keep()} className={GOLD_BTN}>{t(kept ? "update" : "keep")}</button>{kept && <span role="status" className="text-[16px] opacity-80">{t("kept")}</span>}</div></div>
      </section>}
      {!!items?.length && <section><h2 className={H2}>{t("diaryT")}</h2><ul className={cn("mt-7 border-b", line)}>{items.map((i) => <li key={i.ref} className={cn("grid grid-cols-[minmax(76px,auto)_minmax(0,1fr)] gap-x-7 border-t py-6 sm:grid-cols-[150px_minmax(0,1fr)]", line)}><button type="button" onClick={() => { setRaw(i.data.v); setForm(i.data.f ?? null); setNote(i.data.t ?? ""); setKept(i.ref); window.setTimeout(() => document.getElementById(`${id}r`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); }} className="self-start text-left font-display text-[2.4rem] leading-none text-gold [overflow-wrap:anywhere] hover:underline">{i.data.v}</button><div className="min-w-0"><p className="text-[15.5px] opacity-70">{day(i.at)}{i.data.f ? ` · ${t(`form.${i.data.f}`)}` : ""}</p>{i.data.t && <p className="mt-1.5 max-w-2xl text-[17.5px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{i.data.t}</p>}<button type="button" onClick={() => { void drop(i.ref); if (kept === i.ref) setKept(""); }} className="min-h-11 text-[15.5px] underline underline-offset-[6px] opacity-80 hover:text-gold">{tm("remove")}</button></div></li>)}</ul></section>}
      <Kept signed={signed} where={where} app={app} here={app ? "/hovapp/number-dreams" : "/numerology/dreams"} />
    </div>
  );
}
function BirthLine({ onSet }: { onSet: (d: string) => void }) { const t = useTranslations("NumberDreams"), id = useId(); return <p className="mt-4 text-[17.5px] leading-relaxed"><label htmlFor={id}>{t("noDate")}</label><input id={id} type="date" min="1920-01-01" max={new Date().toISOString().slice(0, 10)} onChange={(e) => { if (/^(19|20)\d{2}-/.test(e.target.value)) onSet(e.target.value); }} className="mt-3 block h-14 w-full max-w-xs rounded-xl border border-current/25 bg-transparent px-4 text-[17px]" /></p>; }
/** The dark room and the moon that carries the number while she writes it. */
function Opening2({ title, lead, v, children }: { title: string; lead: string; v: string; children: React.ReactNode }) {
  return <div className="relative overflow-hidden rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#22305c_0%,#0d0f1f_62%)] p-6 text-[#F3E9DD] sm:p-10 lg:p-14"><div className="grid items-center gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]"><div className="min-w-0"><h1 className="font-display text-[clamp(2.7rem,8.5vw,5rem)] leading-[0.95] text-balance">{title}</h1><p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{lead}</p>{children}</div>
    <svg viewBox="0 0 400 400" aria-hidden className="mx-auto w-full max-w-[380px]"><circle cx="200" cy="200" r="182" fill="#E6D9BE" fillOpacity=".07" /><circle cx="200" cy="200" r="150" fill="#E6D9BE" fillOpacity=".08" /><circle cx="200" cy="200" r="118" fill="#EBDFC6" />{[[158, 150, 16], [248, 168, 10], [232, 262, 20], [150, 246, 9], [196, 128, 6]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#d6c7a4" />)}<text x="200" y="200" dominantBaseline="central" textAnchor="middle" fontSize={v.length > 4 ? 58 : v.length > 2 ? 84 : 132} fill="#1b2340" className="font-display">{v || "?"}</text></svg></div></div>;
}
