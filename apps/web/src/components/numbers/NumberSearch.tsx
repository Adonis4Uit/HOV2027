"use client";
/**
 * The meaning of any number (a date, a time, a house or phone number, a price): its energy 1–22 with the link to the
 * energy page, its root number 1–9 / 11 / 22, the digits it is made of, the angel text when it is a known sequence,
 * and the Matrix of the date when it is a date. Texts: messages › NumberSearch, Angel; energies from Admin › Oracle.
 */
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { CardImage } from "@/components/matrix/CardImage";
import { useOracle } from "@/components/matrix/OracleProvider";
import { Link } from "@/i18n/navigation";
import type { Energy } from "@/lib/energies";
import { reduce } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";

const KNOWN = ["000", "111", "222", "333", "444", "555", "666", "777", "888", "999", "1010", "1111", "1212", "1234", "2222"];
const sum = (s: string) => s.split("").reduce((a, d) => a + Number(d), 0);
const toArc = (n: number) => { let x = n; if (!x) return 22; while (x > 22) x = sum(String(x)); return x; };
/** dd.mm.yyyy, dd/mm/yyyy, yyyy-mm-dd → yyyy-mm-dd */
function asDate(s: string): string | null {
  const a = s.trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  const b = s.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const [y, m, d] = a ? [a[3]!, a[2]!, a[1]!] : b ? [b[1]!, b[2]!, b[3]!] : [];
  if (!y) return null;
  const dt = new Date(`${y}-${m!.padStart(2, "0")}-${d!.padStart(2, "0")}T12:00:00`);
  return Number.isNaN(dt.getTime()) ? null : `${y}-${m!.padStart(2, "0")}-${d!.padStart(2, "0")}`;
}

export function NumberSearch({ energies, start = "" }: { energies: Record<number, Energy>; start?: string }) {
  const t = useTranslations("NumberSearch");
  const ta = useTranslations("Angel");
  const l = pickLang(useLocale());
  const { arcanum, meaning } = useOracle();
  const [q, setQ] = useState(start);
  const [shown, setShown] = useState(start);
  const res = useRef<HTMLDivElement>(null);
  const r = useMemo(() => {
    const digits = shown.replace(/\D/g, "");
    if (!digits) return null;
    const total = sum(digits);
    const arc = toArc(digits.length <= 2 ? Number(digits) : total);
    const root = reduce(total || 22);
    const freq = Object.entries(digits.split("").reduce<Record<string, number>>((a, d) => ({ ...a, [d]: (a[d] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
    return { digits, total, arc, root, freq, date: asDate(shown), angel: KNOWN.includes(digits) ? digits : null };
  }, [shown]);
  const go = (v: string) => {
    const x = v.trim().slice(0, 40);
    if (!/\d/.test(x)) return;
    setShown(x);
    setTimeout(() => res.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  };
  const EX = ["7", "333", "1111", "24.11.1984", "2027", "42"];
  return (
    <div className="mx-auto max-w-4xl">
      <form className="flex gap-3" onSubmit={(e) => { e.preventDefault(); go(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ph")} aria-label={t("ph")} className="h-14 min-w-0 flex-1 border-b border-ink bg-transparent text-xl focus:outline-none" />
        <button type="submit" className="inline-flex h-14 shrink-0 items-center gap-2 bg-ink px-6 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum"><Icon name="search" className="h-4 w-4" /><span className="hidden sm:inline">{t("go")}</span></button>
      </form>
      <div className="hov-scroll-x mt-4 flex gap-2 pb-1">
        {EX.map((x) => <button key={x} type="button" onClick={() => { setQ(x); go(x); }} className="h-10 shrink-0 rounded-full border border-hairline px-4 font-mono text-sm hover:border-gold">{x}</button>)}
      </div>
      {!r && (
        <div className="mt-10 flex flex-col items-center gap-4 rounded-2xl border border-dashed border-hairline px-6 py-12 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold/50 text-gold"><Icon name="search" className="h-6 w-6" /></span>
          <p className="font-display text-2xl leading-tight">{t("emptyTitle")}</p>
          <p className="max-w-md text-sm leading-relaxed text-muted">{t("emptyText")}</p>
        </div>
      )}
      {r && (
        <div ref={res} className="mt-10 grid scroll-mt-28 gap-6 md:grid-cols-[220px_1fr]" aria-live="polite">
          <div className="grid grid-cols-[110px_1fr] items-center gap-5 md:block">
            <Link href={`/matrix/energy/${r.arc}`} className="group block w-full md:max-w-[220px]">
              <div className="relative aspect-[2/3] overflow-hidden rounded-lg shadow-[0_24px_50px_-26px_rgba(0,0,0,.6)] transition group-hover:-translate-y-1">
                <CardImage src={arcanum(r.arc).image} alt={arcanum(r.arc).full[l]} sizes="220px" />
              </div>
            </Link>
            <div className="min-w-0 md:mt-3 md:text-center">
              <p className="text-[11px] tracking-[0.18em] text-gold uppercase">{t("cardOf", { n: shown })}</p>
              <p className="mt-1 font-display text-2xl leading-tight md:text-xl"><CardName t={arcanum(r.arc).full[l]} /></p>
              <p className="mt-1 text-[11px] tracking-[0.18em] text-muted uppercase">{t("energy")} {r.arc}</p>
              <p className="mt-2 text-xs leading-relaxed text-muted">{t("cardWhy")}</p>
              <Link href="/matrix" className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-[11px] tracking-[0.14em] uppercase underline-offset-4 hover:text-gold hover:underline">{t("yourCard")} <Icon name="arrow" className="h-3.5 w-3.5" /></Link>
            </div>
          </div>
          <div className="min-w-0 space-y-4">
            <p className="font-display text-5xl break-all">{shown}</p>
            <p className="text-sm text-muted">{t("sum", { s: r.total, a: r.arc, r: r.root })}</p>
            {r.angel && <section className="rounded-xl border border-gold/50 bg-gold/5 p-5"><h3 className="text-[11px] tracking-[0.22em] text-gold uppercase">{t("angel")}</h3><p className="mt-2 text-lg leading-snug">{ta(`num.${r.angel}`)}</p></section>}
            <section className="rounded-xl border border-hairline p-5">
              <h3 className="text-[11px] tracking-[0.22em] uppercase">{t("light")} · {r.arc}</h3>
              <p className="mt-2 leading-relaxed">{energies[r.arc]?.plus[l]}</p>
              <p className="mt-3 text-sm text-muted">{energies[r.arc]?.minus[l]}</p>
              <Link href={`/matrix/energy/${r.arc}`} className="mt-4 inline-flex min-h-11 items-center gap-2 text-[11px] tracking-[0.2em] uppercase hover:text-gold">{t("more")}<Icon name="arrow" className="h-4 w-4" /></Link>
            </section>
            <section className="rounded-xl border border-hairline p-5">
              <h3 className="text-[11px] tracking-[0.22em] uppercase">{t("root")} · {r.root}</h3>
              <p className="mt-2 font-display text-2xl">{meaning(r.root).title[l]}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{meaning(r.root).essence[l]}</p>
            </section>
            <section className="rounded-xl border border-hairline p-5">
              <h3 className="text-[11px] tracking-[0.22em] uppercase">{t("digits")}</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {r.freq.map(([d, n]) => <li key={d} className="rounded-full border border-hairline px-3 py-1.5 text-xs"><b className="font-mono">{d}</b>{n > 1 ? ` ×${n}` : ""} · {ta(`digit.${d}`)}</li>)}
              </ul>
            </section>
            {r.date && (
              <section className="rounded-xl bg-[#0C0B0D] p-5 text-[#EDE6DA]">
                <h3 className="text-[11px] tracking-[0.22em] text-[#C9A46A] uppercase">{t("isDate")}</h3>
                <p className="mt-2 text-sm text-[#EDE6DA]/75">{t("isDateText")}</p>
                <Link href={`/matrix?d=${r.date}`} className="mt-4 inline-flex min-h-11 items-center gap-2 bg-[#EDE6DA] px-5 text-[11px] tracking-[0.2em] text-[#0C0B0D] uppercase"><Icon name="matrix" className="h-4 w-4" />{t("matrix")}</Link>
              </section>
            )}
          </div>
        </div>
      )}
      <p className="mt-10 text-center text-xs text-muted">{ta("disclaimer")}</p>
    </div>
  );
}
