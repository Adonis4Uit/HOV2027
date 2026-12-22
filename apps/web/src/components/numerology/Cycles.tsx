"use client";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { offerBirth, useBirth } from "@/components/auth/useBirth";
import { useOracle } from "@/components/matrix/OracleProvider";
import { cn } from "@/lib/cn";
import { numberBond, numerology, personalCycles, reduce } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";

/** Your personal year, month and day today, and this month's days that ring with your life path or Venus's 6. */
export function Cycles() {
  const t = useTranslations("Cycles");
  const fmt = useFormatter();
  const { meaning } = useOracle();
  const lang = pickLang(useLocale());
  const birth = useBirth();
  const [date, setDate] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  useEffect(() => {
    if (birth.ready && birth.date) setDate((d) => d || birth.date);
  }, [birth.ready, birth.date]);
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(date) && now;
  const c = ok ? personalCycles(date, now!) : null;
  const lp = ok ? reduce(numerology(date).lifePath, false) : 0;
  const days = ok ? new Date(now!.getFullYear(), now!.getMonth() + 1, 0).getDate() : 0;
  const first = ok ? (new Date(now!.getFullYear(), now!.getMonth(), 1).getDay() + 6) % 7 : 0;
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
        <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <label className="mt-6 block max-w-xs">
          <span className="block text-[10px] tracking-[0.24em] text-muted uppercase">{t("date")}</span>
          <input type="date" min="1900-01-01" value={date} onChange={(e) => setDate(e.target.value)} onBlur={(e) => offerBirth(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg focus:outline-none" />
        </label>
        {c && (
          <div className="mt-8 grid grid-cols-3 gap-3">
            {(["year", "month", "day"] as const).map((k, i) => (
              <div key={k} className="animate-[hov-fade-in_.5s_both] rounded-2xl border border-hairline p-4 text-center" style={{ animationDelay: `${i * 90}ms` }}>
                <p className="text-[9px] tracking-[0.24em] text-muted uppercase">{t(k)}</p>
                <p className="mt-1 font-display text-5xl text-gold">{c[k]}</p>
                <p className="mt-1 text-[11px] leading-snug">{meaning(c[k]).title[lang]}</p>
              </div>
            ))}
          </div>
        )}
        {c && <p className="mt-4 text-sm leading-relaxed text-muted">{t(`day.${c.day}` as "day.1")}</p>}
      </div>
      <div>
        {ok ? (
          <>
            <p className="font-display text-2xl capitalize">{fmt.dateTime(now!, { month: "long", year: "numeric" })}</p>
            <div className="mt-4 grid grid-cols-7 gap-1 text-center">
              {(t.raw("weekdays") as string[]).map((w) => <span key={w} className="py-1 text-[10px] tracking-[0.16em] text-muted uppercase">{w}</span>)}
              {Array.from({ length: first }, (_, i) => <span key={`e${i}`} />)}
              {Array.from({ length: days }, (_, i) => {
                const d = new Date(now!.getFullYear(), now!.getMonth(), i + 1);
                const pd = personalCycles(date, d).day;
                const lucky = pd === lp ? "lp" : pd === 6 ? "venus" : null;
                const today = d.toDateString() === now!.toDateString();
                return (
                  <span key={i} className={cn("relative flex aspect-square flex-col items-center justify-center rounded-xl border text-[12px]", lucky === "lp" ? "border-gold bg-gold/15" : lucky === "venus" ? "border-plum/40 bg-plum/10" : "border-transparent", today && "ring-1 ring-ink")}>
                    <span className="font-mono">{i + 1}</span>
                    <span className="text-[9px] text-muted">{pd}</span>
                  </span>
                );
              })}
            </div>
            <p className="mt-4 flex flex-wrap gap-4 text-[11px] text-muted">
              <span className="flex items-center gap-2"><span className="h-3 w-3 rounded border border-gold bg-gold/15" /> {t("lucky", { n: lp })}</span>
              <span className="flex items-center gap-2"><span className="h-3 w-3 rounded border border-plum/40 bg-plum/10" /> {t("venus")}</span>
            </p>
          </>
        ) : (
          <div className="flex h-full min-h-48 items-center justify-center rounded-2xl border border-dashed border-hairline p-10 text-center text-sm text-muted">{t("empty")}</div>
        )}
      </div>
    </div>
  );
}

/** Two birth dates, two life paths: how the numbers get along, and the colour that ties them. */
export function NumberCompat() {
  const t = useTranslations("NumberCompat");
  const { meaning } = useOracle();
  const lang = pickLang(useLocale());
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const birth = useBirth();
  useEffect(() => {
    if (birth.ready && birth.date) setA((x) => x || birth.date);
  }, [birth.ready, birth.date]);
  const ok = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
  const la = ok(a) ? reduce(numerology(a).lifePath, false) : null;
  const lb = ok(b) ? reduce(numerology(b).lifePath, false) : null;
  const bond = la && lb ? numberBond(la, lb) : null;
  const shared = la && lb ? reduce(la + lb, false) : null;
  return (
    <div className="rounded-3xl border border-hairline p-7 md:p-12">
      <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h2 className="mt-3 font-display text-[clamp(2rem,4vw,3.2rem)] leading-[0.95]">{t("title")}</h2>
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        {[[a, setA, t("you")], [b, setB, t("them")]].map(([v, set, label], i) => (
          <label key={i} className="block">
            <span className="block text-[10px] tracking-[0.24em] text-muted uppercase">{label as string}</span>
            <input type="date" min="1900-01-01" value={v as string} onChange={(e) => (set as (s: string) => void)(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg focus:outline-none" />
          </label>
        ))}
      </div>
      {bond && (
        <div className="mt-10 grid animate-[hov-fade-in_.5s_both] items-center gap-6 md:grid-cols-[auto_1fr]">
          <div className="flex items-center gap-3 font-display text-6xl">
            <span>{la}</span><span className="text-3xl text-gold">♀</span><span>{lb}</span>
          </div>
          <div>
            <p className="text-[10px] tracking-[0.24em] text-gold uppercase">{t(`bond.${bond}.label` as "bond.same.label")}</p>
            <p className="mt-2 text-[15px] leading-relaxed">{t(`bond.${bond}.text` as "bond.same.text")}</p>
            <p className="mt-3 text-sm text-muted">{t("shared", { n: shared!, title: meaning(shared!).title[lang] })}</p>
          </div>
        </div>
      )}
    </div>
  );
}
