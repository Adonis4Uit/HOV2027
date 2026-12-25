import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SimilarConfirm } from "@/components/shop/SimilarConfirm";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "SimilarPage" });
  return { title: `${t("pageTitle")} · House of Venus`, robots: { index: false } };
}
/** D3: the link of the e-mail «tell me when something similar arrives»: confirm the address, or take it away (?stop=1). */
export default async function Page({ params, searchParams }: { params: Promise<{ locale: string; token: string }>; searchParams: Promise<{ stop?: string }> }) {
  const { locale, token } = await params; setRequestLocale(locale);
  return <SimilarConfirm token={token} stop={!!(await searchParams).stop} />;
}
