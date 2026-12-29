import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { MyConsult } from "@/components/arcstyle/MyConsult";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

/** Account › My stylist (switch: Features › styleConsult). */
export default async function StyleConsultPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("acc-consult");
  if (!pageOn("/account/style-consult", s.features, s.placeOff)) notFound();
  return <MyConsult max={s.style.photos} />;
}
