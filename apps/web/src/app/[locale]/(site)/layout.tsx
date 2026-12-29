import { AwayNote } from "@/components/ui/AwayNote";
import { SignsHost } from "@/components/tarot/CardSigns";
import { HoldMenu } from "@/components/layout/HoldMenu";
import { Unclear } from "@/components/ui/Unclear";
import { PageNote } from "@/components/mine/PageNote";
import { UsefulBox } from "@/components/layout/UsefulBox";
import { HandMode } from "@/components/layout/HandMode";
import { WelcomeVenus } from "@/components/venus/WelcomeVenus";
import { NoticeProvider } from "@/components/ui/Notices";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BlockedGate } from "@/components/auth/BlockedGate";
import { BagDrawer } from "@/components/bag/BagDrawer";
import { BagHolds } from "@/components/shop/PieceExtras";
import { ImpersonateBar } from "@/components/admin/ImpersonateBar";
import { BottomBar } from "@/components/layout/BottomBar";
import { ServiceWorker } from "@/components/layout/InstallApp";
import { MaintenanceGate } from "@/components/layout/MaintenanceGate";
import { NavMotion } from "@/components/layout/NavMotion";
import { skyNow } from "@/lib/sky";
import { SIGNS } from "@hov/astro/zodiac";
import { NightFirst, NightMode, SitePointer } from "@/components/layout/SiteFxExtra";
import { SiteSky } from "@/components/layout/SiteSky";
import { CardSparkles, TapMark } from "@/components/layout/TouchFx";
import { SiteTour } from "@/components/layout/SiteTour";
import { ScrollHints } from "@/components/layout/ScrollHints";
import { FloatDock } from "@/components/layout/FloatDock";
import { InstallPrompt } from "@/components/layout/InstallPrompt";
import { RefCapture } from "@/components/layout/RefCapture";
import { BagProvider } from "@/components/bag/BagProvider";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { Opening } from "@/components/brand/Opening";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { pageLookCss } from "@/lib/page-look";
import { getSettings } from "@/lib/settings";
import { getEmblemOverrides, getSiteImages, getUiMedia } from "@/lib/site-media";
import { getOracle } from "@/lib/oracle";
import { OracleProvider } from "@/components/matrix/OracleProvider";
import { tintsOf } from "@/lib/venus-traits-server";
import { LevelKeeper } from "@/components/layout/ReadLevel";
import { SiteUiProvider } from "@/components/ui/SiteUi";
import { SearchPalette } from "@/components/search/SearchPalette";
import { PushKeeper } from "@/components/notifications/PushKeeper";
import { MyLook } from "@/components/layout/MyLook";
import { SpeedMark } from "@/components/ui/SpeedMark";
import { PageTextKeeper } from "@/components/ui/PageText";
import { ScrollProgress } from "@/components/layout/ScrollProgress";
import type { Metadata } from "next";
import { Crumbs } from "@/components/seo/Crumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { Tracker } from "@/components/layout/Tracker";
import { TrailKeeper } from "@/components/layout/TrailKeeper";
import { VisitKeeper } from "@/components/layout/VisitKeeper";
import { CookieBanner } from "@/components/legal/CookieBanner";
import { TestNotices } from "@/components/legal/TestNotices";
import { abs, pick } from "@/lib/seo";
import { getSeo } from "@/lib/seo-server";
import { SITE_URL } from "@/lib/site-url";

/** Search and sharing for every public page; each page may set its own title and description on top. */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const seo = await getSeo();
  const title = pick(seo.title, locale);
  const description = pick(seo.description, locale);
  const image = abs(seo.image);
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    keywords: pick(seo.keywords, locale).split(",").map((x) => x.trim()).filter(Boolean),
    verification: seo.verify.google || seo.verify.pinterest ? { google: seo.verify.google || undefined, other: seo.verify.pinterest ? { "p:domain_verify": seo.verify.pinterest } : undefined } : undefined,
    robots: seo.noindex ? { index: false, follow: false } : undefined,
    openGraph: { siteName: "House of Venus", type: "website", locale: { pl: "pl_PL", en: "en_GB", it: "it_IT" }[locale] ?? "pl_PL", title, description, images: image ? [{ url: image, width: 1200, height: 630 }] : undefined },
    twitter: { card: "summary_large_image", site: seo.twitter ? `@${seo.twitter}` : undefined, title, description, images: image ? [image] : undefined },
  };
}

/** The public site: header, footer, bag and motion. The admin has its own shell. */
export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, settings, oracle, tm, emblems, td, seo] = await Promise.all([getTranslations("Nav"), getSettings(), getOracle(), getTranslations("Maintenance"), getEmblemOverrides(), getTranslations("Dock"), getSeo()]);
  const fx = settings.siteTheme.fx;
  const planets = (await getSiteImages()).planets;
  const uiMedia = await getUiMedia();
  const note = settings.announcement.enabled ? settings.announcement[locale as "en" | "pl" | "it"] : "";
  // The fan menu follows the switches: nothing from the shop while the shop is off, and the HOV APP when its link is on.
  const shopPath = (h: string) => ["/shop", "/drops", "/checkout"].some((x) => h === x || h.startsWith(x + "/"));
  const dockItems = settings.floatDock.items.filter((x) => settings.shopEnabled || !shopPath(x.href));
  const dock = { ...settings.floatDock, items: settings.hovApp.dock && !dockItems.some((x) => x.href === "/hovapp") ? [...dockItems, { href: "/hovapp", icon: "venus" as const, label: { pl: "HOV APP", en: "HOV APP", it: "HOV APP" } }] : dockItems };
  return (
    <>
    {settings.features.nightMode && <NightFirst />}
    <style id="hov-page-look" dangerouslySetInnerHTML={{ __html: pageLookCss(settings.pageLook) }} />
    {/* The opening screen comes first in the page, so it covers everything from the first frame. */}
    <Opening cfg={settings.siteTheme.opening} kind="site" locale={locale} />
    {/* The browser's install offer, kept even if it comes before the page is ready (installStore). */}
    <script dangerouslySetInnerHTML={{ __html: `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__hovBip=e})` }} />
    <SiteUiProvider value={{ pay: settings.pay, emergency: settings.emergency, tints: tintsOf(settings.venusTraits), zodiacStyle: settings.zodiacStyle, sections: settings.sections, mobileNav: settings.mobileNav, emblems, planets, media: uiMedia, hovApp: { menu: settings.hovApp.menu, account: settings.hovApp.account }, oauth: settings.authProviders, bottomNav: settings.bottomNav.filter((x) => x.on).map((x) => x.key), bottomIcons: Object.fromEntries(settings.bottomNav.filter((x) => x.icon || x.iconUrl).map((x) => [x.key, { icon: x.icon, iconUrl: x.iconUrl }])), bottomSet: settings.bottomIconSet, userMenu: settings.userMenu, features: settings.features, placeOff: settings.placeOff, delicate: settings.delicate, away: settings.away.on ? settings.away : undefined, trials: settings.features.pieceTrials === false ? [] : settings.trials.filter((x) => x.status === "on") }}>
    <OracleProvider patches={oracle.patches} decks={oracle.decks} old={settings.features.deckOldSystem === true}>
    <NoticeProvider config={settings.notices}>
    <BagProvider enabled={settings.shopEnabled} eurRate={settings.fx.eur_pln} geo={settings.features.geoCurrency !== false}>
      {settings.features.readableText === false && <style>{":root{--hov-t8:8px;--hov-t9:9px;--hov-t10:10px;--hov-t11:11px;--hov-tr3:.3em;--hov-tr2:.24em;--hov-tr1:.18em}"}</style>}
      {settings.maintenance.enabled && (
        <MaintenanceGate
          message={settings.maintenance[locale as "pl" | "en" | "it"] ?? ""}
          maint={settings.maintenance}
          labels={{ title: tm("title"), lead: tm("lead"), strip: tm("strip"), staff: tm("staff"), manage: tm("manage"), stripTitle: tm("stripTitle"), stripText: tm("stripText"), hide: tm("hide"), disabling: tm("disabling") }}
        />
      )}
      {seo.structured && (
        <JsonLd
          data={[
            { "@context": "https://schema.org", "@type": "Organization", name: "House of Venus", url: SITE_URL, logo: `${SITE_URL}/brand/icon-512.png`, email: settings.contact.email || undefined, sameAs: seo.sameAs.length ? seo.sameAs : undefined },
            { "@context": "https://schema.org", "@type": "WebSite", name: "House of Venus", url: `${SITE_URL}/${locale}`, inLanguage: locale, potentialAction: settings.shopEnabled ? { "@type": "SearchAction", target: `${SITE_URL}/${locale}/shop?q={search_term_string}`, "query-input": "required name=search_term_string" } : undefined },
          ]}
        />
      )}
      {seo.structured && <Crumbs base={`${SITE_URL}/${locale}`} />}
      <Tracker locale={locale} />
      {settings.features.sinceLast !== false && <VisitKeeper />}
      {settings.features.handOff !== false && <TrailKeeper />}
      <CookieBanner cfg={settings.legal} locale={locale} />
      <SmoothScroll />
      <NavMotion fx={fx.nav} enter={fx.enter} look={{ color: fx.curtainColor, mark: fx.curtainMark, logo: fx.curtainLogo }} />
      <SitePointer kind={fx.pointer} />
      <SiteSky kind={fx.sky} moon={fx.sky === "moon" ? skyNow().moon.angle : undefined} planets={fx.sky === "today" ? skyNow().planets.map((p) => ({ body: p.body, lon: SIGNS.indexOf(p.sign) * 30 + p.degree })) : undefined} />
      {settings.features.nightMode && <NightMode />}
      <CardSparkles kind={fx.cursor} />
      <TapMark kind={fx.tap} />
      <ScrollHints />
      <HandMode />
      <LevelKeeper />
      <HoldMenu />
      <SignsHost />
      <SpeedMark /><PageTextKeeper /><MyLook allowed={settings.memberLook} />
      {settings.features.phonePush !== false && <PushKeeper />}
      {settings.features.welcomeVenus !== false && settings.sections.venus && <WelcomeVenus />}
      {settings.features.siteTour !== false && <SiteTour />}
      <MotionRoot viewLabel={t("view")} cursor={fx.pointer === "default"} />
      {note && (
        <div className="bg-ink px-6 py-2.5 text-center text-[11px] tracking-[0.22em] text-bg uppercase">{note}</div>
      )}
      <AwayNote place="strip" />
      <ImpersonateBar />
      <SiteHeader shopEnabled={settings.shopEnabled} items={settings.nav} extra={settings.navExtra} locale={locale} sections={settings.sections} look={settings.headerStyle} />
      <TestNotices cfg={settings.legal} locale={locale} closeLabel={td("close")} />
      <main data-shop={settings.shopEnabled ? "on" : "off"} data-enter={fx.enter} data-scrollfx={fx.scroll}>{children}</main>
      <PageNote />
      {settings.features.unclear !== false && <Unclear />}
      {settings.features.usefulBox !== false && <UsefulBox />}
      <SiteFooter shopEnabled={settings.shopEnabled} contact={settings.contact} paymentMethods={settings.paymentMethods} columns={settings.footer} locale={locale} sections={settings.sections} legal={settings.legal} />
      <BagDrawer />
      <BagHolds />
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
    </>
  );
}
