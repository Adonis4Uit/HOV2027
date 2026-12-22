"use client";
// Idea 61 (approved 22/12): the number of a name or stage name. Up to three versions side by side, each letter with its value, the
// number and what it means, and how it sits with the life path of the birth date.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { offerBirth, useBirth } from "@/components/auth/useBirth";
import { useOracle } from "@/components/matrix/OracleProvider";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { LETTER, letters, numberBond, numerology, reduce, VOWELS } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";

export function NameNumber() {
  const t = useTranslations("NameNumber");
  const tb = useTranslations("NumberCompat");
  const { meaning } = useOracle();
  const lang = pickLang(useLocale());
  const birth = useBirth();
  const [names, setNames] = useState<string[]>([""]);
  const [date, setDate] = useState("");
  useEffect(() => { if (birth.ready && birth.date) setDate((d) => d || birth.date); }, [birth.ready, birth.date]);
  const lp = /^\d{4}-\d{2}-\d{2}$/.test(date) ? numerology(date).lifePath : null;
  const set = (i: number, v: string) => setNames((l) => l.map((x, n) => (n === i ? v : x)));
  const cards = names.map((n) => { const l = letters(n), sum = [...l].reduce((s, c) => s + (LETTER[c] ?? 0), 0); return { l, sum, n: l ? reduce(sum) : 0 }; });
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <div>
        <h2 className="font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <div className="mt-6 space-y-4">
          {names.map((n, i) => (
            <div key={i} className="flex items-end gap-3">
              <label className="block min-w-0 flex-1"><span className="block text-sm text-muted">{i === 0 ? t("name") : t("other", { n: i + 1 })}</span>
                <input value={n} maxLength={60} autoComplete="off" onChange={(e) => set(i, e.target.value)} placeholder={t(`ph.${i}` as "ph.0")} className="h-12 w-full border-b border-ink bg-transparent font-display text-2xl placeholder:text-muted/50 focus:border-gold focus:outline-none" /></label>
              {i > 0 && <button type="button" aria-label={t("remove")} onClick={() => setNames((l) => l.filter((_, k) => k !== i))} className="h-11 w-11 shrink-0 rounded-full border border-hairline">✕</button>}
            </div>
          ))}
          {names.length < 3 && <button type="button" onClick={() => setNames((l) => [...l, ""])} className="min-h-11 rounded-full border border-hairline px-5 text-sm hover:border-gold">+ {t("add")}</button>}
          <label className="block max-w-xs"><span className="block text-sm text-muted">{t("date")}</span><input type="date" min="1900-01-01" value={date} onChange={(e) => setDate(e.target.value)} onBlur={(e) => offerBirth(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg focus:outline-none" /></label>
        </div>
      </div>
      <div className="space-y-4" aria-live="polite">
        {cards.every((c) => !c.n) && <div className="flex min-h-56 items-center justify-center rounded-[18px] border border-dashed border-hairline p-8 text-center text-sm text-muted">{t("empty")}</div>}
        {cards.map((c, i) => {
          if (!c.n) return null;
          const m = meaning(c.n), bond = lp ? numberBond(lp, c.n) : null, venus = c.n === 6 || c.n === 33;
          return (
            <article key={i} className={cn("rounded-[18px] border p-5 md:p-7", venus ? "border-gold bg-gold/10" : "border-hairline")}>
              <div className="flex flex-wrap gap-1" aria-hidden>
                {[...c.l].slice(0, 40).map((ch, k) => <span key={`${ch}${k}`} className={cn("flex w-7 animate-[hov-pop_.4s_both] flex-col items-center rounded-md border py-1 leading-none", VOWELS.has(ch) ? "border-gold/60 bg-gold/15" : "border-hairline")} style={{ animationDelay: `${k * 35}ms` }}><span className="font-display text-base uppercase">{ch}</span><span className="mt-1 font-mono text-[11px] text-muted">{LETTER[ch]}</span></span>)}
              </div>
              <div className="mt-5 flex items-start gap-5">
                <p key={c.n} className="shrink-0 animate-[hov-pop_.5s_both] font-display text-7xl leading-[0.8] text-gold">{c.n}</p>
                <div className="min-w-0">
                  <p className="font-display text-2xl leading-tight">{m.title[lang]}</p>
                  <p className="mt-1 font-mono text-[12px] text-muted">{c.sum}{c.sum !== c.n ? ` → ${c.n}` : ""}</p>
                  <p className="mt-3 text-[15px] leading-relaxed">{m.essence[lang]}</p>
                  {venus && <p className="mt-3 text-sm text-gold">♀ {t("venus")}</p>}
                  {bond && <p className="mt-3 text-sm leading-relaxed text-muted"><span className="text-ink">{t("withYou", { n: lp! })}: {tb(`bond.${bond}.label` as "bond.same.label")}.</span> {t(`bond.${bond}` as "bond.same")}</p>}
                </div>
              </div>
            </article>
          );
        })}
        {cards.some((c) => c.n) && <p className="text-sm text-muted">{t("note")} <Link href="/readings?kind=numerology#reading-numerology" className="underline underline-offset-4 hover:text-gold">{t("deep")}</Link></p>}
      </div>
    </div>
  );
}
