import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";

export default function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("Home");

  return (
    <main className="mx-auto grid min-h-dvh max-w-[1440px] grid-cols-12 gap-x-6 px-6">
      <header className="col-span-12 flex items-center justify-between border-b border-hairline py-5">
        <span className="font-display text-xl tracking-[0.2em] uppercase">House of Venus</span>
        <span className="font-mono text-xs text-muted">♀ —</span>
      </header>
      <section className="col-span-12 flex flex-col justify-center py-32 md:col-span-8 md:col-start-3">
        <p className="mb-6 text-xs tracking-[0.3em] text-muted uppercase">{t("kicker")}</p>
        <h1 className="font-display text-5xl leading-[1.05] md:text-8xl">{t("title")}</h1>
        <a href="#" className="mt-12 self-start border-b border-gold pb-1 text-sm tracking-[0.2em] uppercase">
          {t("cta")}
        </a>
      </section>
    </main>
  );
}
