import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { HandOff } from "@/components/mine/HandOff";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "HandOff" });
  return { title: `${t("title")} · House of Venus`, description: t("lead"), robots: { index: false } };
}

/** C30: from the phone to the computer and back (switch: Features › handOff). */
export default async function ContinuePage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ c?: string }> }) {
  const [{ locale }, { c }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  if ((await getSettings("continue")).features.handOff === false) notFound();
  const t = await getTranslations("HandOff");
  return (
    <div className="mx-auto max-w-[1200px] hov-x pt-8 pb-20 md:pt-14">
      <header className="mb-10 md:mb-14">
        <h1 className="font-display hov-h1 max-w-3xl text-balance">{t("title")}</h1>
        <p className="mt-4 max-w-xl text-[17.5px] leading-relaxed opacity-80">{t("lead")}</p>
      </header>
      <HandOff code={typeof c === "string" ? c : undefined} />
    </div>
  );
}
