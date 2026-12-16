import type { Metadata, Viewport } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppShell } from "@/components/hovapp/AppShell";
import { OracleProvider } from "@/components/matrix/OracleProvider";
import { SiteUiProvider } from "@/components/ui/SiteUi";
import { getOracle } from "@/lib/oracle";
import { getSettings } from "@/lib/settings";
import { getEmblemOverrides, getSiteImages, getUiMedia } from "@/lib/site-media";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "HovApp" });
  return { title: `${t("metaTitle")} · House of Venus`, description: t("metaLead") };
}
export const viewport: Viewport = { themeColor: "#0A0710" };

/** /hovapp: the astrology app (its own shell, no boutique header or footer). */
export default async function HovAppLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [settings, oracle, emblems, uiMedia, imgs] = await Promise.all([getSettings(), getOracle(), getEmblemOverrides(), getUiMedia(), getSiteImages()]);
  return (
    <SiteUiProvider value={{ zodiacStyle: settings.zodiacStyle, sections: settings.sections, mobileNav: settings.mobileNav, emblems, planets: imgs.planets, media: uiMedia }}>
      <OracleProvider value={oracle}>
        <AppShell config={{ skins: settings.hovApp.skins, skin: settings.hovApp.skin, skinPicker: settings.hovApp.skinPicker, curtain: settings.hovApp.curtain, curtainTone: settings.hovApp.curtainTone, curtainEvery: settings.hovApp.curtainEvery, logo: settings.hovApp.logo, homeBanner: settings.hovApp.homeBanner }}><div data-shop={settings.shopEnabled ? "on" : "off"} className="contents">{children}</div></AppShell>
      </OracleProvider>
    </SiteUiProvider>
  );
}
