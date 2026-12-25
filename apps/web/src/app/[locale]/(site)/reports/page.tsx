import { pageMeta } from "@/lib/page-meta";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import { OracleNav } from "@/components/oracle/OracleNav";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { SiteReportShop } from "@/components/reports/SiteReportShop";
import { PageHero } from "@/components/ui/PageHero";
import { Link } from "@/i18n/navigation";
import { genList } from "@/lib/gen";
import { getSettings, sectionOn } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Reports" });
  return pageMeta(`${t("title")} · House of Venus`, t("lead"), locale);
}

/** Reports written by the AI of the house (Admin › AI › Generators): the shop, how it works, the reviews. */
export default async function ReportsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("reports"))) notFound();
  const t = await getTranslations("Reports");
  const s = await getSettings();
  const items = genList(s.gen, "site");
  const imgs = await getSiteImages();
  let reviews: { stars: number; body: string | null; name: string | null; product: string }[] = [];
  if (s.gen.showReviews) {
    const sb = await createClient();
    const { data } = await sb.from("gen_reviews").select("stars, body, name, product").eq("approved", true).order("created_at", { ascending: false }).limit(9);
    reviews = (data as typeof reviews | null) ?? [];
  }
  const why = [["calculator", "a", "ab"], ["edit", "b", "bb"], ["heart", "c", "cb"]] as const;
  return (
    <>
      <PageHero image={imgs.pages.readings} align="center" kicker={t("kicker")} title1={t("title")} lead={t("lead")}>
        <Link href="/account/reports" className="inline-flex min-h-12 items-center gap-2 border border-white/40 px-6 text-[11px] tracking-[0.24em] text-white uppercase backdrop-blur-sm hover:bg-white/10"><Icon name="journal" className="h-4 w-4" />{t("mine")}</Link>
      </PageHero>
      <OracleNav current="/reports" />
      <section className="mx-auto max-w-[1440px] hov-x py-14 md:py-20">
        <ul className="mb-12 grid gap-4 sm:grid-cols-3">
          {why.map(([ic, a, b], i) => (
            <li key={a} className="flex gap-4 border border-hairline p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold text-gold"><Icon name={ic} className="h-5 w-5" /></span>
              <div className="min-w-0"><p className="text-[11px] tracking-[0.19em] text-muted uppercase">{i + 1} · {t("why.t")}</p><p className="mt-1 font-display text-xl">{t(`why.${a}`)}</p><p className="mt-1 text-sm leading-relaxed text-muted">{t(`why.${b}`)}</p></div>
            </li>
          ))}
        </ul>
        <SiteReportShop items={items} launch={s.gen.launch} />
        {reviews.length > 0 && (
          <div className="mt-20">
            <h2 className="font-display text-3xl">{t("review.list")}</h2>
            <ul className="mt-6 grid gap-4 md:grid-cols-3">
              {reviews.map((r, i) => (
                <li key={i} className="border border-hairline p-5">
                  <p className="flex gap-0.5 text-gold">{Array.from({ length: 5 }, (_, n) => <Icon key={n} name="star" className={n < r.stars ? "h-4 w-4" : "h-4 w-4 opacity-20"} />)}</p>
                  {r.body && <p className="mt-3 text-sm leading-relaxed">“{r.body}”</p>}
                  <p className="mt-3 text-[11px] tracking-[0.18em] text-muted uppercase">{r.name || "—"}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
      <NextPages page="reports" here="/reports" tight />
    </>
  );
}
