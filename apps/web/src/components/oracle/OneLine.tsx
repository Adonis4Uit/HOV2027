"use client";
// C16 (switch «skyOneLine»): the sky in one line. Today's sentence large, the archive of the year month by month, and the sentence of any day.
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { GOLD_BTN, H2, lineOf, MoonDisc } from "@/components/cycles/kit";
import { savePicture, serifOf } from "@/components/cycles/save";
import { storyPicture } from "@/components/cycles/story";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { cn } from "@/lib/cn";
import { skySentence, warsawIso, type SkyOwn, type SkySentence } from "@/lib/sky-sentence";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";

export function OneLine({ first, own, app }: { /** The day on the server, for the first picture. */ first: string; own: SkyOwn; app?: boolean }) {
  const t = useTranslations("SkyLineDay"), ts = useTranslations("SignsIn"), f = useFormatter(), lang = pickLang(useLocale()), id = useId(), head = useRef<HTMLHeadingElement>(null), line = lineOf(app);
  const [today, setToday] = useState(first), [year, setYear] = useState(Number(first.slice(0, 4))), [month, setMonth] = useState(Number(first.slice(5, 7))), [any, setAny] = useState(""), [ok, setOk] = useState(false);
  useEffect(() => { const d = warsawIso(); setToday(d); if (d.slice(0, 7) !== first.slice(0, 7)) { setYear(Number(d.slice(0, 4))); setMonth(Number(d.slice(5, 7))); } }, [first]);
  const say = (s: SkySentence) => own[s.iso]?.[lang] ?? t(s.text as "back.0"), why = (s: SkySentence) => t(`why.${s.why}` as "why.moon", { sign: ts(s.sign) }), long = (iso: string) => f.dateTime(new Date(`${iso}T12:00:00Z`), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const now = skySentence(today), thisYear = Number(today.slice(0, 4)), last = (m: number) => new Date(Date.UTC(year, m, 0)).getUTCDate(), two = (n: number) => String(n).padStart(2, "0"), shut = (m: number) => `${year}-${two(m)}-01` > today;
  const days = Array.from({ length: last(month) }, (_, i) => `${year}-${two(month)}-${two(i + 1)}`).filter((d) => d <= today).reverse();
  const go = (y: number) => { setYear(y); if (y === thisYear && `${y}-${two(month)}-01` > today) setMonth(Number(today.slice(5, 7))); };
  const picked = /^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(any) && !Number.isNaN(Date.parse(any)) ? skySentence(any) : null;
  const picture = async (s: SkySentence) => { track("skyline.picture"); await savePicture(await storyPicture({ serif: serifOf(head.current), kicker: long(s.iso), rows: [{ text: say(s) }], foot: why(s), moon: s.angle }), `hov-${s.iso}`, "jpg"); };
  const share = async (s: SkySentence) => {
    track("skyline.share"); const text = say(s);
    if (navigator.share) { try { await navigator.share({ text, url: location.href.split(/[?#]/)[0] }); return; } catch (e) { if ((e as Error).name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(text); setOk(true); window.setTimeout(() => setOk(false), 1800); } catch { /* blocked */ }
  };
  const plain = "inline-flex min-h-12 items-center gap-2.5 text-[16.5px] underline underline-offset-[6px]";
  return (
    <div className="space-y-16 md:space-y-24">
      <div className="relative overflow-hidden rounded-[26px] bg-[radial-gradient(120%_100%_at_80%_0%,#33244f_0%,#120b16_64%)] p-6 text-[#F3E9DD] sm:p-10 lg:p-16">
        <div className="grid items-center gap-9 md:grid-cols-[minmax(0,8fr)_minmax(0,3fr)] md:gap-14">
          <div className="min-w-0">
            <h1 className="text-[17px] text-white/75">{t("title")}</h1>
            <p className="mt-6 text-[17px] text-[#E8CB8F]"><time dateTime={today}>{long(today)}</time></p>
            <p ref={head} className="mt-3 font-display text-[clamp(2.4rem,7.6vw,5.2rem)] leading-[1.02] text-balance">{say(now)}</p>
            <p className="mt-6 flex items-center gap-3 text-[16.5px] text-white/80"><SignGlyph sign={now.sign} variant="line" className="h-7 w-7 text-[#E8CB8F]" />{why(now)}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-2"><button type="button" onClick={() => void share(now)} className={GOLD_BTN}>{t(ok ? "copied" : "share")}{ok && <Icon name="check" className="h-4 w-4" />}</button><button type="button" onClick={() => void picture(now)} className={cn(plain, "text-[#E8CB8F]")}>{t("picture")}</button></div>
          </div>
          <MoonDisc angle={now.angle} label="" className="mx-auto w-36 md:w-full md:max-w-64" />
        </div>
      </div>

      <section>
        <h2 className={H2}>{t("yearT")}</h2>
        <p className="mt-4 max-w-xl text-[17.5px] leading-relaxed opacity-80">{t("yearLead")}</p>
        <div className="mt-7 flex items-center gap-5"><button type="button" aria-label={t("prev")} disabled={year <= 2020} onClick={() => go(year - 1)} className={cn("grid h-12 w-12 place-items-center rounded-full border disabled:opacity-30", line)}><Icon name="arrow" className="h-4 w-4 rotate-180" /></button><span className="font-display text-[2rem] tabular-nums" aria-live="polite">{year}</span><button type="button" aria-label={t("next")} disabled={year >= thisYear} onClick={() => go(year + 1)} className={cn("grid h-12 w-12 place-items-center rounded-full border disabled:opacity-30", line)}><Icon name="arrow" className="h-4 w-4" /></button></div>
        <div className="mt-6 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">{Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <button key={m} type="button" disabled={shut(m)} aria-pressed={m === month} onClick={() => setMonth(m)} className={cn("min-h-12 rounded-full border px-1 text-[15.5px] transition-colors disabled:opacity-30", m === month ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : cn(line, "hover:border-[#C9A46A]"))}>{f.dateTime(new Date(Date.UTC(2026, m - 1, 15)), { month: "short", timeZone: "UTC" })}</button>)}</div>
        <ol className={cn("mt-8 border-b", line)}>{days.map((d) => { const s = skySentence(d); return (
          <li key={d} className={cn("grid grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-x-4 border-t py-5 md:grid-cols-[4rem_minmax(0,1fr)_minmax(0,17rem)] md:gap-x-8", line)}><time dateTime={d} className="font-display text-[1.7rem] leading-none text-gold tabular-nums">{Number(d.slice(8))}</time><p className="font-display text-[clamp(1.35rem,3.4vw,1.75rem)] leading-snug">{say(s)}</p><p className="col-start-2 mt-1.5 text-[15px] opacity-70 md:col-start-3 md:mt-0 md:text-right">{why(s)}</p></li>); })}</ol>
      </section>

      <section className="rounded-[24px] bg-[#F4ECDF] p-6 text-[#2A1A20] sm:p-10">
        <h2 className={H2}>{t("born")}</h2><p className="mt-3 max-w-xl text-[17.5px] leading-relaxed">{t("bornT")}</p>
        <label htmlFor={id} className="mt-6 block text-[15px]">{t("day")}</label>
        <input id={id} type="date" value={any} min="1900-01-01" max={today} onChange={(e) => setAny(e.target.value)} className="mt-2 block h-14 w-full max-w-xs rounded-xl border border-black/25 bg-white/70 px-4 text-[17px] outline-none focus:border-[#8a6a3a]" />
        {picked && <div aria-live="polite" className="mt-8 border-t border-black/15 pt-7"><p className="text-[16px] text-[#8a6a3a]">{f.dateTime(new Date(`${picked.iso}T12:00:00Z`), { dateStyle: "full", timeZone: "UTC" })}</p><p className="mt-2 max-w-3xl font-display text-[clamp(1.9rem,5.4vw,3.2rem)] leading-[1.08] text-balance">{say(picked)}</p><p className="mt-3 text-[16px] opacity-75">{why(picked)}</p><button type="button" onClick={() => void picture(picked)} className={cn(plain, "mt-3")}>{t("picture")}</button></div>}
      </section>
    </div>
  );
}
