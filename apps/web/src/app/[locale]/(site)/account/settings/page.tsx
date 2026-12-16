import { getTranslations, setRequestLocale } from "next-intl/server";
import { SettingsForm } from "@/components/account/SettingsForm";
import { MyData } from "@/components/account/MyData";
import { Panel } from "@/components/account/ui";
import { getSession } from "@/lib/supabase/server";

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user, profile } = await getSession();
  const [t, tm] = await Promise.all([getTranslations("Account.settings"), getTranslations("MyData")]);
  return (
    <>
    <Panel title={t("title")}>
      <SettingsForm
        email={user?.email ?? ""}
        initial={{
          full_name: profile?.full_name ?? "",
          phone: profile?.phone ?? "",
          locale: profile?.locale ?? locale,
          newsletter: !!profile?.newsletter,
          venus_alerts: !!(profile as { venus_alerts?: boolean } | null)?.venus_alerts,
          notify_off: ((profile as { notify_off?: string[] } | null)?.notify_off ?? []) as string[],
          gender: (profile?.gender as string | null) ?? null,
          address: (profile?.address as Record<string, string>) ?? {},
        }}
      />
    </Panel>
    <Panel title={tm("title")} className="mt-6">
      <MyData />
    </Panel>
    </>
  );
}
