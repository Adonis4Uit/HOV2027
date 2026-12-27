import { getTranslations, setRequestLocale } from "next-intl/server";
import { DockPreview } from "@/components/admin/DockPreview";
import { HeaderLookEditor } from "@/components/admin/HeaderLookEditor";
import { UserMenuEditor } from "@/components/admin/UserMenuEditor";
import { BottomNavEditor } from "@/components/admin/BottomNavEditor";
import { MobileMenuEditor } from "@/components/admin/MobileMenuEditor";
import { MenuGroupsEditor } from "@/components/admin/MenuGroupsEditor";
import { NoAccess } from "@/components/admin/NoAccess";
import { SectionsManager } from "@/components/admin/SectionsManager";
import { SiteEditor } from "@/components/admin/SiteEditor";
import { TabIconSetPicker } from "@/components/admin/TabIconSetPicker";
import { PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { cn } from "@/lib/cn";
import { getSettings } from "@/lib/settings";
import { FOOTER_DEFAULT, NAV_DEFAULT, NAV_EXTRA_DEFAULT, type L } from "@/lib/site-structure";

export const dynamic = "force-dynamic";

const MENUS = ["top", "phone", "header", "user", "footer", "bottom", "fan"] as const;
type M = (typeof MENUS)[number];
const T: Record<string, { title: string; lead: string; tabs: Record<M, string> }> = {
  it: { title: "Menu", lead: "Tutti i menu del sito in un posto: scegli in alto quale stai modificando. Le stesse impostazioni restano anche in Editor del sito e Sezioni.", tabs: { top: "Menu computer", phone: "Menu telefono e tablet", header: "Aspetto dell'header", user: "Menu utente", footer: "Footer", bottom: "Barra in basso (telefono)", fan: "Menu a ventaglio" } },
  en: { title: "Menus", lead: "Every menu of the site in one place: pick above which one you are editing. The same settings also stay in Site editor and Sections.", tabs: { top: "Computer menu", phone: "Phone and tablet menu", header: "Header look", user: "Member menu", footer: "Footer", bottom: "Bottom bar (phone)", fan: "Fan menu" } },
  pl: { title: "Menu", lead: "Wszystkie menu strony w jednym miejscu: wybierz u góry, które edytujesz. Te same ustawienia zostają też w Edytorze strony i Sekcjach.", tabs: { top: "Menu komputera", phone: "Menu telefonu i tabletu", header: "Wygląd nagłówka", user: "Menu użytkownika", footer: "Stopka", bottom: "Dolny pasek (telefon)", fan: "Menu wachlarz" } },
};

export default async function AdminMenus({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ m?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("menus")) return <NoAccess text={d.common.noAccess} />;
  const m: M = (MENUS as readonly string[]).includes((await searchParams).m ?? "") ? ((await searchParams).m as M) : "top";
  const t = T[locale] ?? T.en!;
  const s = await getSettings();
  const nav: Record<string, Record<L, string>> = {};
  const footer: Record<string, Record<L, string>> = {};
  if (m === "top" || m === "phone" || m === "footer" || m === "header") {
    for (const l of ["pl", "en", "it"] as L[]) {
      const tn = await getTranslations({ locale: l, namespace: "Nav" });
      const tf = await getTranslations({ locale: l, namespace: "Footer" });
      for (const it of [...NAV_DEFAULT, ...NAV_DEFAULT.flatMap((x) => x.children ?? []), ...NAV_EXTRA_DEFAULT]) if (it.key) (nav[it.key] ??= {} as Record<L, string>)[l] = tn(it.key as Parameters<typeof tn>[0]);
      for (const c of FOOTER_DEFAULT) {
        if (c.key) (footer[c.key] ??= {} as Record<L, string>)[l] = tf(c.key as Parameters<typeof tf>[0]);
        for (const x of c.links) if (x.key) (footer[x.key] ??= {} as Record<L, string>)[l] = tf(x.key as Parameters<typeof tf>[0]);
      }
    }
  }
  const umTexts: Record<string, Record<L, string>> = {};
  if (m === "user") {
    for (const l of ["pl", "en", "it"] as L[]) {
      const ta = await getTranslations({ locale: l, namespace: "AccountMenu" });
      for (const k of ["admin", "overview", "orders", "profile", "readings", "wishlist", "matrix", "salon", "settings", "logout"]) (umTexts[k] ??= {} as Record<L, string>)[l] = ta(k as Parameters<typeof ta>[0]);
    }
  }
  return (
    <>
      <PageHead title={t.title} lead={t.lead} />
      <nav className="sticky top-[var(--admin-top,0px)] z-20 hov-tabs -mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-black/5 bg-[#F6F3EE]/90 px-4 py-2 backdrop-blur md:-mx-10 md:px-10 dark:border-white/10 dark:bg-[#0E0D10]/90">
        {MENUS.map((k) => (
          <Link key={k} href={`/admin/menus?m=${k}`} className={cn("shrink-0 rounded-full px-4 py-2 text-sm transition", m === k ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 hover:bg-black/5 dark:text-white/60 dark:hover:bg-white/5")}>{t.tabs[k]}</Link>
        ))}
      </nav>
      {m === "phone" && (
        <MobileMenuEditor
          initial={s.mobileMenu}
          locale={locale}
          shopEnabled={s.shopEnabled}
          note={(await getTranslations({ locale, namespace: "Nav" }))("menuNote")}
          classic={<><MenuGroupsEditor initial={s.menuGroups} locale={locale} savedLabel={d.common.saved} /><SiteEditor only="nav" menu="extra" d={d} locale={locale} defaults={{ nav, footer }} initial={{ nav: s.nav, navExtra: s.navExtra, footer: s.footer, payments: s.paymentMethods, heroVideo: s.heroVideo }} /></>}
        />
      )}
      {(m === "top" || m === "footer") && (
        <SiteEditor key={m} only={m === "top" ? "nav" : "footer"} menu="main" d={d} locale={locale} defaults={{ nav, footer }} initial={{ nav: s.nav, navExtra: s.navExtra, footer: s.footer, payments: s.paymentMethods, heroVideo: s.heroVideo }} />
      )}
      {m === "header" && (
        <HeaderLookEditor
          initial={s.headerStyle}
          locale={locale}
          items={s.nav.flatMap((x) => [x, ...(x.children ?? [])]).filter((x, i, a) => a.findIndex((y) => y.href === x.href) === i).map((x) => ({ href: x.href, label: (x.label as Record<string, string> | undefined)?.[locale] || (x.key ? nav[x.key]?.[locale as L] : "") || x.href }))}
        />
      )}
      {m === "user" && <UserMenuEditor initial={s.userMenu} locale={locale} texts={umTexts} />}
      {m === "bottom" && (
        <div className="space-y-6">
          <BottomNavEditor initial={s.bottomNav} mode={s.mobileNav} locale={locale} savedLabel={d.common.saved} errorLabel={d.common.error} />
          <TabIconSetPicker initial={s.bottomIconSet} locale={locale} savedLabel={d.common.saved} />
        </div>
      )}
      {m === "fan" && (
        <div className="grid gap-8 xl:grid-cols-[minmax(0,48rem)_1fr]">
          <div>
          <SectionsManager only="dock" initial={{ sections: s.sections, home: s.home, zodiacStyle: s.zodiacStyle, mobileNav: s.mobileNav, maintenance: s.maintenance, floatDock: s.floatDock, appPlans: s.appPlansSaved }} shopEnabled={s.shopEnabled} savedLabel={d.common.saved} errorLabel={d.common.error} />
          </div>
          <DockPreview locale={locale} />
        </div>
      )}
    </>
  );
}
