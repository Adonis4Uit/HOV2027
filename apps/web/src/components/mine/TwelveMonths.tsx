"use client";
// Idea 30 of N48 (switch «twelveMonths»): the energy of the next twelve months from the Destiny Matrix (arcanum of the year + number of the month) with one
// advice each, and the personal month of numerology. To the calendar of the phone (.ics) or in a PDF. On /matrix and in the app (/hovapp/months).
import { CardName } from "@/components/matrix/CardName";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { BornForm, H2, lineOf, useBorn } from "@/components/cycles/kit";
import { download } from "@/components/cycles/save";
import { Icon } from "@/components/icons/Icon";
import { useArcTexts } from "@/components/matrix/Side";
import { cn } from "@/lib/cn";
import { arcana, personalCycles, yearArcanum } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";
import { MiniCard, useCardName } from "./kit";

type Month = { y: number; m: number; card: number; pm: number };
/** Twelve months from the one of `on`: month 0–11, its arcanum and its personal number. */
export const monthsOf = (birth: string, on: Date): Month[] => Array.from({ length: 12 }, (_, i) => { const d = new Date(on.getFullYear(), on.getMonth() + i, 1), y = d.getFullYear(), m = d.getMonth(); return { y, m, card: arcana(yearArcanum(birth, y) + m + 1), pm: personalCycles(birth, d).month }; });

export function TwelveMonths({ app, page }: { app?: boolean; /** On its own page the title is the title of the page. */ page?: boolean }) {
  const t = useTranslations("TwelveMonths"), te = useTranslations("MatrixPro"), tb = useTranslations("Born"), fmt = useFormatter(), locale = useLocale(), lang = pickLang(locale), b = useBorn(), { name } = useCardName(), [now, setNow] = useState<Date | null>(null), T = page ? "h1" : "h2", line = lineOf(app);
  useEffect(() => setNow(new Date()), []);
  const list = useMemo(() => (b.born && now ? monthsOf(b.born.date, now) : null), [b.born, now]), cur = list?.[0];
  const mon = (x: Month) => fmt.dateTime(new Date(Date.UTC(x.y, x.m, 15)), { month: "long", year: "numeric", timeZone: "UTC" }), light = (x: Month) => te(`energy.${x.card}.light` as "energy.1.light"), advice = (x: Month) => te(`energy.${x.card}.advice` as "energy.1.advice"), pm = (x: Month) => t("pm", { n: x.pm, text: t(`p.${x.pm}` as "p.1") });
  // F32: what the month favours and what can wait (texts of the brain, asked once).
  const book = useArcTexts(), two = (x: Month) => (["fav", "wait"] as const).map((k) => ({ k, s: book?.[x.card]?.[k] ?? "" })).filter((r) => r.s);
  const more = (x: Month) => two(x).map((r) => `${t(r.k)} ${r.s}.`).join("\n");
  const ics = () => {
    if (!list) return;
    const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n"), day = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10).replace(/-/g, ""), fold = (s: string) => { const out: string[] = []; let row = ""; for (const c of s) { if (new TextEncoder().encode(row + c).length > 73) { out.push(row); row = ` ${c}`; } else row += c; } return [...out, row].join("\r\n"); };
    const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//House of Venus//Months//EN", "CALSCALE:GREGORIAN", ...list.flatMap((x) => ["BEGIN:VEVENT", `UID:hov-month-${x.y}-${x.m + 1}@houseofvenus.pl`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`, `DTSTART;VALUE=DATE:${day(x.y, x.m, 1)}`, `DTEND;VALUE=DATE:${day(x.y, x.m, 2)}`, `SUMMARY:${esc(t("icsTitle", { card: name({ n: x.card }) }))}`, `DESCRIPTION:${esc(`${light(x)} ${advice(x)}\n${more(x)}\n${pm(x)}`)}`, "TRANSP:TRANSPARENT", "END:VEVENT"]), "END:VCALENDAR"];
    download(new Blob([L.map(fold).join("\r\n") + "\r\n"], { type: "text/calendar" }), "house-of-venus-months.ics"); track("months.ics");
  };
  const pdf = async () => {
    if (!list || !b.born) return;
    const { downloadPdf } = await import("@/lib/pdf/download");
    await downloadPdf({ title: t("title"), kicker: "House of Venus", subtitle: fmt.dateTime(new Date(`${b.born.date}T12:00:00Z`), { dateStyle: "long", timeZone: "UTC" }), body: [...list.map((x) => `### ${mon(x)}\n\n**${x.card} · ${name({ n: x.card })}**\n\n${light(x)}\n\n${t("advice")}: ${advice(x)}\n\n${more(x).replace("\n", "\n\n")}\n\n${pm(x)}`), "---", t("how")].join("\n\n"), lang, footer: "House of Venus · houseofvenus.pl", file: "house-of-venus-months" }); track("months.pdf");
  };
  const act = "inline-flex min-h-13 items-center gap-3 rounded-full border px-6 text-[16px] transition-colors hover:border-[#C9A46A]";
  return (
    <div>
      <div className="relative overflow-hidden rounded-[26px] p-6 text-[#F3E9DD] sm:p-10 lg:p-14" style={{ background: "radial-gradient(120% 90% at 85% 0%, #43203f 0%, #160d14 60%)" }}>
        <T className="max-w-3xl font-display text-[clamp(2.5rem,7.4vw,4.4rem)] leading-[0.96] text-balance">{t("title")}</T>
        <p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{t("lead")}</p>
        {!cur || b.edit ? <BornForm b={b} button={t("go")} dateOnly /> : null}
        {cur && <div className="mt-9 grid items-center gap-7 border-t border-white/12 pt-9 sm:grid-cols-[minmax(130px,220px)_minmax(0,1fr)] sm:gap-10">
          <div className="w-[46%] sm:w-full"><MiniCard c={{ n: cur.card }} sizes="220px" /></div>
          <div className="min-w-0"><p className="text-[16.5px] text-white/75">{t("now")}: {mon(cur)}</p><p className="mt-2 font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1]"><CardName t={name({ n: cur.card })} /></p><p className="mt-4 max-w-xl text-[17.5px] leading-relaxed text-white/85">{light(cur)}</p><p className="mt-4 max-w-xl font-display text-[1.6rem] leading-snug text-[#E8CB8F]">{advice(cur)}</p>{two(cur).length > 0 && <dl className="mt-5 grid max-w-2xl gap-x-9 gap-y-4 border-t border-white/12 pt-5 sm:grid-cols-2">{two(cur).map((r) => <div key={r.k}><dt className="text-[15.5px] text-white/70">{t(r.k)}</dt><dd className="mt-1 text-[17px] leading-relaxed">{r.s}</dd></div>)}</dl>}<p className="mt-4 text-[16px] text-white/75">{pm(cur)}</p>
            {!b.edit && <button type="button" onClick={() => b.setEdit(true)} className="mt-4 inline-flex min-h-12 items-center text-[16px] text-[#E8CB8F] underline underline-offset-[6px]">{tb("change")}</button>}</div>
        </div>}
      </div>
      {list && <>
        <h3 className={cn(H2, "mt-14 md:mt-20")}>{t("next")}</h3>
        <ol className="mt-7 grid gap-x-14 md:grid-cols-2">
          {list.slice(1).map((x) => <li key={`${x.y}-${x.m}`} className={cn("grid grid-cols-[72px_minmax(0,1fr)] gap-5 border-t py-6 sm:grid-cols-[92px_minmax(0,1fr)]", line)}><MiniCard c={{ n: x.card }} alt={false} sizes="92px" className="self-start" /><div className="min-w-0"><p className="text-[15.5px] opacity-75 first-letter:uppercase">{mon(x)}</p><p className="mt-0.5 font-display text-[1.55rem] leading-tight"><CardName t={name({ n: x.card })} /></p><p className="mt-2 text-[16.5px] leading-relaxed">{advice(x)}</p>{two(x).map((r) => <p key={r.k} className="mt-1.5 text-[16px] leading-relaxed"><span className="opacity-70">{t(r.k)}</span> {r.s}</p>)}<p className="mt-1.5 text-[15px] opacity-70">{pm(x)}</p></div></li>)}
        </ol>
        <div className="mt-8 flex flex-wrap gap-3"><button type="button" onClick={ics} className={cn(act, line)}><Icon name="star" className="h-4 w-4 text-gold" />{t("ics")}</button><button type="button" onClick={() => void pdf()} className={cn(act, line)}><Icon name="upload" className="h-4 w-4 rotate-180 text-gold" />{t("pdf")}</button></div>
        <p className="mt-5 max-w-2xl text-[15px] leading-relaxed opacity-70">{t("how")}</p>
      </>}
    </div>
  );
}
