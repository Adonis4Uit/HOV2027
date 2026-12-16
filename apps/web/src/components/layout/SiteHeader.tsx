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
import { linkAllowed, SECTIONS_DEFAULT, type Sections } from "@/lib/sections";

export async function SiteHeader({ shopEnabled = true, items, extra, locale, sections = SECTIONS_DEFAULT }: { shopEnabled?: boolean; items: NavItem[]; extra: NavItem[]; locale: string; sections?: Sections }) {
  const t = await getTranslations("Nav");
  const tr = (k: string) => t(k as Parameters<typeof t>[0]);
  const keep = (x: NavItem) => x.visible !== false && (shopEnabled || !x.shopOnly) && linkAllowed(x.href, sections);
  const nav = items.filter(keep).map((x) => ({ href: x.href, label: labelOf(x, locale, tr), icon: x.icon, iconUrl: x.iconUrl, children: (x.children ?? []).filter(keep).map((c) => ({ href: c.href, label: labelOf(c, locale, tr), icon: c.icon, iconUrl: c.iconUrl })) }));
  const secondary = extra.filter(keep).map((x) => ({ href: x.href, label: labelOf(x, locale, tr), icon: x.icon, iconUrl: x.iconUrl }));
  const roomy = nav.length <= 7;
  return (
    <header className="sticky top-0 z-50 border-b border-hairline bg-bg/[0.97] backdrop-blur-sm">
      {/* Phones and very wide screens: the mark in the middle. Between them (tablets, laptops) there is no room for a
          centred mark beside the languages or the full menu, so it sits at the left: after the menu button on tablets,
          before the menu on laptops. A long menu (more than seven entries) keeps the mark at the left on wide screens too. */}
      <div className={cn("mx-auto grid h-[var(--hov-header-h)] max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-3 sm:px-6", roomy ? "md:max-2xl:grid-cols-[auto_auto_1fr] md:max-2xl:gap-x-5" : "md:grid-cols-[auto_auto_1fr] md:gap-x-5")}>
        <div className="flex items-center gap-1.5 sm:gap-6">
          <MobileMenu
            items={nav.flatMap((x) => [{ href: x.href, label: x.label, icon: x.icon, iconUrl: x.iconUrl }, ...x.children])}
            secondary={secondary}
            label={t("menu")}
            closeLabel={t("close")}
            footnote={t("menuNote")}
          />
          <PrefsMenu className="md:hidden" />
          <nav className="hidden gap-5 xl:flex 2xl:gap-7">
            {nav.map((it) => it.children.length ? (
              // An entry with a sub-menu: the panel opens under it on hover, and with the keyboard.
              <div key={it.href} className="group/sub relative">
                <Link href={it.href} aria-haspopup="menu" className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] whitespace-nowrap uppercase transition-colors hover:text-muted 2xl:tracking-[0.24em]">
                  {it.label}
                  <svg aria-hidden viewBox="0 0 10 6" className="h-1.5 w-2.5 transition-transform duration-300 group-hover/sub:rotate-180 group-focus-within/sub:rotate-180"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.2" /></svg>
                </Link>
                <div className="invisible absolute top-full left-1/2 z-[80] w-64 -translate-x-1/2 translate-y-1 pt-7 opacity-0 transition-[opacity,transform,visibility] duration-300 ease-[var(--hov-ease)] group-hover/sub:visible group-hover/sub:translate-y-0 group-hover/sub:opacity-100 group-focus-within/sub:visible group-focus-within/sub:translate-y-0 group-focus-within/sub:opacity-100">
                  <ul role="menu" className="border border-hairline bg-bg py-2 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.35)]">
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
                className="text-[11px] tracking-[0.2em] whitespace-nowrap uppercase transition-colors hover:text-muted 2xl:tracking-[0.24em]"
              >
                {it.label}
              </Link>
            ))}
          </nav>
        </div>

        <Link href="/" aria-label="House of Venus" className={cn("group block transition-opacity hover:opacity-80", roomy ? "xl:max-2xl:order-first" : "xl:order-first")}>
          <Logo className="h-[28px] w-auto sm:h-[36px] lg:h-[40px]" />
        </Link>

        <div className="flex items-center justify-end gap-0 whitespace-nowrap sm:gap-2 lg:gap-4">
          <div className="hidden items-center gap-5 md:flex">
            <LocaleSwitch />
            <span className="h-3 w-px bg-hairline" />
            <CurrencySwitch />
          </div>
          <span className="hidden md:contents"><ThemeToggle labels={{ light: t("themeLight"), dark: t("themeDark") }} /></span>
<HeaderActions />
        </div>
      </div>
    </header>
  );
}
