import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand/Logo";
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
  const nav = items.filter(keep).map((x) => ({ href: x.href, label: labelOf(x, locale, tr), icon: x.icon }));
  const secondary = extra.filter(keep).map((x) => ({ href: x.href, label: labelOf(x, locale, tr), icon: x.icon }));
  return (
    <header className="sticky top-0 z-50 border-b border-hairline bg-bg/[0.97] backdrop-blur-sm">
      <div className="mx-auto grid h-[var(--hov-header-h)] max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-6">
        <div className="flex items-center gap-1.5 sm:gap-6">
          <MobileMenu
            items={nav}
            secondary={secondary}
            label={t("menu")}
            closeLabel={t("close")}
            footnote={t("menuNote")}
          />
          <PrefsMenu className="md:hidden" />
          <nav className="hidden gap-7 lg:flex">
            {nav.map((it) => (
              <Link
                key={it.href}
                href={it.href}
                className="text-[11px] tracking-[0.24em] uppercase transition-colors hover:text-muted"
              >
                {it.label}
              </Link>
            ))}
          </nav>
        </div>

        <Link href="/" aria-label="House of Venus" className="group block transition-opacity hover:opacity-80">
          <Logo className="h-[30px] w-auto sm:h-[40px]" />
        </Link>

        <div className="flex items-center justify-end gap-2 sm:gap-5">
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
