import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { SettingsForms } from "@/components/admin/SettingsForms";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export default async function AdminSettings({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("settings")) return <NoAccess text={d.common.noAccess} />;
  return (
    <>
      <PageHead title={d.settings.title} lead={d.settings.lead} />
      <SettingsForms s={await getSettings()} d={d} />
    </>
  );
}
