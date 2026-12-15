import { sectionOn } from "@/lib/settings";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Icon } from "@/components/icons/Icon";
import { MatrixExperience } from "@/components/matrix/MatrixExperience";
import { Link } from "@/i18n/navigation";
import { ArcanaRibbon } from "@/components/matrix/ArcanaRibbon";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Matrix" });
  return { title: `${t("metaTitle")} · House of Venus`, description: t("lead") };
}

export default async function MatrixPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("matrix"))) notFound();
  const t = await getTranslations("Matrix");
  return (
    <>
      <header className="mx-auto max-w-[1100px] px-6 pt-16 text-center md:pt-24">
        <p className="hov-rise text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
        <h1 className="mt-6 font-display text-[clamp(3rem,8vw,7.5rem)] leading-[0.88] tracking-[-0.03em]">
          <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
          <span className="hov-mask [--d:160ms]"><em className="font-normal text-plum dark:text-gold">{t("title2")}</em></span>
        </h1>
        <p className="hov-rise mx-auto mt-8 max-w-2xl text-[16px] leading-relaxed text-muted [animation-delay:300ms]">{t("lead")}</p>
      </header>
      <ArcanaRibbon locale={locale} className="mt-10" />
      <section className="mx-auto max-w-[1440px] px-6 pt-8">
        <Suspense>
          <MatrixExperience />
        </Suspense>
      </section>
      <section className="mx-auto mt-28 grid max-w-[1440px] grid-cols-1 gap-6 px-6 md:grid-cols-3">
        {(["how", "cards", "deep"] as const).map((k, i) => (
          <div key={k} className="border-t border-hairline pt-6" data-reveal="rise" style={{ ["--rd" as string]: `${i * 100}ms` }}>
            <p className="font-mono text-[10px] tracking-[0.3em] text-gold">0{i + 1}</p>
            <h2 className="mt-4 font-display text-2xl">{t(`about.${k}.title`)}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">{t(`about.${k}.text`)}</p>
          </div>
        ))}
      </section>
      <div className="mx-auto mt-16 flex max-w-[1440px] flex-wrap gap-4 px-6">
        <Link href="/tarot" className="inline-flex h-12 items-center gap-3 border border-ink px-8 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg"><Icon name="tarot" className="h-4 w-4" /> {t("toTarot")}</Link>
        <Link href="/numerology" className="inline-flex h-12 items-center gap-3 border border-ink px-8 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg"><Icon name="numerology" className="h-4 w-4" /> {t("toNumerology")}</Link>
      </div>
    </>
  );
}
