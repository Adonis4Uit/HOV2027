import { setRequestLocale } from "next-intl/server";
import { LabTest } from "@/components/admin/LabTest";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSiteImages } from "@/lib/site-media";

export const dynamic = "force-dynamic";
const LEAD: Record<string, string> = {
  pl: "Wszystkie testy House of Venus w jednym miejscu: e-maile, powiadomienia, efekty 3D, prezenty, płatności i sprawdzenie stron. Bez kupowania i zamawiania.",
  en: "Every House of Venus test in one place: e-mails, notifications, 3D effects, gifts, payments and a check of the pages. Without buying or ordering.",
  it: "Tutte le prove di House of Venus in un posto solo: email, notifiche, effetti 3D, regali, pagamenti e controllo delle pagine. Senza comprare né ordinare.",
};
const url = (i: unknown) => (typeof i === "string" ? i : ((i as { src?: string } | null)?.src ?? "/media/tarot/03.jpg"));

export default async function LabTestPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("labtest")) return <NoAccess text={d.common.noAccess} />;
  const img = await getSiteImages();
  return (
    <>
      <PageHead title="Lab Test" lead={LEAD[locale] ?? LEAD.en} />
      <LabTest lang={locale} cover={url(img.pages.tarot)} emblem={url(img.emblems.libra)} card="/media/tarot/03.jpg" />
    </>
  );
}
