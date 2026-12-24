import { NextPages } from "@/components/ui/NextPages";
import { getSettings, sectionOn } from "@/lib/settings";
import { PathStrip } from "@/components/journal/PathStrip";
import { pathsFor } from "@/lib/reading-paths";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { articleBySlug, coverOf, listArticles, minutesOf, tr } from "@/lib/articles";
import { headingId, Markdown } from "@/lib/markdown";
import { ReadingProgress, ShareBar } from "@/components/journal/ReadingTools";
import { NewsletterForm } from "@/components/layout/NewsletterForm";
import { ArrivalsGrid } from "@/components/home/ArrivalsGrid";
import { SIGNS } from "@hov/astro/zodiac";
import { available } from "@/lib/catalog";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { BackLink } from "@/components/ui/BackLink";
import { ArticleTools } from "@/components/journal/ArticleTools";
import { QuoteImage } from "@/components/journal/QuoteImage";
import { JsonLd } from "@/components/seo/JsonLd";
import { abs } from "@/lib/seo";
import { getSeo } from "@/lib/seo-server";
import { SITE_URL } from "@/lib/site-url";

export const revalidate = 60;

export async function generateStaticParams() {
  const all = await listArticles(200);
  return routing.locales.flatMap((locale) => all.map((a) => ({ locale, slug: a.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const a = await articleBySlug(slug);
  if (!a) return {};
  const img = abs(coverOf(a));
  return { title: `${tr(a.title, locale)} · House of Venus`, description: tr(a.excerpt, locale), openGraph: { type: "article", title: tr(a.title, locale), description: tr(a.excerpt, locale), publishedTime: a.published_at ?? undefined, authors: a.author ? [a.author] : undefined, images: img ? [img] : undefined }, twitter: { card: "summary_large_image", images: img ? [img] : undefined } };
}

export default async function ArticlePage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("journal"))) notFound();
  const a = await articleBySlug(slug);
  if (!a) notFound();
  const t = await getTranslations("Journal");
  const fmt = await getFormatter();
  const cover = coverOf(a);
  const body = tr(a.body, locale);
  const list = await listArticles(200);
  const idx = list.findIndex((x) => x.slug === a.slug);
  const newer = idx > 0 ? list[idx - 1] : null;
  const older = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
  const more = list.filter((x) => x.slug !== a.slug && x.category === a.category).concat(list.filter((x) => x.slug !== a.slug && x.category !== a.category)).slice(0, 3);
  const toc = body.split("\n").filter((l) => l.startsWith("## ")).map((l) => ({ id: headingId(l.slice(3)), text: l.slice(3).replace(/[*_`]/g, "") }));
  // Pieces in the mood of the story: a sign named in it, otherwise the newest arrivals.
  const text = `${a.slug} ${tr(a.title, "en")} ${tr(a.body, "en")}`.toLowerCase();
  const named = SIGNS.find((sg) => text.includes(sg));
  const stock = await available(locale);
  const related = (named ? stock.filter((p) => p.venus.includes(named)) : stock.filter((p) => p.isNew)).slice(0, 8);
  const fmtP = priceFormatter(locale);
  const { signsIn } = await signNames();
  const cardLabels = await productCardLabels();
  const tag = (c: string) => (t.has(`tags.${c}`) ? t(`tags.${c}`) : c);
  const set = await getSettings("article"), paths = set.features.readingPaths === false ? [] : await pathsFor(set.readingPaths, locale);
  const seo = await getSeo();
  return (
    <>
    <article>
      {seo.structured && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Article",
            headline: tr(a.title, locale),
            description: tr(a.excerpt, locale) || undefined,
            image: abs(cover) ? [abs(cover)] : undefined,
            datePublished: a.published_at ?? undefined,
            author: { "@type": "Person", name: a.author || "House of Venus" },
            publisher: { "@type": "Organization", name: "House of Venus", logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/icon-512.png` } },
            inLanguage: locale,
            mainEntityOfPage: `${SITE_URL}/${locale}/journal/${a.slug}`,
          }}
        />
      )}
      <ReadingProgress />
      <header className="mx-auto max-w-[900px] hov-x pt-6 text-center md:pt-8">
        <BackLink href="/journal">{t("kicker")}</BackLink>
        <p className="hov-rise mt-10 text-[11px] tracking-[0.32em] text-gold uppercase">{tag(a.category)}</p>
        <h1 className="mt-6 font-display hov-h1">
          <span className="hov-mask"><span>{tr(a.title, locale)}</span></span>
        </h1>
        {tr(a.excerpt, locale) && <p className="hov-rise mx-auto mt-8 max-w-2xl font-display text-xl leading-relaxed text-muted italic [animation-delay:200ms]">{tr(a.excerpt, locale)}</p>}
        <p className="hov-rise mt-8 font-mono text-[10px] tracking-[0.24em] text-muted uppercase [animation-delay:300ms]">
          {a.author}{a.published_at ? ` · ${fmt.dateTime(new Date(a.published_at), { dateStyle: "long" })}` : ""} · {t("minutes", { n: minutesOf(a, locale) })}
        </p>
      </header>
      {cover && (
        <div className="mx-auto mt-14 max-w-[1200px] hov-x">
          {/* The whole picture, never cropped: a soft blurred copy fills the frame around it on wide screens. */}
          <div className="relative aspect-[4/5] animate-[hov-settle_1.1s_var(--hov-ease)_both] overflow-hidden bg-[#0C0B0D] sm:aspect-[16/10]">
            <Image src={cover} alt="" fill aria-hidden sizes="400px" quality={40} className="scale-110 object-cover opacity-60 blur-2xl" />
            <Image src={cover} alt="" fill preload placeholder={typeof cover === "string" ? "empty" : "blur"} sizes="(min-width: 1200px) 1200px, 100vw" className="object-cover sm:object-contain" />
          </div>
        </div>
      )}
      <div className="mx-auto mt-10 flex max-w-[1200px] flex-col items-start gap-3 hov-x md:items-center"><ShareBar title={tr(a.title, locale)} labels={{ share: t("share"), copy: t("copyLink"), copied: t("copied") }} /><ArticleTools slug={a.slug} /><QuoteImage title={tr(a.title, locale)} /></div>
      {toc.length > 1 && (
        <nav className="mx-auto mt-12 max-w-[680px] border-y border-hairline hov-x py-6">
          <p className="text-[10px] tracking-[0.28em] text-muted uppercase">{t("toc")}</p>
          <ol className="mt-4 space-y-2">
            {toc.map((h, n) => (
              <li key={h.id}><a href={`#${h.id}`} className="group flex gap-3 font-display text-lg leading-snug hover:text-gold"><span className="font-mono text-[11px] text-gold">0{n + 1}</span>{h.text}</a></li>
            ))}
          </ol>
        </nav>
      )}
      <div data-article-body className="mx-auto max-w-[680px] hov-x pt-10 text-[17px] leading-[1.8] [&>div>p:first-child]:first-letter:float-left [&>div>p:first-child]:first-letter:mr-3 [&>div>p:first-child]:first-letter:font-display [&>div>p:first-child]:first-letter:text-[4.2rem] [&>div>p:first-child]:first-letter:leading-[0.85] [&>div>p:first-child]:first-letter:text-gold">
        {body ? <Markdown source={body} /> : <p className="mt-6 text-muted">{t("soon")}</p>}
      </div>
      <div className="mx-auto mt-16 flex max-w-[680px] justify-center hov-x"><ShareBar title={tr(a.title, locale)} labels={{ share: t("share"), copy: t("copyLink"), copied: t("copied") }} /></div>

      <PathStrip slug={a.slug} paths={paths.filter((p) => p.steps.some((x) => x.slug === a.slug))} />

      {(newer || older) && (
        <nav className="mx-auto mt-20 grid max-w-[1440px] grid-cols-2 border-y border-hairline">
          {[[older, t("prev"), "text-left items-start"], [newer, t("next"), "text-right items-end border-l border-hairline"]].map(([x, label, cls], n) =>
            x ? (
              <Link key={n} href={`/journal/${(x as typeof a).slug}`} className={`group flex flex-col gap-3 px-6 py-10 ${cls}`}>
                <span className="font-mono text-[10px] tracking-[0.28em] text-muted uppercase">{label as string}</span>
                <span className="max-w-md font-display text-[clamp(1.3rem,2.4vw,2.2rem)] leading-tight group-hover:italic">{tr((x as typeof a).title, locale)}</span>
              </Link>
            ) : (
              <span key={n} className={cls as string} />
            ),
          )}
        </nav>
      )}

      {related.length > 0 && (
        <section className="mx-auto mt-24 max-w-[1440px] hov-x">
          <p className="mb-10 text-[11px] tracking-[0.32em] text-muted uppercase">{t("related")}</p>
          <ArrivalsGrid pieces={related} prices={Object.fromEntries(related.map((p) => [p.slug, fmtP.format(p.price)]))} was={Object.fromEntries(related.filter((p) => p.onSale && p.was).map((p) => [p.slug, fmtP.format(p.was!)]))} signsIn={signsIn} labels={cardLabels} limit={4} />
        </section>
      )}

      <section className="mx-auto mt-24 max-w-[1440px] hov-x">
        <div className="grid grid-cols-1 items-end gap-8 bg-[#0C0B0D] p-8 text-[#EDE6DA] md:grid-cols-2 md:p-14">
          <div>
            <p className="text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">♀ {t("nlTitle")}</p>
            <p className="mt-4 max-w-md font-display text-3xl leading-tight">{t("nlLead")}</p>
          </div>
          <NewsletterForm dark />
        </div>
      </section>

      {more.length > 0 && (
        <section className="mx-auto mt-32 max-w-[1440px] border-t border-hairline hov-x pt-16">
          <p className="mb-10 text-[11px] tracking-[0.32em] text-muted uppercase">{t("more")}</p>
          <div className="grid gap-x-6 gap-y-12 md:grid-cols-3">
            {more.map((m) => {
              const c = coverOf(m);
              return (
                <Link key={m.slug} href={`/journal/${m.slug}`} className="group">
                  <div className="relative aspect-[4/5] overflow-hidden bg-[#0C0B0D]">
                    {c && <Image src={c} alt="" fill placeholder={typeof c === "string" ? "empty" : "blur"} sizes="(min-width: 768px) 33vw, 100vw" className="object-cover transition-transform duration-[1400ms] group-hover:scale-[1.04]" />}
                  </div>
                  <p className="mt-5 text-[11px] tracking-[0.28em] text-muted uppercase">{tag(m.category)}</p>
                  <h3 className="mt-2 font-display text-2xl leading-snug">{tr(m.title, locale)}</h3>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </article>
      <NextPages page="journal" />
    </>
  );
}
