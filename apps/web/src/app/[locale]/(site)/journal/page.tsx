import { sectionOn } from "@/lib/settings";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { coverOf, listArticles, tr } from "@/lib/articles";
import { cn } from "@/lib/cn";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Journal" });
  return { title: t("metaTitle"), description: t("lead") };
}

/** Journal index, written and scheduled from the dashboard. */
export default async function JournalPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("journal"))) notFound();
  const t = await getTranslations("Journal");
  const all = await listArticles();
  const [lead, ...rest] = all;
  const tag = (c: string) => (t.has(`tags.${c}`) ? t(`tags.${c}`) : c);
  return (
    <>
      <header className="mx-auto grid max-w-[1440px] grid-cols-12 gap-6 px-6 pt-16 pb-16 md:pt-24">
        <div className="col-span-12 md:col-span-8">
          <p className="hov-rise text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
          <h1 className="mt-6 font-display text-[clamp(3.2rem,8vw,8rem)] leading-[0.88] tracking-[-0.03em]">
            <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
            <span className="hov-mask [--d:160ms]"><em className="font-normal text-plum dark:text-gold">{t("title2")}</em></span>
          </h1>
        </div>
        <p className="hov-rise col-span-12 self-end text-[15px] leading-relaxed text-muted [animation-delay:300ms] md:col-span-4">{t("lead")}</p>
      </header>

      {lead && (
        <Link href={`/journal/${lead.slug}`} className="group mx-auto grid max-w-[1440px] grid-cols-12 items-end gap-6 px-6" data-cursor="view">
          <div className="relative col-span-12 aspect-[4/5] overflow-hidden bg-[#0C0B0D] md:col-span-7 md:aspect-[5/4]" data-reveal="curtain">
            {coverOf(lead) && <Image src={coverOf(lead)!} alt="" fill preload placeholder={typeof coverOf(lead) === "string" ? "empty" : "blur"} sizes="(min-width: 768px) 58vw, 100vw" className="object-cover transition-transform duration-[1400ms] ease-[var(--hov-ease)] group-hover:scale-[1.03]" />}
          </div>
          <div className="col-span-12 pb-4 md:col-span-4 md:col-start-9">
            <p className="text-[11px] tracking-[0.28em] text-gold uppercase">{tag(lead.category)}</p>
            <h2 className="mt-4 font-display text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.02]" data-reveal="mask">{tr(lead.title, locale)}</h2>
            {tr(lead.excerpt, locale) && <p className="mt-6 text-[15px] leading-relaxed text-muted">{tr(lead.excerpt, locale)}</p>}
            <p className="mt-6 text-[11px] tracking-[0.24em] uppercase transition-colors group-hover:text-gold">{t("read")} →</p>
          </div>
        </Link>
      )}

      <div className="mx-auto mt-24 grid max-w-[1440px] grid-cols-1 gap-x-6 gap-y-16 px-6 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((a, i) => (
          <Link href={`/journal/${a.slug}`} key={a.slug} className={cn("group block", i % 3 === 1 && "lg:translate-y-16")}>
            <div className="relative aspect-[4/5] overflow-hidden bg-[#0C0B0D]" data-reveal="curtain" style={{ ["--rd" as string]: `${(i % 3) * 100}ms` }}>
              {coverOf(a) && <Image src={coverOf(a)!} alt="" fill placeholder={typeof coverOf(a) === "string" ? "empty" : "blur"} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-[1400ms] ease-[var(--hov-ease)] group-hover:scale-[1.04]" />}
            </div>
            <p className="mt-5 text-[11px] tracking-[0.28em] text-muted uppercase">{tag(a.category)}</p>
            <h3 className="mt-2 font-display text-2xl leading-snug decoration-1 underline-offset-4 group-hover:underline">{tr(a.title, locale)}</h3>
          </Link>
        ))}
      </div>
    </>
  );
}
