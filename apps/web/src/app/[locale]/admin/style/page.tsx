import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { StyleDesk } from "@/components/admin/StyleDesk";
import { StylePrices } from "@/components/admin/StylePrices";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
const T = {
  pl: { title: "Stylistka i pakiet Matrycy", lead: "Konsultacje od ankiety do lookbooka, a niżej ceny i to, co jest za darmo." },
  en: { title: "The stylist and the Matrix pack", lead: "The consultations from the survey to the lookbook; below, the prices and what is free." },
  it: { title: "Stilista e pacchetto Matrice", lead: "Le consulenze dal questionario al lookbook; sotto, i prezzi e che cosa è gratis." },
};
/** Admin › Stylist (N103). In the reader's panel the same page, without the prices. */
export default async function AdminStyle({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed, role, user } = await getAdmin();
  if (!allowed("readings") || !user) return <NoAccess text={d.common.noAccess} />;
  const t = T[(locale in T ? locale : "en") as "en"], s = await getSettings();
  return (
    <>
      <PageHead title={t.title} lead={t.lead} />
      <div className="space-y-6"><StyleDesk me={user.id} boss={role === "admin"} />{allowed("settings") && <StylePrices cfg={s.style} rate={s.fx.eur_pln} />}</div>
    </>
  );
}
