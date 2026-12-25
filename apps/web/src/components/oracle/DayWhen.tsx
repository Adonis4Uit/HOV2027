"use client";
// C27 (switch «dayWhen»): the number of a day that counted (wedding, move, first job), what it left, its next anniversary. The dates are kept.
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { GOLD_BTN, H2, INPUT, Kept, lineOf, Opening } from "@/components/mine/kit";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { newRef, useItems } from "@/lib/my-items";
import { reduce } from "@/lib/numerology";
import { track } from "@/lib/track";

const E = ["wedding", "move", "job", "met", "baby", "left", "trip", "shop"] as const;
type Kind = (typeof E)[number];
type Kept1 = { date: string; e: Kind; name?: string };
const okDate = (s: string) => /^(19|20)\d{2}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)), sum = (s: string) => [...s.replace(/\D/g, "")].reduce((a, d) => a + Number(d), 0);
const numberOf = (date: string) => reduce(sum(date));
/** «1+9+9+0+… = 28 = 10 = 1»: every step, so she can check it on paper. */
const steps = (date: string) => { const out = [[...date.replace(/\D/g, "")].filter((d) => d !== "0").join(" + ")]; let v = sum(date); out.push(String(v)); while (v > 9 && ![11, 22, 33].includes(v)) { v = sum(String(v)); out.push(String(v)); } return out.join(" = "); };

export function DayWhen({ app }: { app?: boolean }) {
  const t = useTranslations("DayWhen"), tm = useTranslations("Mine"), f = useFormatter(), id = useId(), { items, put, drop, where, signed } = useItems<Kept1>("day_when"), box = useRef<HTMLDivElement>(null), line = lineOf(app);
  const [e, setE] = useState<Kind>("wedding"), [date, setDate] = useState(""), [name, setName] = useState(""), [show, setShow] = useState<(Kept1 & { ref?: string }) | null>(null), [today, setToday] = useState(""), [bad, setBad] = useState(false);
  useEffect(() => setToday(new Date().toLocaleDateString("sv-SE")), []);
  const long = (iso: string) => f.dateTime(new Date(`${iso}T12:00:00Z`), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }), title = (x: Kept1) => x.name || t(`e.${x.e}`);
  const open = (x: Kept1 & { ref?: string }) => { setBad(false); setShow(x); window.setTimeout(() => box.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };
  const go = (ev: React.FormEvent) => { ev.preventDefault(); if (!okDate(date)) return; track("daywhen.show"); open({ date, e, ...(name.trim() ? { name: name.trim().slice(0, 60) } : {}) }); };
  const n = show ? numberOf(show.date) : 0, kept = !!show && !!items?.some((x) => x.data.date === show.date && x.data.e === show.e && (x.data.name ?? "") === (show.name ?? ""));
  // The next time that day comes back, and the number of the year that begins there.
  const back = (() => { if (!show || !today || show.date > today) return null; const [, m, d] = show.date.split("-").map(Number) as [number, number, number]; let y = Number(today.slice(0, 4)); const at = (k: number) => new Date(Date.UTC(k, m - 1, d, 12)).toISOString().slice(0, 10); if (at(y) < today) y++; return { iso: at(y), n: reduce(reduce(d) + reduce(m) + reduce(sum(String(y))), false) }; })();
  const years = show && today ? Number(today.slice(0, 4)) - Number(show.date.slice(0, 4)) - (today.slice(5) < show.date.slice(5) ? 1 : 0) : 0;
  const list = (items ?? []).filter((x) => okDate(x.data.date) && E.includes(x.data.e)).sort((a, b) => (a.data.date < b.data.date ? -1 : 1)), top = [...list.reduce((m, x) => m.set(numberOf(x.data.date), (m.get(numberOf(x.data.date)) ?? 0) + 1), new Map<number, number>())].sort((a, b) => b[1] - a[1])[0];
  const keep = async () => { if (!show || kept) return; const { ref: _r, ...data } = show; if (await put(newRef(), data)) track("daywhen.keep"); else setBad(true); };
  return (
    <div className="space-y-16 md:space-y-24">
      <Opening pic="day" title={t("title")} lead={t("lead")} glow="#2c3f38">
        <form onSubmit={go} className="mt-9 max-w-3xl">
          <fieldset><legend className="text-[16px] text-white/80">{t("pick")}</legend><div className="mt-3 flex flex-wrap gap-2">{E.map((k) => <label key={k} className={cn("flex min-h-12 cursor-pointer items-center rounded-full border px-5 text-[16px] transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#C9A46A]", e === k ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25 hover:border-[#C9A46A]")}><input type="radio" name={`${id}e`} checked={e === k} onChange={() => setE(k)} className="sr-only" />{t(`e.${k}`)}</label>)}</div></fieldset>
          <div className="mt-6 grid gap-5 sm:grid-cols-2"><div><label htmlFor={`${id}d`} className="text-[15px] text-white/80">{t("date")}</label><input id={`${id}d`} type="date" required min="1900-01-01" max="2099-12-31" value={date} onChange={(x) => setDate(x.target.value)} className={INPUT} /></div><div><label htmlFor={`${id}n`} className="text-[15px] text-white/80">{t("own")}</label><input id={`${id}n`} value={name} maxLength={60} placeholder={t("ownPh")} onChange={(x) => setName(x.target.value)} className={INPUT} /></div></div>
          <button type="submit" className={cn(GOLD_BTN, "mt-7")}>{t("go")}<Icon name="arrow" className="h-4 w-4" /></button>
        </form>
      </Opening>

      {show && <section ref={box} className="scroll-mt-28" aria-live="polite">
        <div className="grid gap-x-14 gap-y-8 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
          <div><p className="font-display text-[clamp(8rem,34vw,15rem)] leading-[0.78] text-gold tabular-nums">{n}</p><p className="mt-6 text-[15px] leading-relaxed opacity-70">{t("how", { sum: steps(show.date) })}</p></div>
          <div className="min-w-0">
            <h2 className={H2}>{title(show)}</h2>
            <p className="mt-3 text-[17px] opacity-80">{t("on", { date: long(show.date), n })}</p>
            <p className="mt-1 text-[17px] opacity-80">{show.date > today ? t("ahead") : t("ago", { n: years })}</p>
            <p className="mt-7 font-display text-[2.1rem] leading-tight">{t(`n.${n}.n` as "n.1.n")}</p>
            <dl className="mt-5 space-y-5 text-[17.5px] leading-relaxed"><div><dt className="text-[15.5px] text-gold">{t("left")}</dt><dd>{t(`n.${n}.l` as "n.1.l")}</dd></div><div><dt className="text-[15.5px] text-gold">{t("care")}</dt><dd>{t(`n.${n}.c` as "n.1.c")}</dd></div></dl>
            <p className={cn("mt-6 border-t pt-6 text-[17.5px] leading-relaxed", line)}>{t(`x.${show.e}`)}</p>
            {back && <p className="mt-3 text-[17.5px] leading-relaxed">{t("again", { date: long(back.iso), n: back.n })}</p>}
            <button type="button" onClick={() => void keep()} disabled={kept} className={cn(GOLD_BTN, "mt-7 disabled:opacity-100")}>{t(kept ? "kept" : "keep")}{kept && <Icon name="check" className="h-4 w-4" />}</button>
            {bad && <p role="alert" className="mt-3 text-[16px]">{tm("failed")}</p>}
          </div>
        </div>
      </section>}

      {list.length > 0 && <section>
        <h2 className={H2}>{t("mineT")}</h2>
        {top && top[1] > 1 && <p className="mt-4 max-w-2xl font-display text-[1.5rem] leading-snug text-gold">{t("same", { n: top[0], k: top[1] })}</p>}
        <ul className={cn("mt-7 border-b", line)}>{list.map((x) => <li key={x.ref} className={cn("grid grid-cols-[3.6rem_minmax(0,1fr)_3rem] items-center gap-x-4 border-t py-3", line)}><span className="font-display text-[2.4rem] leading-none text-gold tabular-nums">{numberOf(x.data.date)}</span><button type="button" onClick={() => open(x.data)} className="min-h-14 min-w-0 text-left"><span className="block font-display text-[1.4rem] leading-tight [overflow-wrap:anywhere]">{title(x.data)}</span><span className="text-[15px] opacity-70">{long(x.data.date)}</span></button><button type="button" onClick={() => void drop(x.ref)} aria-label={t("remove", { name: title(x.data) })} className="grid h-12 w-12 place-items-center rounded-full opacity-65 hover:opacity-100"><Icon name="close" className="h-4 w-4" /></button></li>)}</ul>
        <Kept signed={signed} where={where} app={app} here={app ? "/hovapp/day" : "/numerology/day-when"} className="mt-5" />
      </section>}
    </div>
  );
}
