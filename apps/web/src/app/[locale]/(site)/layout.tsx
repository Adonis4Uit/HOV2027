import { getTranslations, setRequestLocale } from "next-intl/server";
import { BagDrawer } from "@/components/bag/BagDrawer";
import { BottomBar } from "@/components/layout/BottomBar";
import { ServiceWorker } from "@/components/layout/InstallApp";
import { BagProvider } from "@/components/bag/BagProvider";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { Intro } from "@/components/motion/Intro";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { getSettings } from "@/lib/settings";
import { getOracle } from "@/lib/oracle";
import { OracleProvider } from "@/components/matrix/OracleProvider";
import { SiteUiProvider } from "@/components/ui/SiteUi";

/** The public site: header, footer, bag and motion. The admin has its own shell. */
export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, settings, oracle] = await Promise.all([getTranslations("Nav"), getSettings(), getOracle()]);
  const note = settings.announcement.enabled ? settings.announcement[locale as "en" | "pl" | "it"] : "";
  return (
    <SiteUiProvider value={{ zodiacStyle: settings.zodiacStyle, sections: settings.sections, mobileNav: settings.mobileNav }}>
    <OracleProvider value={oracle}>
    <BagProvider enabled={settings.shopEnabled} eurRate={settings.fx.eur_pln}>
      <SmoothScroll />
      <Intro />
      <MotionRoot viewLabel={t("view")} />
      {note && (
        <div className="bg-ink px-6 py-2.5 text-center text-[11px] tracking-[0.22em] text-bg uppercase">{note}</div>
      )}
      <SiteHeader shopEnabled={settings.shopEnabled} items={settings.nav} extra={settings.navExtra} locale={locale} sections={settings.sections} />
      <main>{children}</main>
      <SiteFooter shopEnabled={settings.shopEnabled} contact={settings.contact} paymentMethods={settings.paymentMethods} columns={settings.footer} locale={locale} sections={settings.sections} />
      <BagDrawer />
      <BottomBar shopEnabled={settings.shopEnabled} />
      <ServiceWorker />
    </BagProvider>
    </OracleProvider>
    </SiteUiProvider>
  );
}
