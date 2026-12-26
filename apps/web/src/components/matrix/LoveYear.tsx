"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { offerBirth, useBirth } from "@/components/auth/useBirth";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { matrixPro } from "@/lib/matrix-pro";
import { arcana } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";
import { ArcanumCard } from "./ArcanumCard";
import { useOracle } from "./OracleProvider";
import { PointText, useArcName } from "./Side";

const sum = (n: number) => String(n).split("").reduce((s, x) => s + Number(x), 0);

/** The year of love: the matrix's love point meets the number of the year, then of each month. */
export function LoveYear() {
  const t = useTranslations("LoveYear");
  const name = useArcName(), { arcanum } = useOracle();
  const locale = useLocale();
  const lang = pickLang(locale);
  const birth = useBirth();
  const together = useFeature("together");
  const [date, setDate] = useState("");
  const [now, setNow] = useState<[number, number]>([2026, 11]);
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(11);
  useEffect(() => { const d = new Date(); setNow([d.getFullYear(), d.getMonth()]); setYear(d.getFullYear()); setMonth(d.getMonth()); }, []);
  useEffect(() => { if (birth.ready && birth.date) setDate((d) => d || birth.date); }, [birth.ready, birth.date]);
  const ok = /^(19|20)\d{2}-\d{2}-\d{2}$/.test(date);
  const love = ok ? matrixPro(date).love : 0;
  const card = ok ? arcana(love + sum(year)) : 1;
  const ofMonth = (m: number) => arcana(card + m + 1);
  const a = arcanum(card), b = arcanum(ofMonth(month));
  const mName = (m: number, style: "short" | "long") => new Intl.DateTimeFormat(locale, { month: style, timeZone: "UTC" }).format(new Date(Date.UTC(2025, m, 15)));
  return (
    <div className="rounded-3xl border border-hairline bg-[#B8718B]/[0.06] p-6 md:p-12">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.25fr]">
        <div>
          <p className="text-[11px] tracking-[0.3em] text-muted uppercase">{t("kicker")}</p>
          <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
          <label className="mt-7 block max-w-xs">
            <span className="block text-[13px] text-muted">{t("date")}</span>
            <input type="date" min="1900-01-01" value={date} onChange={(e) => setDate(e.target.value)} onBlur={(e) => offerBirth(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg outline-none focus:border-gold" />
          </label>
          {ok && (
            <div className="mt-6 flex flex-wrap items-center gap-2">
              {[now[0], now[0] + 1].map((y) => <button key={y} type="button" aria-pressed={y === year} onClick={() => setYear(y)} className={cn("min-h-11 rounded-full border px-5 text-[14px] transition-colors", y === year ? "border-gold bg-gold/10" : "border-hairline hover:border-gold")}>{y}</button>)}
              <Link href={`/matrix/energy/${love}`} className="min-h-11 px-2 py-3 text-[14px] text-muted underline underline-offset-4 hover:text-gold">{t("always", { n: love })}</Link>
            </div>
          )}
        </div>
        {ok ? (
          <div className="grid items-start gap-6 sm:grid-cols-[minmax(0,210px)_1fr]" key={year}>
            <div className="mx-auto w-full max-w-[210px]"><ArcanumCard a={a} lang={lang} sizes="210px" /></div>
            <div>
              <p className="text-[13px] text-gold">{t("yearCard", { year })}</p>
              <p className="mt-1 font-display text-3xl leading-tight">{name(a.n)}</p>
              <PointText n={a.n} k="loveYear" short className="mt-3" />
              <Link href={`/matrix/energy/${card}`} className="mt-3 inline-flex min-h-11 items-center text-[14px] underline underline-offset-4 hover:text-gold">{t("open", { n: card })}</Link>
            </div>
          </div>
        ) : <div className="flex items-center justify-center rounded-2xl border border-dashed border-hairline p-10 text-center text-[15px] text-muted">{t("empty")}</div>}
      </div>
      {ok && (
        <div className="mt-10 border-t border-hairline pt-8">
          <h3 className="font-display text-2xl">{t("months")}</h3>
          <p className="mt-1 text-[14px] text-muted">{t("tap")}</p>
          <div className="mt-5 grid grid-cols-4 gap-2 md:grid-cols-6 xl:grid-cols-12">
            {Array.from({ length: 12 }, (_, m) => (
              <button key={m} type="button" aria-pressed={m === month} onClick={() => setMonth(m)} className={cn("min-h-16 rounded-xl border px-1 py-2 text-center transition-colors", m === month ? "border-gold bg-gold/10" : "border-hairline hover:border-gold")}>
                <span className="block text-[12px] text-muted">{mName(m, "short")}</span><span className="block font-display text-xl">{ofMonth(m)}</span>
              </button>
            ))}
          </div>
          <div aria-live="polite" className="mt-5 max-w-2xl">
            <p className="font-display text-xl"><span className="capitalize">{mName(month, "long")}</span>: {name(b.n)}</p>
            <PointText n={b.n} k="loveMonth" short className="mt-2" />
          </div>
          {together && <Link href="/astrology/together" className="mt-6 inline-flex min-h-12 items-center rounded-full border border-hairline px-6 text-[14px] hover:border-gold">{t("together")} →</Link>}
        </div>
      )}
    </div>
  );
}
