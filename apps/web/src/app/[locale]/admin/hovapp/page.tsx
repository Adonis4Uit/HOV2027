import { setRequestLocale } from "next-intl/server";
import { HovAppManager, hovAppLead } from "@/components/admin/HovAppManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";
import { getAllGarments } from "@/lib/tryon";

export const dynamic = "force-dynamic";

/** The second dashboard: everything that belongs to the HOV APP and its fitting room. */
export default async function AdminHovApp({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("hovapp")) return <NoAccess text={d.common.noAccess} />;
  const [s, g] = await Promise.all([getSettings(), getAllGarments()]);
  return (
    <>
      <PageHead title={d.nav.hovapp ?? "HOV APP"} lead={hovAppLead(locale)} />
      <HovAppManager initial={{ app: s.hovApp, plans: s.appPlans, garments: g.list, saved: g.saved }} savedLabel={d.common.saved} errorLabel={d.common.error} />
    </>
  );
}
