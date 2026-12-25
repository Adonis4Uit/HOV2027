import { getTranslations, setRequestLocale } from "next-intl/server";
import { FacePicker } from "@/components/account/FacePicker";
import { SettingsForm } from "@/components/account/SettingsForm";
import { TarotDeckChoice } from "@/components/account/TarotDeckChoice";
import { PauseMe } from "@/components/mine/MondayAndPause";
import { JoinAccounts } from "@/components/mine/JoinAccounts";
import { VoiceChoice } from "@/components/mine/Voice";
import { MyLookChoice } from "@/components/account/MyLookChoice";
import { MyData } from "@/components/account/MyData";
import { Panel } from "@/components/account/ui";
import { MyTestMoney } from "@/components/admin/MyTestMoney";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase: sb, user, profile } = await getSession();
  const [tf, set] = await Promise.all([getTranslations("Face"), getSettings()]);
  const salon = !!user && !!set.sections.community && !!(await sb.from("community_profiles").select("id").eq("id", user.id).maybeSingle()).data;
  const [tj, tv, tl, t, tm, td] = await Promise.all([getTranslations("JoinAccounts"), getTranslations("Voice"), getTranslations("MyLook"), getTranslations("Account.settings"), getTranslations("MyData"), getTranslations("DeckChoice")]);
  const tpv = await getTranslations("Privacy");
  const [tpm, tho] = await Promise.all([getTranslations("PauseMe"), getTranslations("HandOff")]);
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
    {set.features.personalLook !== false && user && <div id="look" className="scroll-mt-32"><Panel title={tl("title")} className="mt-6">
      <MyLookChoice allowed={set.memberLook} house={set.siteTheme.skin} />
    </Panel></div>}
    {set.features.myVoice !== false && <div id="voice" className="scroll-mt-32"><Panel title={tv("title")} className="mt-6">
      <VoiceChoice />
    </Panel></div>}
    <div id="tarot" className="scroll-mt-32"><Panel title={td("title")} className="mt-6">
      <TarotDeckChoice />
    </Panel></div>
    {set.features.accountJoin !== false && user && <Panel title={tj("title")} className="mt-6">
      <JoinAccounts />
    </Panel>}
    {set.features.handOff !== false && <Panel title={tho("title")} className="mt-6">
      <p className="max-w-2xl text-[16.5px] leading-relaxed opacity-85">{tho("lead")}</p>
      <Link href="/continue" className="mt-3 inline-flex min-h-12 items-center text-[16.5px] underline underline-offset-[6px]">{tho("open")}</Link>
    </Panel>}
    {set.features.pauseMe !== false && user && <div id="pause" className="scroll-mt-32"><Panel title={tpm("title")} className="mt-6">
      <PauseMe />
    </Panel></div>}
    <Panel title={tm("title")} className="mt-6">
      {set.features.privacyCentre !== false && <p className="mb-6 text-[16.5px] leading-relaxed"><Link href="/account/privacy" className="inline-flex min-h-12 items-center underline underline-offset-[6px]">{tpv("link")}</Link></p>}
      <MyData />
    </Panel>
    </>
  );
}
