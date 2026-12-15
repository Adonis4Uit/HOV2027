import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand/Logo";
import { Link } from "@/i18n/navigation";
import { CurrencySwitch } from "./CurrencySwitch";
import { HeaderActions } from "./HeaderActions";
import { LocaleSwitch } from "./LocaleSwitch";
import { PrefsMenu } from "./PrefsMenu";
import { MobileMenu } from "./MobileMenu";
import { ThemeToggle } from "./ThemeToggle";

export async function SiteHeader({ shopEnabled = true }: { shopEnabled?: boolean }) {
  const t = await getTranslations("Nav");
  const nav = [
    ...(shopEnabled ? [{ href: "/shop", label: t("shop"), icon: "shop" as const }] : []),
    { href: "/venus", label: t("venus"), icon: "venus" as const },
    { href: "/matrix", label: t("matrix"), icon: "matrix" as const },
    ...(shopEnabled ? [{ href: "/drops", label: t("drops"), icon: "drops" as const }] : []),
    { href: "/atelier", label: t("atelier"), icon: "atelier" as const },
    { href: "/journal", label: t("journal"), icon: "journal" as const },
  ];
  return (
    <header className="sticky top-0 z-50 border-b border-hairline bg-bg/85 backdrop-blur-md">
      <div className="mx-auto grid h-[var(--hov-header-h)] max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-6">
        <div className="flex items-center gap-1.5 sm:gap-6">
          <MobileMenu
            items={nav}
            secondary={[
              { href: "/calculator", label: t("calculator"), icon: "calculator" },
              { href: "/numerology", label: t("numerology"), icon: "numerology" },
              { href: "/tarot", label: t("tarot"), icon: "tarot" },
              { href: "/readings", label: t("readings"), icon: "reading" },
              { href: "/account", label: t("account"), icon: "account" },
            ]}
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
