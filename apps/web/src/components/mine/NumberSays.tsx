"use client";
// What an angel number or a mirror hour says: the same texts as «Angel numbers» (messages › Angel, MatrixPro.energy).
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useOracle } from "@/components/matrix/OracleProvider";
import { cn } from "@/lib/cn";
import { arcana } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";

const KNOWN = ["000", "111", "222", "333", "444", "555", "666", "777", "888", "999", "1010", "1111", "1212", "1234", "2222"];
export function NumberSays({ n, className }: { n: string; className?: string }) {
  const t = useTranslations("Angel"), tm = useTranslations("MatrixPro"), { arcanum } = useOracle(), lang = pickLang(useLocale());
  const digits = n.replace(/\D/g, ""), ar = arcana(digits.split("").reduce((a, d) => a + Number(d), 0) || 22), known = KNOWN.includes(digits);
  return (
    <div className={cn("text-[17px] leading-relaxed", className)}>
      {known && <p className="font-display text-[1.6rem] leading-snug">{t(`num.${digits}`)}</p>}
      <p className={cn(known && "mt-4")}>{t("arcanum")} {ar}, <CardName t={arcanum(ar).full[lang]} />. {tm(`energy.${ar}.light`)} {tm(`energy.${ar}.advice`)}</p>
      {!known && <ul className="mt-4 space-y-1.5">{[...new Set(digits.split(""))].map((d) => <li key={d}><span className="font-display text-[1.3rem] text-gold">{d}</span> {t(`digit.${d}`)}</li>)}</ul>}
    </div>
  );
}
