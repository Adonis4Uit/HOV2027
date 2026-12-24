import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CertificateCard, type CertData } from "@/components/lab/Certificate";
import { Link } from "@/i18n/navigation";
import { listAllProducts } from "@/lib/catalog";
import { signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";
import { SITE_URL } from "@/lib/site-url";
import { createPublicClient } from "@/lib/supabase/public";

export const revalidate = 300;
export const metadata: Metadata = { robots: { index: false } };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The digital certificate of one bought piece (reached from the profile or from the QR on the card). */
export default async function CertificatePage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const settings = await getSettings();
  if (!settings.lab.certificate || !UUID.test(id)) notFound();
  const { data } = await createPublicClient().rpc("garment_certificate" as never, { p_item: id } as never);
  const kept = data as CertData | null;
  if (!kept?.id) notFound();
  // The words of the piece in the language of the page; what the order kept stays when the piece is no longer in the shop.
  const p = kept.slug ? (await listAllProducts(locale)).find((x) => x.slug === kept.slug) : null;
  const c: CertData = p ? { ...kept, title: p.title, origin: p.origin || kept.origin, fabric: p.fabric || kept.fabric, color: p.color || kept.color, condition: p.condition || kept.condition, measurements: p.measurements || kept.measurements, note: p.note || kept.note } : kept;
  const [t, { signs }, ui] = await Promise.all([getTranslations("Lab.certificate"), signNames(), getUiMedia()]);
  return (
    <div className="mx-auto max-w-[1440px] hov-x pt-10 pb-24 md:pt-16">
      <CertificateCard c={c} url={`${SITE_URL}/${locale}/certificate/${id}`} signs={signs} bg={ui["lab.certificate"]} />
      <p className="mx-auto mt-8 max-w-xl text-center text-sm leading-relaxed text-muted">{t("about")}</p>
      <p className="mt-4 text-center"><Link href="/account/certificates" className="border-b border-current text-[10px] tracking-[0.22em] uppercase hover:text-gold">{t("all")}</Link></p>
    </div>
  );
}
