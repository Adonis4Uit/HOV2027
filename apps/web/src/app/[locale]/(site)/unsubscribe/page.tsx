import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { UnsubscribeButton } from "@/components/layout/UnsubscribeButton";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Unsubscribe" });
  return { title: `${t("title")} · House of Venus`, robots: { index: false } };
}

export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ t?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { t: token } = await searchParams;
  const t = await getTranslations("Unsubscribe");
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
      <p className="font-display text-5xl text-gold">♀</p>
      <p className="mt-8 text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h1 className="mt-4 font-display text-[clamp(2.4rem,6vw,4rem)] leading-[0.95]">{t("title")}</h1>
      <p className="mt-5 text-muted">{t("lead")}</p>
      <UnsubscribeButton token={token ?? ""} labels={{ button: t("button"), done: t("done"), invalid: t("invalid"), wait: t("wait") }} />
    </section>
  );
}
