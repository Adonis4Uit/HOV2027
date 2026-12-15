import { sectionOn } from "@/lib/settings";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { articleBySlug, coverOf, listArticles, tr } from "@/lib/articles";
import { Markdown } from "@/lib/markdown";

export const revalidate = 60;

export async function generateStaticParams() {
  const all = await listArticles(200);
  return routing.locales.flatMap((locale) => all.map((a) => ({ locale, slug: a.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const a = await articleBySlug(slug);
  return a ? { title: `${tr(a.title, locale)} · House of Venus`, description: tr(a.excerpt, locale) } : {};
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
  const more = (await listArticles(4)).filter((x) => x.slug !== a.slug).slice(0, 3);
  const tag = (c: string) => (t.has(`tags.${c}`) ? t(`tags.${c}`) : c);
  return (
    <article>
      <header className="mx-auto max-w-[900px] px-6 pt-16 text-center md:pt-24">
        <Link href="/journal" className="text-[11px] tracking-[0.28em] text-muted uppercase hover:text-ink">← {t("kicker")}</Link>
        <p className="hov-rise mt-10 text-[11px] tracking-[0.32em] text-gold uppercase">{tag(a.category)}</p>
        <h1 className="mt-6 font-display text-[clamp(2.6rem,6vw,5.4rem)] leading-[0.98] tracking-[-0.02em]">
          <span className="hov-mask"><span>{tr(a.title, locale)}</span></span>
        </h1>
        {tr(a.excerpt, locale) && <p className="hov-rise mx-auto mt-8 max-w-2xl font-display text-xl leading-relaxed text-muted italic [animation-delay:200ms]">{tr(a.excerpt, locale)}</p>}
        <p className="hov-rise mt-8 font-mono text-[10px] tracking-[0.24em] text-muted uppercase [animation-delay:300ms]">
          {a.author}{a.published_at ? ` · ${fmt.dateTime(new Date(a.published_at), { dateStyle: "long" })}` : ""}
        </p>
      </header>
      {cover && (
        <div className="mx-auto mt-14 max-w-[1200px] px-6">
          <div className="relative aspect-[16/10] overflow-hidden bg-[#0C0B0D]" data-reveal="curtain">
            <Image src={cover} alt="" fill preload placeholder={typeof cover === "string" ? "empty" : "blur"} sizes="(min-width: 1200px) 1200px, 100vw" className="object-cover" data-parallax="0.06" />
          </div>
        </div>
      )}
      <div className="mx-auto max-w-[680px] px-6 pt-10 text-[17px] leading-[1.8] [&>div>p:first-child]:first-letter:float-left [&>div>p:first-child]:first-letter:mr-3 [&>div>p:first-child]:first-letter:font-display [&>div>p:first-child]:first-letter:text-[4.2rem] [&>div>p:first-child]:first-letter:leading-[0.85] [&>div>p:first-child]:first-letter:text-gold">
        {body ? <Markdown source={body} /> : <p className="mt-6 text-muted">{t("soon")}</p>}
      </div>
      {more.length > 0 && (
        <section className="mx-auto mt-32 max-w-[1440px] border-t border-hairline px-6 pt-16">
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
  );
}
