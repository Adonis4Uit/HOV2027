"use client";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { useSiteUi } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { ELEMENT_OF, SIGNS, type Element } from "@hov/astro/zodiac";

const ELEMENTS: Element[] = ["fire", "earth", "air", "water"];

/** Six questions about how you dress; the answers add up to an element, its signs and where to shop. */
export function ElementQuiz({ cover, compact }: { cover?: string; compact?: boolean }) {
  const t = useTranslations("Quiz");
  const tsn = useTranslations("Signs");
  const { media } = useSiteUi();
  const qs = t.raw("questions") as { q: string; a: [string, string, string, string] }[];
  const [step, setStep] = useState(-1);
  const [score, setScore] = useState<Record<Element, number>>({ fire: 0, earth: 0, air: 0, water: 0 });
  const [picked, setPicked] = useState<number | null>(null);
  const done = step >= qs.length;
  const win = (ELEMENTS.slice().sort((a, b) => score[b] - score[a])[0] ?? "fire") as Element;
  const total = Object.values(score).reduce((a, b) => a + b, 0) || 1;
  const answer = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    setTimeout(() => {
      setScore((s) => ({ ...s, [ELEMENTS[i]!]: s[ELEMENTS[i]!] + 1 }));
      setPicked(null);
      setStep((x) => x + 1);
    }, 420);
  };
  const restart = () => {
    setScore({ fire: 0, earth: 0, air: 0, water: 0 });
    setStep(0);
  };
  return (
    <div className={cn("relative overflow-hidden rounded-3xl bg-[#0C0B0D] text-[#EDE6DA]", compact ? "" : "md:min-h-[520px]")}>
      {cover && <Image src={cover} alt="" fill sizes="100vw" className={cn("object-cover transition-opacity duration-700", step < 0 ? "opacity-55" : "opacity-15")} />}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#0C0B0D] via-[#0C0B0D]/80 to-transparent" />
      <div className="relative p-7 md:p-12">
        {step < 0 ? (
          <div className="max-w-xl">
            <p className="text-[11px] tracking-[0.24em] text-[#C9A46A] uppercase">{t("kicker")}</p>
            <h2 className="mt-3 font-display text-[clamp(2.2rem,5vw,4rem)] leading-[0.95]">{t("title")}</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#EDE6DA]/75">{t("lead", { n: qs.length })}</p>
            <button type="button" onClick={() => setStep(0)} className="mt-8 inline-flex h-12 items-center gap-3 bg-[#EDE6DA] px-8 text-[11px] tracking-[0.24em] text-[#0C0B0D] uppercase transition-transform hover:scale-[1.03]">{t("start")} →</button>
          </div>
        ) : !done ? (
          <div key={step} className="max-w-2xl animate-[hov-fade-in_.45s_both]">
            <div className="flex items-center gap-3">
              {qs.map((_, i) => <span key={i} className={cn("h-1 flex-1 rounded-full transition-colors duration-500", i < step ? "bg-[#C9A46A]" : i === step ? "bg-[#EDE6DA]" : "bg-white/15")} />)}
            </div>
            <p className="mt-6 font-mono text-[11px] tracking-[0.2em] text-[#EDE6DA]/50">{step + 1} / {qs.length}</p>
            <p className="mt-2 font-display text-[clamp(1.6rem,3.5vw,2.6rem)] leading-tight">{qs[step]!.q}</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {qs[step]!.a.map((a, i) => (
                <button key={a} type="button" onClick={() => answer(i)} className={cn("min-h-14 rounded-2xl border px-5 py-4 text-left text-[15px] transition-all duration-300", picked === i ? "scale-[.98] border-[#C9A46A] bg-[#C9A46A] text-[#0C0B0D]" : "border-white/15 bg-white/[0.04] hover:-translate-y-0.5 hover:border-[#C9A46A]/70")}>
                  {a}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid animate-[hov-fade-in_.6s_both] items-center gap-8 md:grid-cols-[220px_1fr]">
            <span className="relative mx-auto block aspect-square w-48 animate-[hov-float_7s_ease-in-out_infinite] md:w-full">
              {media?.[`element.${win}`] ? <Image src={media[`element.${win}`]!} alt="" fill sizes="220px" className="object-contain drop-shadow-[0_20px_40px_rgba(201,164,106,.4)]" /> : <Icon name={win} className="h-full w-full text-[#C9A46A]" />}
            </span>
            <div>
              <p className="text-[11px] tracking-[0.24em] text-[#C9A46A] uppercase">{t("result")}</p>
              <p className="mt-3 font-display text-[clamp(2.4rem,5vw,4.2rem)] leading-[0.95]">{t(`el.${win}.title` as "el.fire.title")}</p>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#EDE6DA]/80">{t(`el.${win}.text` as "el.fire.text")}</p>
              <div className="mt-6 grid max-w-md gap-2">
                {ELEMENTS.map((e) => (
                  <div key={e} className="flex items-center gap-3 text-xs">
                    <span className="w-16 tracking-[0.14em] text-[#EDE6DA]/60 uppercase">{t(`el.${e}.name` as "el.fire.name")}</span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-[#C9A46A] transition-[width] duration-1000" style={{ width: `${(score[e] / total) * 100}%` }} /></span>
                    <span className="w-8 text-right font-mono">{Math.round((score[e] / total) * 100)}%</span>
                  </div>
                ))}
              </div>
              <div className="mt-7 flex flex-wrap gap-2">
                {SIGNS.filter((s) => ELEMENT_OF[s] === win).map((s) => (
                  <Link key={s} href={`/venus/${s}`} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-[11px] tracking-[0.16em] uppercase hover:border-[#C9A46A] hover:text-[#C9A46A]">
                    <Icon name={ZODIAC_ICONS[s]} className="h-4 w-4" /> {tsn(s)}
                  </Link>
                ))}
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href={`/shop?venus=${SIGNS.find((s) => ELEMENT_OF[s] === win)}`} className="inline-flex h-11 items-center bg-[#EDE6DA] px-6 text-[11px] tracking-[0.22em] text-[#0C0B0D] uppercase">{t("shop")} →</Link>
                <button type="button" onClick={restart} className="inline-flex h-11 items-center border border-white/30 px-6 text-[11px] tracking-[0.22em] uppercase hover:border-[#C9A46A]">↺ {t("again")}</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
