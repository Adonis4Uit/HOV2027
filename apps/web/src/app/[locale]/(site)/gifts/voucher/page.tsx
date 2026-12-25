import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { VoucherMaker } from "@/components/gifts/Voucher";
import { pageMeta } from "@/lib/page-meta";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "Voucher" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("lead"), locale);
}
/** D6: a gift voucher with a card of the tarot, chosen by who gives it. */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const settings = await getSettings("gifts/voucher");
  if (!settings.shopEnabled || settings.features.cardVoucher === false) notFound();
  const t = await getTranslations("Voucher");
  return (
    <section className="mx-auto max-w-[1440px] hov-x pt-12 pb-24 md:pt-20 md:pb-36">
      <h1 className="max-w-4xl font-display text-[clamp(2.8rem,7.5vw,5.6rem)] leading-[0.94] text-balance">{t("title")}</h1>
      <p className="mt-6 mb-14 max-w-2xl text-[18px] leading-relaxed">{t("lead")}</p>
      <VoucherMaker />
    </section>
  );
}
