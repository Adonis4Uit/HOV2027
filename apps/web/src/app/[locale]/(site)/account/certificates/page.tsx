import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MyCertificates } from "@/components/lab/LabAccount";
import { getSettings } from "@/lib/settings";

export default async function CertificatesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings();
  if (!settings.lab.certificate) notFound();
  const t = await getTranslations("Lab.certificate");
  return (
    <div>
      <p className="text-[10px] tracking-[0.3em] text-gold uppercase">{t("kicker")}</p>
      <h1 className="mt-3 font-display text-4xl leading-none md:text-5xl">{t("mine")}</h1>
      <p className="mt-3 mb-8 max-w-2xl text-sm leading-relaxed text-muted">{t("mineLead")}</p>
      <MyCertificates empty={t("empty")} open={t("open")} />
    </div>
  );
}
