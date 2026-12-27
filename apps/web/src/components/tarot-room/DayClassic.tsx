"use client";
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { DeckFace } from "@/components/matrix/DeckBits";
import { useOracle } from "@/components/matrix/OracleProvider";
import { Link } from "@/i18n/navigation";
import { pickLang } from "@/lib/tarot";

/** The card of the day read the classic way: the same card as in Tarot Couture, for the day instead of the wardrobe. */
export function DayClassic({ texts, couture }: { /** Meaning and advice of the 22 major arcana, 1–22. */ texts: Record<number, { up: string; tip: string }>; couture: boolean }) {
  const t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), { arcana } = useOracle(), [day, setDay] = useState<Date | null>(null);
  useEffect(() => setDay(new Date()), []);
  const d = day ?? new Date(0), n = ((d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % 22), a = arcana[n]!, x = texts[a.n]!;
  return (
    <section id="daily" className="mx-auto grid max-w-[1200px] scroll-mt-32 grid-cols-[minmax(0,120px)_minmax(0,1fr)] items-start gap-6 hov-x sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-12" style={{ visibility: day ? undefined : "hidden" }}>
      <Link href={`/tarot/${a.n}`} aria-label={a.full[lang]} className="relative block aspect-[2/3] overflow-hidden rounded-xl shadow-[0_24px_50px_-24px_rgba(30,8,24,.7)] ring-1 ring-hairline"><DeckFace n={a.n} sizes="220px" /></Link>
      <div className="min-w-0">
        <p className="text-[16px] text-muted">{t("day", { d: d.toLocaleDateString(lang, { day: "numeric", month: "long" }) })}</p>
        <h2 className="mt-1 font-display text-[clamp(2rem,5vw,3.4rem)] leading-[1]"><CardName t={a.full[lang]} /></h2>
        <p className="mt-5 max-w-xl text-[17.5px] leading-relaxed">{x.up}</p>
        <p className="mt-4 max-w-xl font-display text-[1.4rem] leading-snug text-plum dark:text-gold">{x.tip}</p>
        <p className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-[16.5px]">
          <Link href={`/tarot/${a.n}`} className="inline-flex min-h-11 items-center gap-2 underline decoration-gold underline-offset-[6px]">{t("dayPage")}</Link>
          {couture && <Link href="/tarot/couture#daily" className="inline-flex min-h-11 items-center gap-2 underline decoration-gold underline-offset-[6px]">{t("toStyle")}<Icon name="arrow" className="h-4 w-4" /></Link>}
        </p>
      </div>
    </section>
  );
}
