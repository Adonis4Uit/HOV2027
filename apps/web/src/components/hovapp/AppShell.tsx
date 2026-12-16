"use client";
import { useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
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
export function AppShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("HovApp");
  const path = usePathname();
  const { profile } = useAuth();
  const first = (profile?.full_name ?? "").split(" ")[0];
  const active = (href: string) => (href === "/hovapp" ? path === href : path.startsWith(href));
  return (
    <div data-theme="dark" className="relative isolate min-h-[100svh] bg-[#0A0710] text-[#EDE6DA]">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-20 bg-[radial-gradient(120%_70%_at_50%_-10%,rgba(122,30,78,.55),transparent_60%),radial-gradient(90%_60%_at_100%_100%,rgba(70,20,90,.45),transparent_60%),radial-gradient(70%_50%_at_0%_80%,rgba(110,35,64,.35),transparent_60%)]" />
      <Starfield />
      <header className="sticky top-0 z-40 border-b border-white/5 bg-[#0A0710]/70 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
          <Link href="/hovapp" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#E39BCB,#7A1E4E_60%,#2A0B1D)] text-[#FFE2A8] shadow-[0_0_20px_rgba(196,80,150,.55)]">♀</span>
            <span className="leading-none">
              <span className="block font-display text-lg tracking-wide">HOV</span>
              <span className="block text-[9px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("name")}</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/hovapp/me#premium" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#C9A46A]/50 bg-[#C9A46A]/10 px-3.5 text-[10px] tracking-[0.18em] text-[#FFE2A8] uppercase">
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
        <ul className="mx-auto flex max-w-md items-stretch justify-between rounded-[1.6rem] border border-white/10 bg-[#140D1A]/85 p-1.5 shadow-[0_20px_60px_-20px_rgba(0,0,0,.9)] backdrop-blur-xl">
          {TABS.map(([href, key, icon]) => {
            const on = active(href);
            return (
              <li key={key} className="flex-1">
                <Link href={href} aria-current={on ? "page" : undefined} className={cn("relative flex h-14 flex-col items-center justify-center gap-1 rounded-[1.2rem] text-[8px] tracking-[0.1em] uppercase transition-colors duration-300", on ? "text-[#FFE2A8]" : "text-[#EDE6DA]/55 hover:text-[#EDE6DA]")}>
                  {on && <span aria-hidden className="absolute inset-0 -z-10 animate-[hov-fade-in_.35s_both] rounded-[1.2rem] bg-[radial-gradient(circle_at_50%_0%,rgba(214,110,180,.45),rgba(122,30,78,.25)_60%,transparent)] ring-1 ring-[#E7B6D9]/20" />}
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
