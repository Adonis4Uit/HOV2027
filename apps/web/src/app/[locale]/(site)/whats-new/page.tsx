import { pageMeta } from "@/lib/page-meta";
import { InnerHead } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import { EmptyBox } from "@/components/ui/EmptyBox";
import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { clientWords, publicNews } from "@/lib/client-news";
import { getSettings } from "@/lib/settings";
import { AREAS, type NewsArea } from "@/lib/whats-new";

export const revalidate = 300;
const ICON: Record<NewsArea, IconName> = { astro: "venus", oracle: "tarot", shop: "shop", account: "account", app: "star", site: "star", admin: "star" };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "ClientNews" });
  return pageMeta(`${t("title")} · House of Venus`, t("lead"), locale);
}

/** What is new in the house, for clients: the latest things first, each with a button that opens it. */
export default async function WhatsNewPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings();
  if (!s.clientNews.on) notFound();
  const [t, tn] = await Promise.all([getTranslations("ClientNews"), getTranslations("Nav")]);
  const fmt = await getFormatter();
  const L = (locale === "en" || locale === "it" ? locale : "pl") as "pl" | "en" | "it";
  const list = publicNews(s), tiles = (await getTranslations("Hub")).raw("t") as Record<string, { n?: string; d?: string }>;
  const days = [...new Set(list.map((n) => n.date))];
  return (
    <>
      <InnerHead pic="news" width="mid" up={["home"]} title={t("title")} lead={t("lead")} />
      <div className="hov-x mx-auto max-w-[1200px]">
      {!list.length && <EmptyBox icon="star" title={t("empty")} href="/shop" cta={tn("shop")} />}
      <div className="space-y-16">
        {days.map((d) => (
          <section key={d} className="grid gap-5 md:grid-cols-[180px_minmax(0,1fr)] md:gap-10">
            <h2 className="font-display text-2xl leading-tight text-gold md:sticky md:top-28 md:self-start">{fmt.dateTime(new Date(`${d}T12:00:00`), { day: "numeric", month: "long", year: "numeric" })}</h2>
            <ul className="divide-y divide-hairline border-y border-hairline">
              {list.filter((n) => n.date === d).map((n) => { const w = clientWords(n, L, tiles); return (
                <li key={n.id}>
                  <Link href={n.page!} className="group flex gap-4 py-6 md:gap-6">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-hairline text-gold transition-colors group-hover:border-gold"><Icon name={ICON[n.area]} className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-2xl leading-tight">{w.t}</span>
                      {w.x && <span className="mt-2 block max-w-2xl text-[16px] leading-relaxed text-muted">{w.x}</span>}
                      <span className="mt-3 block text-sm"><span className="text-muted">{AREAS[n.area][L]} · </span><span className="underline decoration-gold underline-offset-4">{t("open")}</span></span>
                    </span>
                  </Link>
                </li>
              ); })}
            </ul>
          </section>
        ))}
      </div>
      </div>
      <NextPages page="news" here="/whats-new" />
    </>
  );
}
