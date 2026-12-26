"use client";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useOracle } from "@/components/matrix/OracleProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { LETTER, VOWELS, letters, reduce } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";
import { cn } from "@/lib/cn";

const sumDigits = (s: string) => [...s].reduce((a, c) => a + (/\d/.test(c) ? Number(c) : 0), 0);
const nameSum = (s: string, pick: (c: string) => boolean) => [...letters(s)].filter(pick).reduce((a, c) => a + (LETTER[c] ?? 0), 0);

/** Ideas 17 and 28: the number of a couple from the day they met or married, and from their two names. */
export function CoupleNumbers() {
  const on = useFeature("coupleNumbers");
  const t = useTranslations("CoupleNumbers");
  const { meaning } = useOracle();
  const lang = pickLang(useLocale());
  const [tab, setTab] = useState<"date" | "names">("date");
  const [date, setDate] = useState("");
  const [n1, setN1] = useState("");
  const [n2, setN2] = useState("");
  if (!on) return null;

  const okDate = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const couple = okDate ? reduce(sumDigits(date)) : null;
  const year = okDate ? reduce(sumDigits(date.slice(5)) + sumDigits(String(new Date().getFullYear())), false) : null;
  const both = `${n1} ${n2}`;
  const okNames = letters(n1).length > 1 && letters(n2).length > 1;
  const expr = okNames ? reduce(nameSum(both, () => true)) : null;
  const soul = okNames ? reduce(nameSum(both, (c) => VOWELS.has(c))) : null;
  const pers = okNames ? reduce(nameSum(both, (c) => !VOWELS.has(c))) : null;

  const Card = ({ n, label, note }: { n: number; label: string; note?: string }) => {
    const m = meaning(n);
    return (
      <div className="animate-[hov-fade-in_.5s_both] rounded-2xl border border-hairline bg-bg p-5">
        <p className="text-[11px] tracking-[0.19em] text-gold uppercase">{label}</p>
        <p className="mt-2 flex items-baseline gap-3"><span className="font-display text-5xl leading-none">{n}</span><span className="font-display text-xl">{m.title[lang]}</span></p>
        <p className="mt-3 text-[14px] leading-relaxed text-muted">{m.essence[lang]}</p>
        {note && <p className="mt-3 text-[13px] leading-relaxed">{note}</p>}
      </div>
    );
  };

  return (
    <div className="rounded-3xl border border-hairline p-7 md:p-12">
      <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h2 className="mt-3 font-display text-[clamp(2rem,4vw,3.2rem)] leading-[0.95]">{t("title")}</h2>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{t("lead")}</p>
      <div className="mt-7 flex w-full rounded-full border border-hairline p-1 sm:inline-flex sm:w-auto" role="tablist">
        {(["date", "names"] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("min-h-11 flex-1 rounded-full px-3 py-1.5 text-[14px] leading-tight transition-colors sm:flex-none sm:px-6 sm:text-[15px] sm:whitespace-nowrap", tab === k ? "bg-ink text-bg" : "text-muted hover:text-ink")}>
            {t(`tab.${k}`)}
          </button>
        ))}
      </div>
      {tab === "date" ? (
        <div className="mt-8">
          <label className="block max-w-sm">
            <span className="block text-[11px] tracking-[0.19em] text-muted uppercase">{t("dateLabel")}</span>
            <input type="date" min="1900-01-01" value={date} onChange={(e) => setDate(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg focus:outline-none" />
          </label>
          {couple && year && (
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <Card n={couple} label={t("coupleNumber")} note={t("coupleNote")} />
              <Card n={year} label={t("coupleYear", { y: new Date().getFullYear() })} note={t("yearNote")} />
            </div>
          )}
        </div>
      ) : (
        <div className="mt-8">
          <div className="grid gap-6 sm:grid-cols-2">
            {[[n1, setN1, t("name1")], [n2, setN2, t("name2")]].map(([v, set, label], i) => (
              <label key={i} className="block">
                <span className="block text-[11px] tracking-[0.19em] text-muted uppercase">{label as string}</span>
                <input value={v as string} onChange={(e) => (set as (s: string) => void)(e.target.value)} placeholder={t("namePh")} className="h-12 w-full border-b border-ink bg-transparent text-lg placeholder:text-muted/60 focus:outline-none" />
              </label>
            ))}
          </div>
          {expr && soul && pers && (
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <Card n={expr} label={t("expr")} />
              <Card n={soul} label={t("soul")} />
              <Card n={pers} label={t("pers")} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
