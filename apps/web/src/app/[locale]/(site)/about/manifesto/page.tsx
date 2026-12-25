import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { NextPages } from "@/components/ui/NextPages";
import { ManifestoPage } from "@/components/about/ManifestoPage";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "Manifest" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** /about/manifesto (switch: Features › manifestoPage). */
export default async function AboutManifesto({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("about-manifesto");
  if (!pageOn("/about/manifesto", s.features, s.placeOff)) notFound();
  return (
    <>
      <ManifestoPage />
      <NextPages page="about" here="/about/manifesto" />
    </>
  );
}
