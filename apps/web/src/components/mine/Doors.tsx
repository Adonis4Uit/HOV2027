"use client";
// The ways in to the pages of N48 that keep something: from /tarot to the spread of the season and to «Did it come true?», from the numbers to their diary.
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { DeckBack } from "@/components/matrix/CardBack";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { seasonOf } from "@/lib/season-of";

const BOX = "group relative flex min-h-[250px] flex-col overflow-hidden rounded-[26px] p-6 text-[#F3E9DD] sm:min-h-[290px] sm:p-9";
const Go = () => <Icon name="arrow" className="h-5 w-5 text-[#E8CB8F] transition-transform group-hover:translate-x-1.5" />;

export function TarotDoors({ app, className }: { app?: boolean; className?: string }) {
  const s = useTranslations("SeasonSpread"), a = useTranslations("AfterReading"), season = useFeature("seasonSpread"), after = useFeature("cameTrue"), [n, setN] = useState(0);
  useEffect(() => setN(seasonOf(new Date()).n), []);
  if (!season && !after) return null;
  return (
    <div className={cn("grid gap-5", season && after && "md:grid-cols-2", className)}>
      {season && <Link href={app ? "/hovapp/season" : "/tarot/season"} className={BOX} style={{ background: "radial-gradient(110% 120% at 95% 0%, #1f3050 0%, #160d14 66%)" }}>
        <span className="font-display text-[clamp(1.9rem,6vw,2.7rem)] leading-[1]">{s("metaTitle")}</span>
        <span className="mt-3 max-w-[21rem] text-[16.5px] leading-relaxed text-white/80">{s("metaDescription")}</span>
        <span className="mt-auto flex items-end justify-between gap-6 pt-7"><span className="flex items-center gap-3 text-[16.5px]">{n > 0 && s(`n.${n}` as "n.1")}<Go /></span>
          <span aria-hidden className="flex shrink-0">{[0, 1, 2, 3].map((i) => <span key={i} className="relative -ml-5 block aspect-[2/3] w-[52px] origin-bottom rounded-[6px] transition-transform duration-500 first:ml-0 group-hover:-translate-y-2 sm:w-[64px]" style={{ transform: `rotate(${(i - 1.5) * 7}deg)`, transitionDelay: `${i * 45}ms` }}><DeckBack /></span>)}</span></span>
      </Link>}
      {after && <Link href={app ? "/hovapp/after" : "/tarot/after"} className={BOX} style={{ background: "radial-gradient(110% 120% at 95% 0%, #5b2320 0%, #160d14 66%)" }}>
        <span className="font-display text-[clamp(1.9rem,6vw,2.7rem)] leading-[1]">{a("metaTitle")}</span>
        <span className="mt-3 max-w-[21rem] text-[16.5px] leading-relaxed text-white/80">{a("metaDescription")}</span>
        <span className="mt-auto flex items-end justify-between gap-6 pt-7"><span className="flex items-center gap-3 text-[16.5px]">{a("mine")}<Go /></span>
          <span aria-hidden className="relative grid h-[92px] w-[92px] shrink-0 place-items-center rounded-full border border-[#E8CB8F]/50 font-display text-[2.6rem] leading-none text-[#E8CB8F] transition-transform duration-700 before:absolute before:-top-1 before:left-1/2 before:h-2 before:w-2 before:-translate-x-1/2 before:rounded-full before:bg-[#E8CB8F] before:transition-transform group-hover:rotate-[8deg]">30</span></span>
      </Link>}
    </div>
  );
}
