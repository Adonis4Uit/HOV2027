import { pageMeta } from "@/lib/page-meta";
import { EmptyBox } from "@/components/ui/EmptyBox";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import { getSiteImages } from "@/lib/site-media";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHero } from "@/components/ui/PageHero";
import { Link } from "@/i18n/navigation";
import { sectionOn } from "@/lib/settings";
import { publishedIssues, say } from "@/lib/zine";
import { getZine } from "@/lib/zine-server";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Zine" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}

export default async function ZineArchive({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("zine"))) notFound();
  const [t, zine] = await Promise.all([getTranslations("Zine"), getZine()]);
  if (!zine.enabled) notFound();
  const issues = publishedIssues(zine);
  const [latest, ...rest] = issues;
  return (
    <>
      <PageHero page="zine" image={latest?.cover || (await getSiteImages()).covers.zine} kicker={t("kicker")} title1={t("title1")} title2={t("title2")} lead={t("lead")} />
      <div className="mx-auto max-w-[1440px] hov-x py-14 md:py-20">
        {!latest ? (
          <EmptyBox icon="journal" title={t("empty")} />
        ) : (
          <>
            <Link href={`/zine/${latest.slug}`} className="group grid items-center gap-8 md:grid-cols-[minmax(0,420px)_1fr] md:gap-14" data-cursor="view">
              <div className="relative aspect-[3/4] overflow-hidden rounded-md shadow-[0_30px_80px_-30px_rgba(0,0,0,0.55)] transition duration-700 group-hover:-rotate-1 group-hover:scale-[1.015]">
                {latest.cover && <Image src={latest.cover} alt="" fill sizes="(min-width:768px) 420px, 92vw" className="object-cover" priority />}
                <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/70" />
                <p className="absolute inset-x-0 top-6 text-center font-display text-3xl tracking-[0.06em] text-white">HOUSE OF VENUS</p>
                <p className="absolute inset-x-6 bottom-6 font-display text-3xl leading-tight text-white italic">{say(latest.title, locale)}</p>
              </div>
              <div>
                <p className="text-[11px] tracking-[0.3em] text-gold uppercase">{t("latest")} · N° {latest.no} · {new Date(latest.date).toLocaleDateString(locale, { month: "long", year: "numeric" })}</p>
                <h2 className="mt-3 font-display text-[clamp(36px,5vw,64px)] leading-[1.02]">{say(latest.title, locale)}</h2>
                <p className="mt-3 font-display text-xl text-muted italic">{say(latest.subtitle, locale)}</p>
                <p className="mt-6 text-sm text-muted">{t("pages", { n: latest.pages.filter((p) => p.on).length })}</p>
                <span className="mt-8 inline-flex h-12 items-center rounded-full bg-ink px-7 text-[11px] tracking-[0.24em] text-bg uppercase transition group-hover:bg-plum">{t("read")} →</span>
              </div>
            </Link>
            {rest.length > 0 && (
              <section className="mt-20">
                <h2 className="font-display text-3xl">{t("archive")}</h2>
                <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
                  {rest.map((i) => (
                    <Link key={i.id} href={`/zine/${i.slug}`} className="group">
                      <div className="relative aspect-[3/4] overflow-hidden rounded-md border border-hairline">
                        {i.cover && <Image src={i.cover} alt="" fill sizes="20vw" className="object-cover transition duration-700 group-hover:scale-105" />}
                        <span className="absolute top-3 left-3 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] tracking-[0.16em] text-white">N° {i.no}</span>
                      </div>
                      <p className="mt-3 font-display text-lg leading-tight">{say(i.title, locale)}</p>
                      <p className="text-xs text-muted">{new Date(i.date).toLocaleDateString(locale, { month: "long", year: "numeric" })}</p>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
      <NextPages page="zine" here="/zine" tight />
    </>
  );
}
