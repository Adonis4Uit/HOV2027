import { getSettings } from "@/lib/settings";
import { themeCss } from "@/lib/site-themes";
import { Bodoni_Moda, Inter_Tight, JetBrains_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { Providers } from "./providers";
import "../globals.css";

const bodoni = Bodoni_Moda({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], variable: "--font-bodoni", display: "swap" });
const inter = Inter_Tight({ subsets: ["latin", "latin-ext"], variable: "--font-inter-tight", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin", "latin-ext"], variable: "--font-jetbrains", display: "swap" });

/** The installed app is called "House of Venus" everywhere (home screen, iOS, Android, desktop). */
export const metadata = {
  applicationName: "House of Venus",
  appleWebApp: { capable: true, title: "House of Venus", statusBarStyle: "black-translucent" as const },
  formatDetection: { telephone: false },
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const { siteTheme } = await getSettings();
  const skinCss = themeCss(siteTheme);

  return (
    <html lang={locale} suppressHydrationWarning className={`${bodoni.variable} ${inter.variable} ${mono.variable}`}>
      <head>{skinCss && <style id="hov-skin" dangerouslySetInnerHTML={{ __html: skinCss }} />}</head>
      <body>
        <NextIntlClientProvider>
          <Providers defaultTheme={siteTheme.mode}>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
