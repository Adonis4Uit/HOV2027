"use client";
// New idea 24 (23/12): the same card in all the decks of the site, side by side. A tap makes that deck yours.
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { CardImage } from "@/components/matrix/CardImage";
import { useOracle } from "@/components/matrix/OracleProvider";
import { cn } from "@/lib/cn";
import { isClassic, withDeck } from "@/lib/decks";
import { applyArcanaPatches, ARCANA, arcanumIn, pickLang } from "@/lib/tarot";

const BASE = applyArcanaPatches({});
export function DeckCompare() {
  const t = useTranslations("DeckCompare");
  const lang = pickLang(useLocale());
  const { decks, deck, setDeck, arcanum } = useOracle();
  const [n, setN] = useState(17);
  if (decks.length < 2) return null;
  return (
    <div>
      <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">{t("lead")}</p>
      <div className="mt-6 flex items-center gap-3">
        <button type="button" onClick={() => setN((v) => ((v + 20) % 22) + 1)} aria-label={t("prev")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-hairline text-lg">←</button>
        <label className="min-w-0 flex-1 sm:max-w-sm"><span className="sr-only">{t("card")}</span><select value={n} onChange={(e) => setN(Number(e.target.value))} className="h-12 w-full rounded-full border border-hairline bg-bg px-5 text-[16px]">{ARCANA.map((a) => <option key={a.n} value={a.n}>{a.numeral} · {arcanum(a.n).full[lang]}</option>)}</select></label>
        <button type="button" onClick={() => setN((v) => (v % 22) + 1)} aria-label={t("next")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-hairline text-lg">→</button>
      </div>
      <ul className={cn("mt-8 grid gap-4 sm:gap-8", decks.length > 2 ? "grid-cols-3" : "grid-cols-2")}>
        {decks.map((d) => { const a = arcanumIn(withDeck(BASE, d), n), on = d.slug === deck?.slug; return (
          <li key={d.slug} className="min-w-0 text-center">
            <button type="button" aria-pressed={on} onClick={() => setDeck(d.slug)} className="group block w-full">
              <span className={cn("relative mx-auto block aspect-[2/3] w-full max-w-[280px] overflow-hidden rounded-xl ring-1 transition duration-300 group-hover:-translate-y-1.5", on ? "shadow-[0_18px_40px_-14px_rgba(190,140,60,.7)] ring-2 ring-gold" : "ring-hairline")}><CardImage src={a.image} alt={a.full[lang]} sizes="(min-width:768px) 280px, 30vw" fit={isClassic(d) ? "contain" : "cover"} className={isClassic(d) ? "bg-[#F3EEE6]" : undefined} /></span>
              <span className="mt-3 block text-[15px] leading-snug">{d.name[lang] || d.name.en}</span>
              <span className={cn("mt-1 block text-[13px]", on ? "text-gold" : "text-muted")}>{on ? t("yours") : t("choose")}</span>
            </button>
          </li>); })}
      </ul>
    </div>
  );
}
