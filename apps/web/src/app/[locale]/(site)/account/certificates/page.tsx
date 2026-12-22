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
      <MyCertificates empty={t("empty")} open={t("open")} />
    </div>
  );
}
