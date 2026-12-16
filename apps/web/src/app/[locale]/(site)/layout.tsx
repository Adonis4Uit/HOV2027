import { NoticeProvider } from "@/components/ui/Notices";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BlockedGate } from "@/components/auth/BlockedGate";
import { BagDrawer } from "@/components/bag/BagDrawer";
import { BottomBar } from "@/components/layout/BottomBar";
import { ServiceWorker } from "@/components/layout/InstallApp";
import { MaintenanceGate } from "@/components/layout/MaintenanceGate";
import { NavMotion } from "@/components/layout/NavMotion";
import { ScrollHints } from "@/components/layout/ScrollHints";
import { FloatDock } from "@/components/layout/FloatDock";
import { InstallPrompt } from "@/components/layout/InstallPrompt";
import { RefCapture } from "@/components/layout/RefCapture";
import { BagProvider } from "@/components/bag/BagProvider";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { Intro } from "@/components/motion/Intro";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { getSettings } from "@/lib/settings";
import { getEmblemOverrides, getSiteImages, getUiMedia } from "@/lib/site-media";
import { getOracle } from "@/lib/oracle";
import { OracleProvider } from "@/components/matrix/OracleProvider";
import { SiteUiProvider } from "@/components/ui/SiteUi";
import { SearchPalette } from "@/components/search/SearchPalette";
import { ScrollProgress } from "@/components/layout/ScrollProgress";

/** The public site: header, footer, bag and motion. The admin has its own shell. */
export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, settings, oracle, tm, emblems, td] = await Promise.all([getTranslations("Nav"), getSettings(), getOracle(), getTranslations("Maintenance"), getEmblemOverrides(), getTranslations("Dock")]);
  const planets = (await getSiteImages()).planets;
  const uiMedia = await getUiMedia();
  const note = settings.announcement.enabled ? settings.announcement[locale as "en" | "pl" | "it"] : "";
  // The fan menu follows the switches: nothing from the shop while the shop is off, and the HOV APP when its link is on.
  const shopPath = (h: string) => ["/shop", "/drops", "/checkout"].some((x) => h === x || h.startsWith(x + "/"));
  const dockItems = settings.floatDock.items.filter((x) => settings.shopEnabled || !shopPath(x.href));
  const dock = { ...settings.floatDock, items: settings.hovApp.dock && !dockItems.some((x) => x.href === "/hovapp") ? [...dockItems, { href: "/hovapp", icon: "venus" as const, label: { pl: "HOV APP", en: "HOV APP", it: "HOV APP" } }] : dockItems };
  return (
    <SiteUiProvider value={{ zodiacStyle: settings.zodiacStyle, sections: settings.sections, mobileNav: settings.mobileNav, emblems, planets, media: uiMedia, hovApp: { menu: settings.hovApp.menu, account: settings.hovApp.account }, oauth: settings.authProviders, bottomNav: settings.bottomNav.filter((x) => x.on).map((x) => x.key), bottomIcons: Object.fromEntries(settings.bottomNav.filter((x) => x.icon || x.iconUrl).map((x) => [x.key, { icon: x.icon, iconUrl: x.iconUrl }])), bottomSet: settings.bottomIconSet }}>
    <OracleProvider value={oracle}>
    <NoticeProvider config={settings.notices}>
    <BagProvider enabled={settings.shopEnabled} eurRate={settings.fx.eur_pln}>
      {settings.maintenance.enabled && (
        <MaintenanceGate
          message={settings.maintenance[locale as "pl" | "en" | "it"] ?? ""}
          labels={{ title: tm("title"), lead: tm("lead"), strip: tm("strip"), staff: tm("staff"), manage: tm("manage") }}
        />
      )}
      <SmoothScroll />
      <NavMotion />
      <ScrollHints />
      <Intro />
      <MotionRoot viewLabel={t("view")} />
      {note && (
        <div className="bg-ink px-6 py-2.5 text-center text-[11px] tracking-[0.22em] text-bg uppercase">{note}</div>
      )}
      <SiteHeader shopEnabled={settings.shopEnabled} items={settings.nav} extra={settings.navExtra} locale={locale} sections={settings.sections} />
      <main data-shop={settings.shopEnabled ? "on" : "off"}>{children}</main>
      <SiteFooter shopEnabled={settings.shopEnabled} contact={settings.contact} paymentMethods={settings.paymentMethods} columns={settings.footer} locale={locale} sections={settings.sections} />
      <BagDrawer />
      <SearchPalette />
      <ScrollProgress />
      <BottomBar shopEnabled={settings.shopEnabled} />
      <ServiceWorker />
      <RefCapture />
      <BlockedGate />
      {settings.floatDock.install && <InstallPrompt />}
      <FloatDock dock={dock} labels={{ top: td("top"), menu: td("menu"), close: td("close") }} />
    </BagProvider>
    </NoticeProvider>
    </OracleProvider>
    </SiteUiProvider>
  );
}
