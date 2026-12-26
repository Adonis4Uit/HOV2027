import { setRequestLocale } from "next-intl/server";
import { CombosPage } from "@/components/admin/Combos";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getAdminNav } from "@/lib/admin-nav-server";

export const dynamic = "force-dynamic";
const LEAD = { pl: "Kilka czynności pod jednym przyciskiem na górze menu. Pasek na dole prowadzi od kroku do kroku.", en: "Several actions under one button on top of the menu. A strip at the bottom takes you from step to step.", it: "Più azioni sotto un pulsante solo, in cima al menu. Una striscia in basso ti porta da un passo all'altro." };
/** Admin, My shortcuts (N90, F10). */
export default async function AdminCombos({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const { user, d, allowed } = await getAdmin(); if (!allowed("combos") || !user) return <NoAccess text={d.common.noAccess} />;
  const { sections, names, combos } = await getAdminNav();
  return <><PageHead title={names.combos ?? "Shortcuts"} lead={LEAD[locale as "it"] ?? LEAD.en} /><CombosPage uid={user.id} first={combos} nav={names} sections={sections} /></>;
}
