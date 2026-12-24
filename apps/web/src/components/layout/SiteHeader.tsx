import { NavTrail } from "@/components/ui/HeroBack";
import { cn } from "@/lib/cn";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand/Logo";
import { Icon } from "@/components/icons/Icon";
import { NavIcon } from "@/components/icons/NavIcon";
import { Link } from "@/i18n/navigation";
import { CurrencySwitch } from "./CurrencySwitch";
import { HeaderActions } from "./HeaderActions";
import { LocaleSwitch } from "./LocaleSwitch";
import { PrefsMenu } from "./PrefsMenu";
import { MobileMenu } from "./MobileMenu";
import { ThemeToggle } from "./ThemeToggle";
import { labelOf, type NavItem } from "@/lib/site-structure";
import { HeaderScroll } from "./HeaderScroll";
import { HEADER_DEFAULT, headerCss, headerFontsHref, type HeaderStyle } from "@/lib/header-style";
import { linkAllowed, SECTIONS_DEFAULT, type Sections } from "@/lib/sections";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { mobileMenuFonts, resolveTree } from "@/lib/mobile-menu";
import { ORACLE_TOOLS } from "@/components/oracle/OracleNav";

/** Groups of the phone menu's extra entries (Admin › Features › «menuGroups»). */
const GROUP_OF: Record<string, "grpOracle" | "grpBoutique" | "grpHouse"> = {
  ...Object.fromEntries(ORACLE_TOOLS.map((x) => [x.href, "grpOracle" as const])),
  "/gifts": "grpBoutique", "/scanner": "grpBoutique", "/fitting": "grpBoutique", "/shop": "grpBoutique", "/drops": "grpBoutique", "/looks": "grpBoutique", "/wardrobe": "grpBoutique",
  "/about": "grpHouse", "/social": "grpHouse", "/salon": "grpHouse", "/account": "grpHouse", "/journal": "grpHouse", "/atelier": "grpHouse", "/zine": "grpHouse", "/help": "grpHouse",
};

export async function SiteHeader({ shopEnabled = true, items, extra, locale, sections = SECTIONS_DEFAULT, look = HEADER_DEFAULT }: { shopEnabled?: boolean; items: NavItem[]; extra: NavItem[]; locale: string; sections?: Sections; look?: HeaderStyle }) {
  const t = await getTranslations("Nav");
  const tr = (k: string) => t(k as Parameters<typeof t>[0]);
  const st = await getSettings();
  const keep = (x: NavItem) => x.visible !== false && (shopEnabled || !x.shopOnly) && linkAllowed(x.href, sections) && pageOn(x.href, st.features, st.placeOff);
  const nav = items.filter(keep).map((x) => {
    const own = { href: x.href, label: labelOf(x, locale, tr), icon: x.icon, iconUrl: x.iconUrl };
    const kids = (x.children ?? []).filter(keep).map((c) => ({ href: c.href, label: labelOf(c, locale, tr), icon: c.icon, iconUrl: c.iconUrl }));
    // A sub-menu always opens with the entry itself, so its own page stays one click away.
    return { ...own, children: kids.length && !kids.some((c) => c.href === x.href) ? [own, ...kids] : kids };
  });
  const groupsOn = st.features.menuGroups !== false;
  // With groups on, «Astrology» on the computer opens every oracle tool (not only the two of its sub-menu).
  if (groupsOn) {
    const astro = nav.find((x) => x.href === "/astrology");
    if (astro) {
      const own = astro.children.length ? astro.children : [{ href: astro.href, label: astro.label, icon: astro.icon, iconUrl: astro.iconUrl }];
      const more = ORACLE_TOOLS.filter((x) => linkAllowed(x.href, sections) && pageOn(x.href, st.features, st.placeOff) && !own.some((c) => c.href === x.href) && !nav.some((n) => n.href === x.href)).map((x) => ({ href: x.href, label: tr(x.key), icon: x.icon, iconUrl: undefined as string | undefined }));
      astro.children = [...own, ...more];
    }
  }
  const secondary = extra.filter(keep).map((x) => ({ href: x.href, label: labelOf(x, locale, tr), icon: x.icon, iconUrl: x.iconUrl, group: groupsOn ? (GROUP_OF[x.href] ?? "grpMore") : undefined }));
  const groupNames = { grpOracle: t("grpOracle"), grpBoutique: t("grpBoutique"), grpHouse: t("grpHouse"), grpMore: t("grpMore") };
  const mm = st.mobileMenu;
  const tree = resolveTree(mm.tree, locale, (x) => (shopEnabled || !x.shopOnly) && linkAllowed(x.href, sections) && pageOn(x.href, st.features, st.placeOff), tr);
  const mmFonts = mm.mode === "tree" ? mobileMenuFonts(mm) : null;
  const roomy = nav.length <= 7;
  const fonts = headerFontsHref(look);
  return (
    <header id="hov-header" className="hov-hd sticky top-0 z-50 border-b border-hairline bg-bg">
      {fonts && <link rel="stylesheet" href={fonts} precedence="default" />}
      {mmFonts && <link rel="stylesheet" href={mmFonts} precedence="default" />}
      <style id="hov-hd-css" dangerouslySetInnerHTML={{ __html: headerCss(look) }} />
      <HeaderScroll />
      <NavTrail />
      {/* Phones and very wide screens: the mark in the middle. Between them (tablets, laptops) there is no room for a
          centred mark beside the languages or the full menu, so it sits at the left: after the menu button on tablets,
          before the menu on laptops. A long menu (more than seven entries) keeps the mark at the left on wide screens too. */}
      <div className={cn("hov-hd-in mx-auto grid h-[var(--hov-header-h)] max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-3 sm:px-6", roomy ? "md:max-2xl:grid-cols-[auto_auto_1fr] md:max-2xl:gap-x-5" : "md:grid-cols-[auto_auto_1fr] md:gap-x-5")}>
        <div className="hov-hd-left flex items-center gap-1.5 sm:gap-6">
          <MobileMenu
            items={nav.flatMap((x) => [{ href: x.href, label: x.label, icon: x.icon, iconUrl: x.iconUrl }, ...x.children.filter((c) => c.href !== x.href)])}
            secondary={secondary}
            groupNames={groupNames}
            label={t("menu")}
            closeLabel={t("close")}
            footnote={(mm.mode === "tree" && mm.footnote[locale as "pl"]) || t("menuNote")}
            groupsCfg={st.menuGroups}
            cfg={{ ...mm, tree: [] }}
            tree={tree}
          />
          <PrefsMenu className="md:hidden" />
          <nav className="hov-hd-nav hidden items-center gap-5 xl:flex 2xl:gap-7">
            {nav.map((it, i) => it.children.length ? (
              // An entry with a sub-menu: the panel opens under it on hover, and with the keyboard.
              <div key={it.href} data-href={it.href} className="hov-hd-sub group/sub relative flex items-center">
                <Link href={it.href} data-href={it.href} style={{ ["--i" as string]: i }} aria-haspopup="menu" className="hov-hd-link flex items-center gap-1.5 leading-none text-[11px] tracking-[0.2em] whitespace-nowrap uppercase transition-colors hover:text-muted 2xl:tracking-[0.24em]">
                  {it.label}
                  <svg aria-hidden viewBox="0 0 10 6" className="h-1.5 w-2.5 transition-transform duration-300 group-hover/sub:rotate-180 group-focus-within/sub:rotate-180"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.2" /></svg>
                </Link>
                <div className={cn("hov-hd-drop invisible absolute top-full left-1/2 z-[80] ", it.children.length > 6 ? "w-[34rem]" : "w-64", " -translate-x-1/2 translate-y-1 pt-7 opacity-0 transition-[opacity,transform,visibility] duration-300 ease-[var(--hov-ease)] group-hover/sub:visible group-hover/sub:translate-y-0 group-hover/sub:opacity-100 group-focus-within/sub:visible group-focus-within/sub:translate-y-0 group-focus-within/sub:opacity-100")}>
                  <ul role="menu" className={cn("border border-hairline bg-bg py-2 ", it.children.length > 6 && "grid grid-cols-2", " shadow-[0_24px_60px_-20px_rgba(0,0,0,0.35)]")}>
                    {it.children.map((c) => (
                      <li key={c.href} role="none">
                        <Link href={c.href} role="menuitem" className="group/it flex items-center gap-3 px-4 py-3 text-[11px] tracking-[0.22em] text-muted uppercase transition-colors hover:bg-surface hover:text-ink">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-hairline text-gold transition-colors group-hover/it:border-gold"><NavIcon name={c.icon} url={c.iconUrl} className="h-4 w-4" /></span>
                          {c.label}
                          <Icon name="arrow" className="ml-auto h-3.5 w-3.5 opacity-0 transition-[opacity,transform] duration-300 group-hover/it:translate-x-1 group-hover/it:opacity-100" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <Link
                key={it.href}
                href={it.href}
                data-href={it.href}
                style={{ ["--i" as string]: i }}
                className="hov-hd-link leading-none text-[11px] tracking-[0.2em] whitespace-nowrap uppercase transition-colors hover:text-muted 2xl:tracking-[0.24em]"
              >
                {it.label}
              </Link>
            ))}
          </nav>
        </div>

        <Link href="/" aria-label="House of Venus" className={cn("hov-hd-logo group block transition-opacity hover:opacity-80", roomy ? "xl:max-2xl:order-first" : "xl:order-first")}>
          {look.logoLight || look.logoDark ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {look.logoLight ? <img src={look.logoLight} alt="House of Venus" className="hov-logo-l block h-[28px] w-auto sm:h-[36px] lg:h-[40px]" /> : <span className="hov-logo-l"><Logo className="h-[28px] w-auto sm:h-[36px] lg:h-[40px]" /></span>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {look.logoDark ? <img src={look.logoDark} alt="House of Venus" className="hov-logo-d h-[28px] w-auto sm:h-[36px] lg:h-[40px]" /> : <span className="hov-logo-d"><Logo className="h-[28px] w-auto sm:h-[36px] lg:h-[40px]" /></span>}
            </>
          ) : (
            <Logo className="h-[28px] w-auto sm:h-[36px] lg:h-[40px]" />
          )}
        </Link>

        <div className="hov-hd-act flex items-center justify-end gap-0 whitespace-nowrap sm:gap-2 lg:gap-4">
          <div className="hidden items-center gap-5 md:flex">
            <span className="hov-hd-locale contents"><LocaleSwitch /></span>
            <span className="hov-hd-sep h-3 w-px bg-hairline" />
            <span className="hov-hd-cur contents"><CurrencySwitch /></span>
          </div>
          <span className="hov-hd-theme hidden md:contents"><ThemeToggle labels={{ light: t("themeLight"), dark: t("themeDark") }} /></span>
<HeaderActions />
        </div>
      </div>
    </header>
  );
}
