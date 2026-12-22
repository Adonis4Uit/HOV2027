"use client";
// Idea 66 (22/12): the four peaks of a life and the test of each one. Worked out in the browser from the birth date.
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { offerBirth, useBirth } from "@/components/auth/useBirth";
import { useOracle } from "@/components/matrix/OracleProvider";
import { cn } from "@/lib/cn";
import { ageOn, lifePeaks, reduce } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";

const PeaksStage = dynamic(() => import("./PeaksStage").then((m) => m.PeaksStage), { ssr: false });
const SAMPLE = "1990-06-06";

export function LifePeaks() {
  const t = useTranslations("LifePeaks");
  const { meaning } = useOracle();
  const lang = pickLang(useLocale());
  const birth = useBirth();
  const [date, setDate] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  useEffect(() => setNow(new Date()), []);
  useEffect(() => { if (birth.ready && birth.date) setDate((d) => d || birth.date); }, [birth.ready, birth.date]);
  const mine = /^(19|20)\d{2}-\d{2}-\d{2}$/.test(date) && !!now && ageOn(date, now) >= 0;
  const day = mine ? date : SAMPLE;
  const peaks = lifePeaks(day), age = now ? ageOn(day, now) : 0;
  const cur = Math.max(0, peaks.findIndex((p) => p.to === null || age <= p.to));
  const i = pick ?? cur, p = peaks[i]!, at = peaks[cur]!;
  const along = (age - at.from + 0.5) / ((at.to ?? at.from + 30) - at.from + 1);
  const years = (x: (typeof peaks)[number]) => (x.to === null ? t("after", { a: x.from }) : t("range", { a: x.from, b: x.to }));
  const born = Number(day.slice(0, 4)), base = reduce(p.n, false);
  return (
    <div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-end">
        <div>
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
          <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        </div>
        <label className="block max-w-xs lg:justify-self-end">
          <span className="block text-sm text-muted">{t("date")}</span>
          <input type="date" min="1900-01-01" value={date} onChange={(e) => { setDate(e.target.value); setPick(null); }} onBlur={(e) => offerBirth(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg focus:outline-none" />
        </label>
      </div>
      <div className="mt-8 overflow-hidden rounded-[22px] bg-[#0D0913] text-[#EDE6DA]">
        <div className="relative aspect-[4/3.5] w-full bg-[radial-gradient(70%_60%_at_50%_30%,#2a1730,transparent)] sm:aspect-[16/8]">
          <PeaksStage numbers={peaks.map((x) => x.n)} current={cur} along={along} picked={i} onPick={setPick} label={t("alt", { n: peaks.map((x) => x.n).join(", ") })} />
          {!mine && <p className="pointer-events-none absolute inset-x-0 top-4 text-center text-[13px] text-white/65">{t("sample")}</p>}
        </div>
        <div role="tablist" aria-label={t("title")} className="grid grid-cols-4 border-y border-white/10">
          {peaks.map((x, k) => (
            <button key={k} type="button" role="tab" aria-selected={k === i} onClick={() => setPick(k)} className={cn("relative min-h-16 px-1 py-3 text-center transition-colors", k > 0 && "border-l border-white/10", k === i ? "bg-white/[0.07]" : "hover:bg-white/[0.04]")}>
              <span className={cn("block font-display text-2xl leading-none", k === i ? "text-[#F0D79A]" : "text-white/75")}>{x.n}</span>
              <span className="mt-1.5 block text-[12px] leading-tight text-white/65">{years(x)}</span>
              {mine && k === cur && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#E3BE74]" />}
            </button>
          ))}
        </div>
        <article key={`${day}${i}`} className="grid animate-[hov-fade-in_.5s_both] gap-6 p-6 md:grid-cols-2 md:gap-10 md:p-9">
          <div>
            <p className="text-[13px] text-[#E3BE74]">{t(`ord.${i + 1}` as "ord.1")} · {years(p)}{mine ? ` · ${born + p.from}${p.to === null ? "→" : `–${born + p.to}`}` : ""}</p>
            <h3 className="mt-2 font-display text-3xl leading-tight">{meaning(p.n).title[lang].replace(/\s*\([^)]*\)$/, "")}</h3>
            <p className="mt-3 text-[16px] leading-relaxed text-white/85">{t(`peak.${base}` as "peak.1")}</p>
            {p.n !== base && <p className="mt-3 text-[14px] leading-relaxed text-[#E3BE74]">{t("master", { n: p.n, m: base })}</p>}
            {mine && i === cur && <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#E3BE74]/50 px-4 py-2 text-[13px] text-[#F0D79A]"><span className="h-2 w-2 rounded-full bg-[#FFE0A0] shadow-[0_0_10px_#FFD27A]" />{t("here", { n: age })}</p>}
          </div>
          <div className="border-t border-white/10 pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-10">
            <p className="text-[13px] text-white/60">{t("test", { n: p.test })}</p>
            <p className="mt-2 text-[15px] leading-relaxed text-white/80">{t(`trial.${p.test}` as "trial.0")}</p>
            <p className="mt-5 text-[13px] text-white/60">{t("wear")}</p>
            <p className="mt-2 font-display text-xl leading-snug">{t(`look.${base}` as "look.1")}</p>
          </div>
        </article>
      </div>
      <p className="mt-3 text-[13px] text-muted">{t("note")}</p>
    </div>
  );
}
