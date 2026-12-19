import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { CookieSettingsButton } from "@/components/legal/LegalClient";
import { Link } from "@/i18n/navigation";
import { LEGAL_ICON, LEGAL_SLUGS } from "@/lib/legal-docs";
import { getLegalDoc } from "@/lib/legal-page";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Legal" });
  return { title: `${t("hub")} · House of Venus` };
}

/** All the legal documents in one place, each to read or download as PDF in three languages. */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Legal");
  const docs = await Promise.all(LEGAL_SLUGS.map((s) => getLegalDoc(s, locale)));
  const lead = (b: string) => (b.split("\n").find((l) => l.startsWith("^ ")) ?? b.split("\n").find((l) => l && !l.startsWith("#")) ?? "").replace(/^\^ /, "").replace(/\*\*|\[|\]\([^)]*\)/g, "").slice(0, 150);
  return (
    <section className="mx-auto max-w-[1100px] px-6 pt-14 pb-24 md:pt-20">
      <p className="hov-rise text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h1 className="mt-5 font-display text-[clamp(2.4rem,6vw,4.6rem)] leading-[0.98]"><span className="hov-mask"><span>{t("hub")}</span></span></h1>
      <p className="hov-rise mt-5 max-w-2xl text-muted [animation-delay:120ms]">{t("hubLead")}</p>
      <ul className="mt-12 grid gap-4 md:grid-cols-2" data-stagger>
        {docs.map((d) => (
          <li key={d.slug} className="group relative flex flex-col rounded-3xl border border-hairline bg-surface p-6 transition-colors hover:border-gold">
            <Link href={`/${d.slug}`} className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold/10 text-gold"><Icon name={LEGAL_ICON[d.slug]} className="h-5 w-5" /></span>
              <span className="min-w-0">
                <span className="block font-display text-2xl leading-tight group-hover:text-gold">{d.title}</span>
                <span className="mt-2 line-clamp-2 block text-sm text-muted">{lead(d.body)}…</span>
              </span>
            </Link>
            {d.settings.legal.pdfButtons && (
              <div className="mt-5 flex flex-wrap gap-2 pl-[60px]">
                {(["pl", "en", "it"] as const).map((l) => (
                  <a key={l} href={`/api/legal-pdf/${d.slug}?lang=${l}&dl=1`} className="inline-flex min-h-9 items-center rounded-full border border-hairline px-3.5 text-[10px] tracking-[0.16em] text-muted uppercase hover:border-gold hover:text-ink">PDF · {l}</a>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-12"><CookieSettingsButton label={t("cookieSettings")} /></div>
    </section>
  );
}
