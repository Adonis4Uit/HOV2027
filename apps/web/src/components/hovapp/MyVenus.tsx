"use client";
import Image, { type StaticImageData } from "next/image";
import { useTranslations } from "next-intl";
import type { Sign } from "@hov/astro/zodiac";
import { Link } from "@/i18n/navigation";
import { PALETTES } from "@/lib/style";
import { BirthSetup } from "./BirthSetup";
import { useMyChart } from "./useMyChart";

/** Your own Venus, large, with its emblem and colours. */
export function MyVenus({ emblems }: { emblems: Record<string, StaticImageData | string> }) {
  const t = useTranslations("HovApp.venus");
  const tin = useTranslations("SignsIn");
  const tst = useTranslations("Style");
  const { chart, birth } = useMyChart();
  if (!birth.date) return <BirthSetup />;
  if (!chart) return <div className="h-40 animate-pulse rounded-3xl bg-white/5" />;
  const s = chart.venus.sign as Sign;
  return (
    <Link href={`/hovapp/venus/${s}`} className="group relative block overflow-hidden rounded-3xl border border-[#C9A46A]/40 bg-[linear-gradient(140deg,rgba(122,30,78,.45),rgba(20,10,26,.7))] p-6">
      <div className="flex items-center gap-5">
        <span className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full ring-1 ring-[#C9A46A]/50 transition-transform duration-700 group-hover:rotate-6">
          <Image src={emblems[s]!} alt="" fill sizes="96px" className="object-cover" />
        </span>
        <div className="min-w-0">
          <p className="text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("yours")}</p>
          <p className="mt-1 font-display text-3xl leading-tight">{t("venusIn", { sign: tin(s) })}</p>
          <p className="mt-1 font-display text-[#EDE6DA]/70 italic">{tst(`${s}.archetype`)}</p>
        </div>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-[#EDE6DA]/75">“{tst(`${s}.essence`)}”</p>
      <div className="mt-4 flex items-center justify-between">
        <span className="flex gap-2">{PALETTES[s].map((c) => <span key={c} className="h-7 w-7 rounded-full ring-1 ring-white/20" style={{ background: c }} />)}</span>
        <span className="text-[10px] tracking-[0.22em] text-[#FFE2A8] uppercase">{t("open")} →</span>
      </div>
    </Link>
  );
}
