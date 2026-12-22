"use client";
import { ELEMENT_OF, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/icons/Icon";

/** Capsule wardrobe, metals and what to do or avoid for a Venus sign: under the passport and on the page of the sign. */
export function CapsuleMetals({ sign, className }: { sign: Sign; className?: string }) {
  const t = useTranslations("Dossier");
  const tDeep = useTranslations("SignDeep");
  const el = ELEMENT_OF[sign];
  return (
    <div className={`grid grid-cols-1 gap-6 md:grid-cols-3 ${className ?? ""}`}>
      <div className="border border-hairline p-6">
        <p className="text-[11px] tracking-[0.28em] text-muted uppercase">{t("capsule")}</p>
        <ol className="mt-5 space-y-3" data-stagger>
          {(t.raw(`capsules.${el}`) as string[]).map((x, i) => (
            <li key={x} className="flex gap-3 border-b border-hairline pb-3" style={{ ["--i" as string]: i }}>
              <span className="font-mono text-[10px] text-gold">0{i + 1}</span>
              <span className="font-display text-lg leading-snug">{x}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="flex flex-col justify-between gap-6 bg-[#0C0B0D] p-6 text-[#EDE6DA]">
        <div>
          <p className="text-[11px] tracking-[0.28em] text-[#C9A46A] uppercase">{t("metals")}</p>
          <p className="mt-5 font-display text-3xl leading-snug">{t(`metalsList.${el}`)}</p>
        </div>
        <div className="space-y-3">
          <p className="text-[10px] tracking-[0.24em] text-[#EDE6DA]/50 uppercase">{tDeep("care")}</p>
          <p className="text-sm text-[#EDE6DA]/80">{tDeep(`elements.${el}.care`)}</p>
        </div>
      </div>
      <div className="border border-hairline p-6">
        <p className="text-[11px] tracking-[0.28em] text-muted uppercase">{t("doAvoid")}</p>
        <ul className="mt-5 space-y-2">
          {(tDeep.raw(`elements.${el}.do`) as string[]).map((x) => <li key={x} className="flex gap-2 text-sm"><Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{x}</li>)}
        </ul>
        <ul className="mt-5 space-y-2 border-t border-hairline pt-5">
          {(tDeep.raw(`elements.${el}.avoid`) as string[]).map((x) => <li key={x} className="flex gap-2 text-sm text-muted"><Icon name="close" className="mt-0.5 h-4 w-4 shrink-0" />{x}</li>)}
        </ul>
      </div>
    </div>
  );
}
