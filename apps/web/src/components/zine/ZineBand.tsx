import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { publishedIssues, say } from "@/lib/zine";
import { getZine } from "@/lib/zine-server";

/** A band to the latest issue of the Zine (home and Journal); hidden by Admin › Zine › band, or with no issue. */
export async function ZineBand({ className = "" }: { className?: string }) {
  const zine = await getZine();
  const issue = zine.enabled && zine.promo ? publishedIssues(zine)[0] : undefined;
  if (!issue) return null;
  const [t, locale] = await Promise.all([getTranslations("Zine"), getLocale()]);
  return (
    <section className={`mx-auto max-w-[1440px] px-4 py-10 sm:px-6 md:py-14 ${className}`}>
      <Link href={`/zine/${issue.slug}`} className="group relative grid overflow-hidden rounded-[28px] bg-[#0E0B0C] text-[#F1E9DC] md:grid-cols-[1fr_minmax(0,360px)]" data-cursor="view">
        <div className="relative z-10 flex flex-col justify-center gap-3 p-7 md:p-12">
          <p className="text-[11px] tracking-[0.3em] text-[#E3C48E] uppercase">{t("band")} · N° {issue.no}</p>
          <h2 className="font-display text-[clamp(30px,4.4vw,58px)] leading-[1.02]">{say(issue.title, locale)}</h2>
          <p className="font-display text-lg italic opacity-75">{say(issue.subtitle, locale)}</p>
          <span className="mt-3 inline-flex h-11 w-fit items-center rounded-full border border-[#E3C48E]/60 px-6 text-[11px] tracking-[0.24em] uppercase transition group-hover:bg-[#E3C48E] group-hover:text-[#0E0B0C]">{t("bandCta")} →</span>
        </div>
        <div className="relative hidden min-h-[320px] md:block">
          {issue.cover && <Image src={issue.cover} alt="" fill sizes="360px" className="object-cover transition duration-[1.2s] group-hover:scale-105" />}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0E0B0C] via-transparent to-transparent" />
        </div>
        {issue.cover && <Image src={issue.cover} alt="" fill sizes="100vw" className="object-cover opacity-25 md:hidden" />}
      </Link>
    </section>
  );
}
