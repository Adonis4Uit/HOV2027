import { DraftPill } from "@/components/admin/DraftPill";
import { EditHere } from "@/components/admin/live/EditHere";
import { draftMine, draftRows } from "@/lib/drafts";
import { getSettings } from "@/lib/settings";
import { themeCss } from "@/lib/site-themes";
import { Bodoni_Moda, Inter_Tight, JetBrains_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getMessages, getTimeZone, setRequestLocale } from "next-intl/server";
import { I18nProvider } from "@/components/layout/I18nProvider";
import { i18nVersion } from "@/lib/i18n-store";
import { routing } from "@/i18n/routing";
import { Providers } from "./providers";
import { AdminBack } from "@/components/layout/AdminBack";
import { ShellGuard } from "@/components/layout/ShellGuard";
import { appFontClass } from "@/lib/app-fonts";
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
  const [{ siteTheme, features }, messages, timeZone] = await Promise.all([getSettings(), getMessages(), getTimeZone()]);
  const drafting = (await draftMine()) ? (await draftRows()).length : -1;
  const texts = i18nVersion(locale, messages as Record<string, unknown>);
  const skinCss = themeCss(siteTheme);

  return (
    <html lang={locale} suppressHydrationWarning className={`${bodoni.variable} ${inter.variable} ${mono.variable} ${appFontClass}`}>
      <head>
        {/* The texts for the browser, kept for a year (lib/i18n-store.ts). */}
        <script async src={`/i18n/${texts}.js`} />
        {skinCss && <style id="hov-skin" dangerouslySetInnerHTML={{ __html: skinCss }} />}
        {/* If the page arrives without its stylesheet (it can happen for a few seconds while a new version is being
            published), reload once so the visitor never sees a bare page. */}
        <script dangerouslySetInnerHTML={{ __html: `addEventListener("load",function(){try{if(getComputedStyle(document.documentElement).getPropertyValue("--hov-bg").trim())return;var k="hov-css-retry",t=+sessionStorage.getItem(k)||0;if(Date.now()-t<20000)return;sessionStorage.setItem(k,Date.now());setTimeout(function(){location.reload()},400)}catch(e){}})` }} />
        {/* The theme and typefaces a member chose for herself (components/layout/MyLook.tsx), worn before the first paint; never in the dashboard. */}
        <script dangerouslySetInnerHTML={{ __html: `try{var k=JSON.parse(localStorage.getItem("hov.look")||"{}");if(k.css&&!/^\\/(pl|en|it)\\/(admin|hovapp)(\\/|$)/.test(location.pathname)){var s=document.createElement("style");s.id="hov-mine";s.textContent=k.css;document.head.appendChild(s)}}catch(e){}` }} />
        {/* This browser may know whose signs to show (a session, or a birth date kept here): until they are read, no example is painted
            in their place (globals.css, data-sign-wait). After six seconds everything shows anyway. */}
        <script dangerouslySetInnerHTML={{ __html: `try{var r=document.documentElement;if(/sb-[^=]*-auth-token/.test(document.cookie)||localStorage.getItem("hov.birth.v2")){r.setAttribute("data-knows","");setTimeout(function(){r.removeAttribute("data-knows")},15000)}}catch(e){}` }} />
        {/* Reading comfort chosen by the visitor (text size, contrast, calm motion…), applied before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: `try{var c=JSON.parse(localStorage.getItem("hov.comfort")||"{}"),h=document.documentElement;if(c.size)h.setAttribute("data-text",c.size);var z=JSON.parse(localStorage.getItem("hov.pagesize")||"{}")[location.pathname.replace(/^\\/(pl|en|it)(?=\\/|$)/,"").replace(/\\/+$/,"")||"/"];if(z)h.setAttribute("data-page-text",z);if(c.contrast)h.setAttribute("data-contrast","1");if(c.readable)h.setAttribute("data-readable","1");if(c.links)h.setAttribute("data-links","1");if(c.spacing)h.setAttribute("data-spacing","1");if(c.motion){h.setAttribute("data-calm","1");var m=window.matchMedia;window.matchMedia=function(q){if(/prefers-reduced-motion:\\s*reduce/.test(q))return{matches:true,media:q,onchange:null,addListener:function(){},removeListener:function(){},addEventListener:function(){},removeEventListener:function(){},dispatchEvent:function(){return false}};return m.call(window,q)}}}catch(e){}` }} />
      </head>
      <body data-labels={features.clearLabels === false ? undefined : "clear"}>
        <I18nProvider locale={locale} v={texts} timeZone={timeZone}>
          <ShellGuard />
          <AdminBack />
          <Providers defaultTheme={siteTheme.mode}>{children}</Providers>
          <EditHere />
          {drafting >= 0 && <DraftPill n={drafting} />}
        </I18nProvider>
      </body>
    </html>
  );
}
