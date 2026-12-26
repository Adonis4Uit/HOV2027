"use client";
// F47: the box on the home page (switch «startHome»): the first of the four questions; the answer opens the page with the other three.
import { useTranslations } from "next-intl";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { START_Q } from "@/lib/start-here";
import { track } from "@/lib/track";

export function StartBand() {
  const t = useTranslations("StartHere"), box = useFeature("startHome"), page = useFeature("startHere");
  if (!box || !page) return null;
  return (
    <section aria-labelledby="start-band" className="mx-auto max-w-[1440px] hov-x pt-10 md:pt-14">
      <div className="grid gap-7 rounded-[22px] bg-[radial-gradient(110%_120%_at_90%_0%,#3d1a3f_0%,#160d14_65%)] p-6 text-[#F3E9DD] sm:p-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-12 lg:p-12">
        <div className="min-w-0"><h2 id="start-band" className="font-display text-[clamp(2.1rem,5vw,3.2rem)] leading-none text-balance">{t("title")}</h2><p className="mt-4 max-w-md text-[17px] leading-relaxed text-white/80">{t("band")}</p></div>
        <div className="min-w-0"><p className="text-[17px]">{t("q.why")}</p><ul className="mt-4 grid gap-2.5 sm:grid-cols-2">{START_Q.why.map((v) => <li key={v}><Link href={`/start?why=${v}`} onClick={() => track("start.home")} className="group flex h-full min-h-14 items-center justify-between gap-4 rounded-2xl border border-white/20 px-5 py-3 text-[17px] leading-snug transition-colors hover:border-[#C9A46A] hover:bg-white/8"><span className="min-w-0">{t(`a.${v}`)}</span><Icon name="arrow" className="h-4 w-4 shrink-0 text-[#E8CB8F] transition-transform group-hover:translate-x-1" /></Link></li>)}</ul></div>
      </div>
    </section>
  );
}
