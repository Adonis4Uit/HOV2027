import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ConsultPage } from "@/components/arcstyle/ConsultPage";
import { getOracle } from "@/lib/oracle";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

/** The same page as /consultations, inside the HOV APP. */
export default async function AppConsultPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-stylist");
  if (!pageOn("/hovapp/stylist", s.features, s.placeOff)) notFound();
  const names = (await getOracle()).arcana.map((a) => a.name[pickLang(locale)]);
  return <ConsultPage cfg={s.style} payment={s.payment} names={names} app />;
}
