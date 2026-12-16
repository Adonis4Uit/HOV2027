"use client";
import { useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { AppConfigProvider, useAppConfig, type AppConfigValue } from "./AppConfig";
import { AppLogo } from "./AppLogo";
import { Starfield } from "./Starfield";

const TABS: [string, string, IconName][] = [
  ["/hovapp", "today", "sun"],
  ["/hovapp/venus", "venus", "venus"],
  ["/hovapp/oracle", "oracle", "tarot"],
  ["/hovapp/fitting", "fitting", "atelier"],
  ["/hovapp/scanner", "scanner", "eye"],
  ["/hovapp/me", "me", "account"],
];

/**
 * The HOV app: its own night-sky shell (dark theme, top bar, six tabs at the bottom like a phone app),
 * separate from the boutique. It is the base of the future Android/iOS app.
 */
export function AppShell({ children, config }: { children: React.ReactNode; config: AppConfigValue }) {
  return (
    <AppConfigProvider value={config}>
      <Shell>{children}</Shell>
    </AppConfigProvider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("HovApp");
  const path = usePathname();
  const { profile } = useAuth();
  const { current } = useAppConfig();
  const first = (profile?.full_name ?? "").split(" ")[0];
  const active = (href: string) => (href === "/hovapp" ? path === href : path.startsWith(href));
  return (
    <div data-theme="dark" data-app-skin={current} className="relative isolate min-h-[100svh] bg-[color:var(--app-bg)] text-[color:var(--app-ink)]">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-20 bg-[radial-gradient(120%_70%_at_50%_-10%,rgb(var(--app-tint)/.55),transparent_60%),radial-gradient(90%_60%_at_100%_100%,rgb(var(--app-tint2)/.45),transparent_60%),radial-gradient(70%_50%_at_0%_80%,rgb(var(--app-tint3)/.35),transparent_60%)]" />
      <Starfield />
      <header className="sticky top-0 z-40 border-b border-white/5 bg-[color:var(--app-bg)]/70 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
          <Link href="/hovapp" aria-label={t("name")}><AppLogo /></Link>
          <div className="flex items-center gap-2">
            <Link href="/hovapp/me#premium" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[color:var(--app-gold)]/50 bg-[color:var(--app-gold)]/10 px-3.5 text-[10px] tracking-[0.18em] text-[color:var(--app-glow)] uppercase">
              ✦ {t("premium")}
            </Link>
            <Link href="/hovapp/me" aria-label={t("tabs.me")} className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 font-display text-sm">
              {first ? first[0] : <Icon name="account" className="h-4 w-4" />}
            </Link>
          </div>
        </div>
      </header>
      <main key={path} className="mx-auto max-w-3xl animate-[hov-app-in_.6s_cubic-bezier(.2,.8,.2,1)_both] px-5 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
      <nav aria-label={t("name")} className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(.6rem+env(safe-area-inset-bottom))]">
        <ul className="mx-auto flex max-w-md items-stretch justify-between rounded-[1.6rem] border border-white/10 bg-[color:var(--app-panel)]/85 p-1.5 shadow-[0_20px_60px_-20px_rgba(0,0,0,.9)] backdrop-blur-xl">
          {TABS.map(([href, key, icon]) => {
            const on = active(href);
            return (
              <li key={key} className="flex-1">
                <Link href={href} aria-current={on ? "page" : undefined} className={cn("relative flex h-14 flex-col items-center justify-center gap-1 rounded-[1.2rem] text-[8px] tracking-[0.1em] uppercase transition-colors duration-300", on ? "text-[color:var(--app-glow)]" : "text-[color:var(--app-ink)]/55 hover:text-[color:var(--app-ink)]")}>
                  {on && <span aria-hidden className="absolute inset-0 -z-10 animate-[hov-fade-in_.35s_both] rounded-[1.2rem] bg-[radial-gradient(circle_at_50%_0%,rgb(var(--app-halo)/.45),rgb(var(--app-tint)/.25)_60%,transparent)] ring-1 ring-[color:var(--app-rose)]/20" />}
                  <Icon name={icon} className={cn("h-5 w-5 transition-transform duration-300", on && "-translate-y-0.5 scale-110")} />
                  {t(`tabs.${key}`)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
