import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { cn } from "@/lib/cn";
import { JOURNAL_COVERS } from "@/lib/imagery";
import { journal } from "@/lib/mock";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Journal" });
  return { title: t("metaTitle"), description: t("lead") };
}

/** Journal index. Articles become editable from the admin in the next phase. */
export default async function JournalPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Journal");
  const [lead, ...rest] = journal;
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
        <article className="mx-auto grid max-w-[1440px] grid-cols-12 items-end gap-6 px-6">
          <div className="relative col-span-12 aspect-[4/5] overflow-hidden md:col-span-7 md:aspect-[5/4]" data-reveal="curtain">
            <Image src={JOURNAL_COVERS[lead.slug]!} alt="" fill preload placeholder="blur" sizes="(min-width: 768px) 58vw, 100vw" className="object-cover" />
          </div>
          <div className="col-span-12 pb-4 md:col-span-4 md:col-start-9">
            <p className="text-[11px] tracking-[0.28em] text-gold uppercase">{t(`tags.${lead.tag}`)}</p>
            <h2 className="mt-4 font-display text-[clamp(2.2rem,4vw,3.6rem)] leading-[1.02]" data-reveal="mask">{lead.title}</h2>
            <p className="mt-6 font-mono text-[10px] tracking-[0.24em] text-muted uppercase">{t("soon")}</p>
          </div>
        </article>
      )}

      <div className="mx-auto mt-24 grid max-w-[1440px] grid-cols-1 gap-x-6 gap-y-16 px-6 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((a, i) => (
          <article key={a.slug} className={cn("group", i % 3 === 1 && "lg:translate-y-16")}>
            <div className="relative aspect-[4/5] overflow-hidden bg-[#0C0B0D]" data-reveal="curtain" style={{ ["--rd" as string]: `${(i % 3) * 100}ms` }}>
              <Image src={JOURNAL_COVERS[a.slug]!} alt="" fill placeholder="blur" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-[1400ms] ease-[var(--hov-ease)] group-hover:scale-[1.04]" />
            </div>
            <p className="mt-5 text-[11px] tracking-[0.28em] text-muted uppercase">{t(`tags.${a.tag}`)}</p>
            <h3 className="mt-2 font-display text-2xl leading-snug">{a.title}</h3>
          </article>
        ))}
      </div>
    </>
  );
}
