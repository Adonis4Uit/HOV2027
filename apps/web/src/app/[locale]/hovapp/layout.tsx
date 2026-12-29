import { NoticeProvider } from "@/components/ui/Notices";
import { MyLook } from "@/components/layout/MyLook";
import { SpeedMark } from "@/components/ui/SpeedMark";
import { PageTextKeeper } from "@/components/ui/PageText";
import { ScrollHints } from "@/components/layout/ScrollHints";
import { MotionRoot } from "@/components/motion/MotionRoot";
import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppShell } from "@/components/hovapp/AppShell";
import { Opening } from "@/components/brand/Opening";
import { CookieBanner } from "@/components/legal/CookieBanner";
import { TestNotices } from "@/components/legal/TestNotices";
import { ServiceWorker } from "@/components/layout/InstallApp";
import { NativeBridge } from "@/components/hovapp/NativeBridge";
import { PushKeeper } from "@/components/notifications/PushKeeper";
import { WidgetSync } from "@/components/hovapp/WidgetSync";
import { TrailKeeper } from "@/components/layout/TrailKeeper";
import { VisitKeeper } from "@/components/layout/VisitKeeper";
import { OracleProvider } from "@/components/matrix/OracleProvider";
import { tintsOf } from "@/lib/venus-traits-server";
import { SignsHost } from "@/components/tarot/CardSigns";
import { HoldMenu } from "@/components/layout/HoldMenu";
import { LevelKeeper } from "@/components/layout/ReadLevel";
import { SiteUiProvider } from "@/components/ui/SiteUi";
import { getOracle } from "@/lib/oracle";
import { getSettings } from "@/lib/settings";
import { getEmblemOverrides, getSiteImages, getUiMedia } from "@/lib/site-media";
import { say3 } from "@/lib/app-brand";
import { appFontClass } from "@/lib/app-fonts";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "HovApp" });
  const { appBrand } = await getSettings();
  const title = say3(appBrand.title, locale) || `${t("metaTitle")} · House of Venus`;
  const appName = say3(appBrand.opening.appName, locale) || "HOV Venus App";
  return {
    title,
    description: t("metaLead"),
    manifest: `/api/hovapp/manifest?l=${locale}`,
    appleWebApp: { capable: true, title: appName, statusBarStyle: "black-translucent" },
    // Its own icon (not the boutique's): the installed app is «HOV Venus App».
    icons: appBrand.icon ? { apple: appBrand.icon, icon: appBrand.icon } : { apple: "/brand/hovapp-apple-180.png", icon: [{ url: "/brand/hovapp-192.png", sizes: "192x192", type: "image/png" }] },
  };
}
export const viewport: Viewport = { themeColor: "#0A0710" };
/**
 * Always rendered for the request: a cached copy (CDN or ISR) could carry an old skin chosen in the dashboard,
 * which showed for a moment on the first visit. Now the first frame already has the dashboard's skin
 * (or the one this visitor picked, read from the cookie).
 */
export const dynamic = "force-dynamic";

/** /hovapp: the astrology app (its own shell, no boutique header or footer). */
export default async function HovAppLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [settings, oracle, emblems, uiMedia, imgs, jar] = await Promise.all([getSettings(), getOracle(), getEmblemOverrides(), getUiMedia(), getSiteImages(), cookies()]);
  // The visitor's own palette ("skin.rev"): valid only if made after the admin's last default, else the house default.
  const raw = jar.get("hov_skin")?.value ?? "";
  const [pickSkin, pickRev] = raw.split(".");
  const pick = pickSkin && Number(pickRev || 0) === settings.hovApp.skinRev ? pickSkin : null;
  return (
    <>
    <Opening cfg={settings.appBrand.opening} kind="app" locale={locale} />
    <ServiceWorker />
    <NativeBridge />
    <script dangerouslySetInnerHTML={{ __html: `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__hovBip=e})` }} />
    <SiteUiProvider value={{ pay: settings.pay, emergency: settings.emergency, tints: tintsOf(settings.venusTraits), oauth: settings.authProviders, zodiacStyle: settings.zodiacStyle, sections: settings.sections, mobileNav: settings.mobileNav, emblems, planets: imgs.planets, media: uiMedia, features: settings.features, placeOff: settings.placeOff, delicate: settings.delicate }}>
      <OracleProvider patches={oracle.patches} decks={oracle.decks} old={settings.features.deckOldSystem === true}>
        <NoticeProvider config={settings.notices}>
        <SpeedMark /><PageTextKeeper /><MyLook allowed={settings.memberLook} />
        {settings.features.phonePush !== false && <PushKeeper app />}
      {settings.features.homeWidget !== false && <WidgetSync />}
        {settings.features.sinceLast !== false && <VisitKeeper />}
      {settings.features.handOff !== false && <TrailKeeper />}
        <AppShell config={{ skins: settings.hovApp.skins, skin: settings.hovApp.skin, skinPicker: settings.hovApp.skinPicker, curtain: settings.hovApp.curtain, curtainTone: settings.hovApp.curtainTone, curtainEvery: settings.hovApp.curtainEvery, logo: settings.hovApp.logo, homeBanner: settings.hovApp.homeBanner, brand: settings.appBrand, scanner: settings.hovApp.scanner, pick, skinRev: settings.hovApp.skinRev, access: { gates: settings.appPlans.gates, scanFree: settings.appPlans.scanFree }, areas: settings.appAreas, promo: settings.appPromo, offline: settings.appOffline }} fontClass={appFontClass}><div data-shop={settings.shopEnabled ? "on" : "off"} className="contents"><TestNotices cfg={settings.legal} locale={locale} only="app" closeLabel={(await getTranslations("Legal"))("test.close")} />{children}</div></AppShell>
        <CookieBanner cfg={settings.legal} locale={locale} />
        <ScrollHints />
        <LevelKeeper />
        <HoldMenu />
        <SignsHost app />
        {/* Scroll reveals ([data-reveal]) work in the app too: without it, content shared with the site stayed invisible. */}
        <MotionRoot viewLabel="" cursor={false} />
        </NoticeProvider>
      </OracleProvider>
    </SiteUiProvider>
    </>
  );
}
