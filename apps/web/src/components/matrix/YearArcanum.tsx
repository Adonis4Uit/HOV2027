"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { offerBirth, useBirth } from "@/components/auth/useBirth";
import { yearArcanum } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";
import { ArcanumCard } from "./ArcanumCard";
import { useOracle } from "./OracleProvider";
import { PointText, useArcName } from "./Side";

/** The arcanum of this year and the next for a birth date: what the year asks of you and of your wardrobe. */
export function YearArcanum({ cover }: { cover?: string }) {
  const t = useTranslations("YearArcanum");
  const name = useArcName(), { arcanum } = useOracle();
  const lang = pickLang(useLocale());
  const birth = useBirth();
  const [date, setDate] = useState("");
  const [year, setYear] = useState(2026);
  useEffect(() => setYear(new Date().getFullYear()), []);
  useEffect(() => {
    if (birth.ready && birth.date) setDate((d) => d || birth.date);
  }, [birth.ready, birth.date]);
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(date);
  return (
    <div className="relative overflow-hidden rounded-3xl border border-hairline">
      {cover && <Image src={cover} alt="" fill sizes="100vw" className="object-cover opacity-20" />}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-br from-bg via-bg/90 to-bg/60" />
      <div className="relative grid gap-10 p-7 md:p-12 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
          <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
          <label className="mt-8 block max-w-xs">
            <span className="block text-[11px] tracking-[0.19em] text-muted uppercase">{t("date")}</span>
            <input type="date" min="1900-01-01" value={date} onChange={(e) => setDate(e.target.value)} onBlur={(e) => offerBirth(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg focus:outline-none" />
          </label>
        </div>
        {ok ? (
          <div className="grid grid-cols-2 gap-5">
            {[year, year + 1].map((y, i) => {
              const a = arcanum(yearArcanum(date, y));
              return (
                <div key={y} className="animate-[hov-fade-in_.6s_both]" style={{ animationDelay: `${i * 120}ms` }}>
                  <p className="mb-3 font-mono text-[11px] tracking-[0.2em] text-gold">{y}</p>
                  <ArcanumCard a={a} lang={lang} sizes="240px" />
                  <p className="mt-4 font-display text-xl">{name(a.n)}</p>
                  <PointText n={a.n} k="year" short className="mt-2" />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center justify-center rounded-2xl border border-dashed border-hairline p-10 text-center text-sm text-muted">{t("empty")}</div>
        )}
      </div>
    </div>
  );
}
