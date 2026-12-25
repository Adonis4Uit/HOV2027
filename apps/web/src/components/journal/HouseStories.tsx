import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { HOUSE_DRAW, type HouseKey } from "@/lib/why";
import { houseViews } from "@/lib/why-view";
import { HouseReader } from "./HouseReader";
import { PAPER, WhyDraw } from "./WhyDraw";

const base = (app?: boolean) => (app ? "/hovapp/houses" : "/journal/houses");

/** /journal/houses (C38): the story of the week, then the other nine. */
export async function HouseList({ locale, week, app }: { locale: string; week: HouseKey; app?: boolean }) {
  const [t, all] = await Promise.all([getTranslations({ locale, namespace: "HouseStories" }), houseViews(locale)]);
  const w = all.find((x) => x.k === week)!;
  return (
    <>
      <Link href={`${base(app)}/${w.k}`} className={cn("group grid overflow-hidden rounded-[26px] md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-center", PAPER)}>
        <span className="block p-6 pb-0 sm:p-10 md:pr-0"><span className="mx-auto block aspect-square max-w-[380px] transition-transform duration-700 group-hover:-translate-y-1.5"><WhyDraw k={HOUSE_DRAW[w.k]} draw /></span></span>
        <span className="block p-6 sm:p-10">
          <span className="block text-[15px] text-[#6E2340]">{t("week")}</span>
          <span className="mt-2 block font-display text-[clamp(2.7rem,8vw,4.8rem)] leading-[0.95] break-words">{w.t}</span>
          <span className="mt-3 block font-display text-[1.5rem] leading-snug">{w.s}</span>
          <span className="mt-4 block text-[16px] leading-relaxed text-[#1A1512]/75">{w.y} · {t("min", { n: w.min })}</span>
          <span className="mt-7 inline-flex min-h-12 items-center gap-2.5 rounded-full bg-[#1A1512] px-6 text-[15px] text-[#F1E8DB]">{t("open")}<Icon name="arrow" className="h-[18px] w-[18px]" /></span>
        </span>
      </Link>
      <h2 className="mt-16 font-display text-4xl leading-[1.05] md:mt-24 md:text-5xl">{t("others")}</h2>
      <ul className="mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {all.filter((x) => x.k !== week).map((x) => (
          <li key={x.k}>
            <Link href={`${base(app)}/${x.k}`} className="group flex h-full items-center gap-4 rounded-[20px] border border-hairline p-3 transition-colors hover:border-gold">
              <span className={cn("block w-[96px] shrink-0 rounded-[13px] p-2.5", PAPER)}><span className="block aspect-[4/5] transition-transform duration-500 group-hover:-translate-y-1"><WhyDraw k={HOUSE_DRAW[x.k]} /></span></span>
              <span className="min-w-0"><span className="block font-display text-[1.6rem] leading-tight">{x.t}</span><span className="mt-1 block text-[15px] leading-snug">{x.s}</span><span className="mt-1.5 block text-[13px] text-muted">{x.y} · {t("min", { n: x.min })}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-10 max-w-xl text-[14px] leading-relaxed text-muted">{t("note")}</p>
    </>
  );
}

/** One story: the drawing, four short parts, what to look for, the next house. */
export async function HouseStory({ locale, k, app, shop }: { locale: string; k: HouseKey; app?: boolean; shop: boolean }) {
  const [t, all] = await Promise.all([getTranslations({ locale, namespace: "HouseStories" }), houseViews(locale)]);
  const i = all.findIndex((x) => x.k === k), h = all[i]!, n = all[(i + 1) % all.length]!;
  return (
    <>
      <article className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div><div className={cn("overflow-hidden rounded-[26px] p-6 sm:p-10 lg:sticky lg:top-28", PAPER)}><div className="mx-auto aspect-[4/5] max-h-[520px] max-w-[416px]"><WhyDraw k={HOUSE_DRAW[k]} draw /></div></div></div>
        <div>
          <p className="text-[15px] text-muted">{h.y} · {t("min", { n: h.min })}</p>
          <h1 className="mt-2 font-display text-[clamp(2.7rem,8.6vw,5.2rem)] leading-[0.95] break-words">{h.t}</h1>
          <p className="mt-4 max-w-xl font-display text-[1.55rem] leading-snug">{h.s}</p>
          <HouseReader title={h.t} sub={h.s} p={h.p} lookT={t("look")} look={h.l} />
          {shop && <Link href={{ pathname: "/shop", query: { q: h.t } }} className="mt-7 inline-flex min-h-12 items-center gap-2.5 rounded-full border border-current/30 px-6 text-[15px] transition-colors hover:border-gold"><Icon name="search" className="h-[18px] w-[18px]" />{t("shop")}</Link>}
        </div>
      </article>
      <Link href={`${base(app)}/${n.k}`} className="group mt-16 flex items-center gap-5 rounded-[22px] border border-hairline p-4 transition-colors hover:border-gold sm:gap-8 sm:p-6 md:mt-24">
        <span className={cn("block w-[92px] shrink-0 rounded-[13px] p-2.5 sm:w-[120px]", PAPER)}><span className="block aspect-[4/5]"><WhyDraw k={HOUSE_DRAW[n.k]} /></span></span>
        <span className="min-w-0"><span className="block text-[15px] text-muted">{t("next")}</span><span className="block font-display text-[clamp(1.9rem,6vw,3.2rem)] leading-[1.02]">{n.t}</span><span className="mt-1 block text-[16px] leading-snug">{n.s}</span></span>
        <Icon name="arrow" className="ml-auto hidden h-6 w-6 shrink-0 transition-transform group-hover:translate-x-1 sm:block" />
      </Link>
      <p className="mt-8 max-w-xl text-[14px] leading-relaxed text-muted">{t("note")}</p>
    </>
  );
}
