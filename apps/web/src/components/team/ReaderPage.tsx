import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { TablePrice } from "@/components/live/TablePrice";
import { ROOM_BTN } from "@/components/tarot-room/room-btn";
import { Link } from "@/i18n/navigation";
import { livePriceOf } from "@/lib/live-server";
import { getSettings } from "@/lib/settings";
import { atTable, bioOf, langName, STAFF_COLS, titlesOf, type StaffCard } from "@/lib/staff";
import { createPublicClient } from "@/lib/supabase/public";
import { StaffFace } from "./Staff";
import { NextTimes } from "./NextTimes";

type Said = { n: number; avg: number | null; list: { stars: number; words: string; at: string; name: string }[] };
export async function readerOf(slug: string): Promise<StaffCard | null> {
  const { data } = await createPublicClient().from("staff_cards" as never).select(STAFF_COLS).eq("slug", slug).eq("shown", true).eq("page", true).maybeSingle();
  return (data as StaffCard | null) ?? null;
}
/** The page of whoever reads (N96, G7): who she is, how a reading with her goes, the next free hours, what people wrote. */
export async function ReaderPage({ slug, app }: { slug: string; app?: boolean }) {
  const c = await readerOf(slug);
  if (!c) notFound();
  const { data } = await createPublicClient().rpc("reader_words" as never, { p_slug: slug } as never);
  return <ReaderView c={c} said={data as unknown as Said | null} app={app} />;
}
export async function ReaderView({ c, said, app }: { c: StaffCard; said: Said | null; app?: boolean }) {
  const [s, t, locale] = await Promise.all([getSettings(app ? "app-live" : "live"), getTranslations("Readers"), getLocale()]), slug = c.slug ?? "", live = c.live && s.features.liveTable !== false, titles = titlesOf(c, locale), bio = bioOf(c, locale), how = bioOf({ bio: c.how }, locale), base = app ? "/hovapp/live" : "/tarot/live";
  return (
    <article className={app ? "" : "mx-auto max-w-[1440px] hov-x pt-8 pb-10 md:pt-14"}>
      <header className="relative isolate overflow-hidden rounded-[28px] bg-[#170b14] text-[#F3E9DD]">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(70%_90%_at_18%_20%,rgba(201,164,106,.28),transparent_70%)]" />
        <div className="grid items-center gap-8 p-6 sm:p-10 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] md:gap-14 lg:p-14">
          <div className="hov-who relative mx-auto aspect-square w-full max-w-[20rem]"><i aria-hidden /><StaffFace c={c} className="h-full w-full text-[7rem] ring-2 ring-[#E8C27A] ring-offset-[8px] ring-offset-[#170b14]" /></div>
          <div><h1 className="font-display text-[clamp(3rem,10vw,6.4rem)] leading-[0.92]">{c.name}</h1>
            {!!titles.length && <p className="mt-4 text-[18px] leading-snug text-[#E8C27A]">{titles.join(" · ")}</p>}
            {live && atTable(c) && <p className="mt-4 flex items-center gap-2.5 text-[16.5px]"><span aria-hidden className="h-2.5 w-2.5 rounded-full bg-[#6FCF97]" />{t("now")}</p>}
            {bio && <p className="mt-6 max-w-2xl text-[18px] leading-relaxed whitespace-pre-line text-white/90">{bio}</p>}
            {!!c.langs?.length && <p className="mt-5 text-[16.5px] text-white/80">{t("langs", { l: c.langs.map((x) => langName(x, locale)).join(", ") })}</p>}
            <div className="mt-8 flex flex-wrap items-end gap-x-8 gap-y-5">{live && <><TablePrice price={livePriceOf(s)} short /><Link href={`${base}?with=${slug}`} className={ROOM_BTN}>{t("live")}</Link></>}<Link href="/readings" className="inline-flex min-h-13 items-center text-[16.5px] underline underline-offset-4 hover:text-[#E8C27A]">{t("written")}</Link></div>
          </div>
        </div>
      </header>
      {live && s.features.liveAsk !== false && <NextTimes id={c.user_id} days={Math.min(21, s.live.ask.days)} href={`${base}?with=${slug}#time`} title={t("next")} none={t("nextNone")} go={t("ask")} />}
      {how && <section className="mt-14 grid gap-x-14 gap-y-5 md:mt-20 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]"><h2 className="font-display text-[clamp(1.9rem,5vw,2.9rem)] leading-tight text-balance">{t("how")}</h2><p className="max-w-3xl text-[18px] leading-[1.75] whitespace-pre-line">{how}</p></section>}
      {!!said?.list.length && <section className="mt-14 md:mt-20"><div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2"><h2 className="font-display text-[clamp(1.9rem,5vw,2.9rem)] leading-tight">{t("words")}</h2>{said.avg !== null && <p className="text-[17px]">{t("avg", { a: said.avg.toLocaleString(locale), n: said.n })}</p>}</div>
        <ul className="mt-7 grid gap-x-12 gap-y-9 md:grid-cols-2">{said.list.map((w) => <li key={w.at} className="border-t border-current/20 pt-5"><p className="font-display text-[1.35rem] leading-snug">{w.words}</p><p className="mt-3 text-[15.5px] opacity-75">{[w.name, new Date(w.at).toLocaleDateString(locale, { month: "long", year: "numeric" })].filter(Boolean).join(", ")}</p></li>)}</ul></section>}
    </article>
  );
}
