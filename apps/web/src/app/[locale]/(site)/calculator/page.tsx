import { sectionOn } from "@/lib/settings";
import { notFound } from "next/navigation";
import { getSiteImages } from "@/lib/site-media";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CalculatorExperience } from "@/components/calculator/CalculatorExperience";
import { cityById } from "@/lib/cities";

type Search = { d?: string; t?: string; c?: string; n?: string };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Calculator" });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default async function CalculatorPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Search>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("calculator"))) notFound();
  const q = await searchParams;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(q.d ?? "") ? q.d! : "";
  const time = /^\d{2}:\d{2}$/.test(q.t ?? "") ? q.t! : "";
  const city = q.c && /^\d+$/.test(q.c) ? cityById(Number(q.c)) : null;
  const name = (q.n ?? "").slice(0, 40);
  return (
    <CalculatorExperience
      portraits={(await getSiteImages()).portraits}
      cover={(await getSiteImages()).pages.calculator}
      initial={{ date, time: city ? time : "", cityId: city?.id ?? null, name }}
      initialCity={city ? { id: city.id, name: city.name, country: city.country, region: city.region, timeZone: city.timeZone } : null}
    />
  );
}
