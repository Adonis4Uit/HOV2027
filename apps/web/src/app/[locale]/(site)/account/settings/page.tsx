import { getTranslations, setRequestLocale } from "next-intl/server";
import { FacePicker } from "@/components/account/FacePicker";
import { SettingsForm } from "@/components/account/SettingsForm";
import { TarotDeckChoice } from "@/components/account/TarotDeckChoice";
import { MyData } from "@/components/account/MyData";
import { Panel } from "@/components/account/ui";
import { MyTestMoney } from "@/components/admin/MyTestMoney";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase: sb, user, profile } = await getSession();
  const [tf, set] = await Promise.all([getTranslations("Face"), getSettings()]);
  const salon = !!user && !!set.sections.community && !!(await sb.from("community_profiles").select("id").eq("id", user.id).maybeSingle()).data;
  const [t, tm, td] = await Promise.all([getTranslations("Account.settings"), getTranslations("MyData"), getTranslations("DeckChoice")]);
  return (
    <>
    <div id="face" className="scroll-mt-32"><Panel title={tf("title")} className="mb-6"><FacePicker salon={salon} /></Panel></div>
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
    {profile?.role === "admin" && (
      <Panel title={{ pl: "Pieniądze i Venus Point do testów", en: "Test money and Venus Points", it: "Soldi e Venus Point di prova" }[locale as "pl"] ?? "Test money"} className="mt-6">
        <MyTestMoney lang={locale} />
      </Panel>
    )}
    <div id="tarot" className="scroll-mt-32"><Panel title={td("title")} className="mt-6">
      <TarotDeckChoice />
    </Panel></div>
    <Panel title={tm("title")} className="mt-6">
      <MyData />
    </Panel>
    </>
  );
}
