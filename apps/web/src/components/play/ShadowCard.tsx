"use client";
// New idea 20 (23/12): the shadow card of a birth date. The digits of the whole date give your card; among the arcana with the same root
// the one left over is the shadow: what tests you, and what grows when you befriend it.
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { offerBirth, useBirth } from "@/components/auth/useBirth";
import { ArcanumCard } from "@/components/matrix/ArcanumCard";
import { useOracle } from "@/components/matrix/OracleProvider";
import { pickLang } from "@/lib/tarot";

const add = (n: number) => String(n).split("").reduce((a, c) => a + Number(c), 0);
const root = (n: number) => { while (n > 9) n = add(n); return n; };
export function shadowOf(date: string): { mine: number; shadow: number } {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  let p = add(d + m + y); while (p > 22) p = add(p);
  const r = root(p), family = [r, r + 9, r + 18].filter((n) => n >= 1 && n <= 22 && n !== p);
  // The furthest of the family that is not the root itself; when there is none, the root.
  return { mine: p, shadow: family.filter((n) => n !== r).pop() ?? r };
}

export function ShadowCard() {
  const t = useTranslations("ShadowCard");
  const lang = pickLang(useLocale());
  const { arcanum } = useOracle();
  const birth = useBirth();
  const [date, setDate] = useState("");
  useEffect(() => { if (birth.ready && birth.date) setDate((d) => d || birth.date); }, [birth.ready, birth.date]);
  const ok = /^(19|20)\d{2}-\d{2}-\d{2}$/.test(date), s = ok ? shadowOf(date) : null, me = s ? arcanum(s.mine) : null, sh = s ? arcanum(s.shadow) : null;
  return (
    <div className="overflow-hidden rounded-[22px] bg-[radial-gradient(70%_80%_at_78%_40%,#2d1d3c,#0C0912)] text-[#F6EBD2]">
      <div className="grid gap-8 p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:p-12">
        <div>
          <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">{t("lead")}</p>
          <label className="mt-6 block max-w-xs"><span className="block text-sm text-white/65">{t("date")}</span><input type="date" min="1900-01-01" value={date} onChange={(e) => setDate(e.target.value)} onBlur={(e) => offerBirth(e.target.value)} className="h-12 w-full border-b border-white/40 bg-transparent text-lg [color-scheme:dark] focus:border-[#E8C27A] focus:outline-none" /></label>
          {sh && <div key={date} aria-live="polite" className="mt-7 animate-[hov-fade-in_.6s_both]">
            <p className="font-display text-2xl leading-tight"><CardName t={sh.full[lang]} /></p>
            <dl className="mt-4 space-y-4 text-[16px] leading-relaxed"><div><dt className="text-[14px] text-[#E8C27A]">{t("tests")}</dt><dd className="text-white/85">{sh.shadow[lang]}</dd></div><div><dt className="text-[14px] text-[#E8C27A]">{t("friend")}</dt><dd className="text-white/85">{sh.style[lang]}</dd></div></dl>
          </div>}
        </div>
        {me && sh ? (
          <div className="relative mx-auto w-full max-w-[400px] py-4">
            <div className="w-[52%]"><ArcanumCard a={me} lang={lang} sizes="200px" /><p className="mt-3 text-[14px] text-white/70">{t("mine")}</p></div>
            <div key={sh.n} className="absolute top-10 right-0 w-[54%] animate-[hov-fade-in_1s_.2s_both] drop-shadow-[0_0_34px_rgba(140,90,200,.65)]"><ArcanumCard a={sh} lang={lang} sizes="210px" /><p className="mt-3 text-right text-[14px] text-[#E8C27A]">{t("name")}</p></div>
          </div>
        ) : <p className="grid min-h-48 place-items-center rounded-2xl border border-dashed border-white/20 p-8 text-center text-[15px] text-white/60">{t("empty")}</p>}
      </div>
    </div>
  );
}
