"use client";
/* eslint-disable @next/next/no-img-element */
import { Unclear } from "@/components/ui/Unclear";
import { PageNote } from "@/components/mine/PageNote";
import { MyFace } from "@/components/ui/Face";
import { useLocale, useTranslations } from "next-intl";
import { AppBackdrop } from "./AppBackdrop";
import { AppInstall } from "./AppInstall";
import { Suspense, type CSSProperties } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, type IconName } from "@/components/icons/Icon";
import { TabIcon, type TabSet } from "@/components/icons/TabIcons";
import { Link, usePathname } from "@/i18n/navigation";
import { APP_TAB_HREF, APP_TAB_ICON, appTabName, colorVars, DESIGNS, fontVars, resolveLook, say3, type AppTab } from "@/lib/app-brand";
import { cn, tabWord } from "@/lib/cn";
import { isTexture, TEX_K, texUrl } from "@/lib/textures";
import { AppConfigProvider, useAppConfig, type AppConfigValue } from "./AppConfig";
import { AreaGate } from "./AreaGate";
import { PromoRunner } from "./Promo";
import { SimBanner } from "./SimBanner";
import { AppLogo } from "./AppLogo";
import { AppRail } from "./AppRail";
import { useFeature } from "@/components/ui/SiteUi";
import { Starfield } from "./Starfield";
import { SKIN_MAT } from "@/lib/app-skins";
import { AppSystem } from "./extras/AppSystem";
import { useMyLook } from "@/components/layout/MyLook";
import { myFontVars } from "@/lib/my-look";
import { NavMotion } from "@/components/layout/NavMotion";
import { TapMark } from "@/components/layout/TouchFx";
import { ImpersonateBar } from "@/components/admin/ImpersonateBar";

/**
 * The HOV app: its own night-sky shell (dark theme, top bar, tabs at the bottom like a phone app), separate from
 * the boutique. Its design (fonts, menu, icons, header, backdrop, shapes) comes from Admin › HOV APP › Design;
 * members only pick the colours. It is the base of the future Android/iOS app.
 */
export function AppShell({ children, config, fontClass }: { children: React.ReactNode; config: AppConfigValue; fontClass?: string }) {
  return (
    <AppConfigProvider value={config}>
      <Shell fontClass={fontClass}>{children}</Shell>
    </AppConfigProvider>
  );
}

function TabGlyph({ tab, set, className }: { tab: AppTab; set: string; className?: string }) {
  if (tab.img) return <img src={tab.img} alt="" className={cn("object-contain", className)} />;
  if (tab.icon) return <Icon name={tab.icon as IconName} className={className} />;
  if (set === "house") return <Icon name={APP_TAB_ICON[tab.key] as IconName} className={className} />;
  return <TabIcon set={set as TabSet} name={appTabName(set, tab.key)} className={className} />;
}

function Shell({ children, fontClass }: { children: React.ReactNode; fontClass?: string }) {
  const t = useTranslations("HovApp");
  const locale = useLocale();
  const path = usePathname();
  const { profile } = useAuth();
  const { current, brand } = useAppConfig();
  const look = resolveLook(brand);
  const first = (profile?.full_name ?? "").split(" ")[0];
  const active = (href: string) => (href === "/hovapp" ? path === href : path === href || path.startsWith(`${href}/`) || (href === "/hovapp/venus" && path.startsWith("/hovapp/venus")));
  const { areas } = useAppConfig();
  const TAB_AREA: Record<string, string> = { venus: "venus", oracle: "oracle", fitting: "fitting", scanner: "scanner" };
  const tabs = brand.tabs.filter((x) => x.on && areas.rules[TAB_AREA[x.key] ?? ""]?.mode !== "hidden");
  const label = (x: AppTab) => say3(x.label, locale) || t(`tabs.${x.key}`);
  const style = { "--app-r": String(look.radius), ...(myFontVars(useMyLook().font) ?? fontVars(look.display, look.body)), ...colorVars(brand.colors) } as CSSProperties;
  const isAdmin = profile?.role === "admin", desk = useFeature("appDesk");
  const center = look.header === "center";
  const premium = brand.premium && (
    <Link href="/hovapp/me#premium" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[color:var(--app-gold)]/50 bg-[color:var(--app-gold)]/10 px-3.5 text-[11px] tracking-[0.14em] max-[429px]:gap-1 max-[429px]:px-2.5 max-[429px]:tracking-[0.08em] whitespace-nowrap text-[color:var(--app-glow)] uppercase">
      ✦ <span className="max-[399px]:sr-only">{t("premium")}</span>
    </Link>
  );
  const me = (
    <Link href="/hovapp/me" aria-label={t("tabs.me")} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 font-display text-sm">
      <MyFace sizes="40px">{first ? first[0] : <Icon name="account" className="h-4 w-4" />}</MyFace>
    </Link>
  );
  const more = (
    <Link href="/hovapp/more" aria-label={t("moreLabel")} className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-[color:var(--app-ink)]/80", path.startsWith("/hovapp/more") && "border-[color:var(--app-gold)] text-[color:var(--app-glow)]")}>
      <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4"><path fill="currentColor" d="M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z" opacity=".9" /></svg>
    </Link>
  );
  // Every inner page has its way back in the same place (never a dead end): the page above it, or «Explore».
  const parts = path.split("/").filter(Boolean), roots = new Set([...Object.values(APP_TAB_HREF), "/hovapp", "/hovapp/me", "/hovapp/more"]);
  const up = roots.has(path) || !path.startsWith("/hovapp/") ? null : parts.length > 2 ? `/${parts.slice(0, -1).join("/")}` : "/hovapp/more";
  const back = up && (
    <Link href={up} aria-label={t("backUp")} title={t("backUp")} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-[color:var(--app-ink)]/85 transition-colors hover:border-[color:var(--app-gold)] hover:text-[color:var(--app-glow)]">
      <svg viewBox="0 0 24 24" aria-hidden className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg>
    </Link>
  );
  const adminLink = isAdmin && (
    <Link href="/hovapp/admin" aria-label="Admin" className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[color:var(--app-gold)]/40 text-[color:var(--app-glow)]", path.startsWith("/hovapp/admin") && "bg-[color:var(--app-gold)]/20")}>
      <Icon name="shield" className="h-4 w-4" />
    </Link>
  );

  return (
    <div
      data-theme="dark"
      data-app-skin={current}
      data-app-desk={desk ? "" : undefined}
      data-app-look={look.design}
      data-app-mat={brand.mat || SKIN_MAT[current] || look.mat}
      data-app-bg={look.bg}
      data-app-rs={look.radius !== 1 ? "" : undefined}
      style={{ ...style, fontFamily: "'HOV Signs', var(--font-inter-tight), system-ui, sans-serif", ["--hov-x" as string]: "20px", ["--fx-z" as string]: "39" }}
      className={cn("relative isolate min-h-[100svh] bg-[color:var(--app-bg)] text-[color:var(--app-ink)]", desk && "lg:pl-64", fontClass)}
    >
      {look.bg === "plain" && <div aria-hidden className="hov-app-plain" />}
      {look.bg === "mesh" && <div aria-hidden className="hov-app-mesh"><i /><i /><i /></div>}
      {isTexture(look.bg) && <><div aria-hidden className="hov-app-tex" data-other={current !== DESIGNS[look.bg === "silk" ? "champagne" : look.bg].skin || undefined} style={{ backgroundImage: `url(${texUrl(look.bg, "dark")})`, opacity: Math.min(1, TEX_K[look.bg][1] * 1.25) }} /><i aria-hidden /></>}
      {look.bg !== "none" && look.bg !== "plain" && look.bg !== "mesh" && !isTexture(look.bg) && <div aria-hidden className="pointer-events-none fixed inset-0 -z-20 bg-[radial-gradient(120%_70%_at_50%_-10%,rgb(var(--app-tint)/.55),transparent_60%),radial-gradient(90%_60%_at_100%_100%,rgb(var(--app-tint2)/.45),transparent_60%),radial-gradient(70%_50%_at_0%_80%,rgb(var(--app-tint3)/.35),transparent_60%)]" />}
      {look.bg === "aurora" && <div aria-hidden className="hov-app-aurora" />}
      {look.bg === "grain" && <div aria-hidden className="hov-app-grain" />}
      {look.bg === "velvet" && <div aria-hidden className="hov-app-velvet" />}
      {(look.bg === "stars" || look.bg === "aurora") && brand.stars > 0 && <Starfield density={brand.stars} />}

      {desk && <AppRail tabs={tabs.map((x) => ({ href: APP_TAB_HREF[x.key], label: label(x), on: active(APP_TAB_HREF[x.key]), icon: <TabGlyph tab={x} set={look.icons} className="h-5 w-5" /> }))} />}
      <header className={cn("sticky top-0 z-40 pt-[env(safe-area-inset-top)]", look.header === "solid" ? "border-b border-white/10 bg-[color:var(--app-panel)]" : "border-b border-white/5 bg-[color:var(--app-bg)]/70 backdrop-blur-xl")}>
        {center ? (
          <div className={cn("mx-auto grid h-16 max-w-3xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 px-4 sm:grid-cols-[1fr_auto_1fr]", desk && "lg:max-w-[1160px] lg:px-8")}>
            <span className="flex min-w-0 items-center gap-2">{back}{premium && <span className={up ? "max-sm:hidden" : "contents"}>{premium}</span>}</span>
            <Link href="/hovapp" aria-label={t("name")} className={cn("block min-w-0 justify-self-center overflow-hidden", desk && "lg:invisible")}><AppLogo compact /></Link>
            <span className="flex items-center justify-end gap-2">{more}{adminLink}{me}</span>
          </div>
        ) : (
          <div className={cn("mx-auto flex h-16 max-w-3xl items-center justify-between gap-2 px-5", desk && "lg:max-w-[1160px] lg:px-8")}>
            <div className="flex min-w-0 items-center gap-2.5">{back}<Link href="/hovapp" aria-label={t("name")} className={cn("block min-w-0 overflow-hidden", desk && "lg:invisible")}><AppLogo /></Link></div>
            <div className="flex shrink-0 items-center gap-2">
              {premium && <span className={up ? "max-sm:hidden" : "contents"}>{premium}</span>}
              {more}
              {adminLink}
              {me}
            </div>
          </div>
        )}
        <SimBanner />
        <ImpersonateBar app />
      </header>
      <NavMotion fx={brand.fx.nav} enter={brand.fx.enter} />
      <TapMark kind={brand.fx.tap} />
      <AppSystem />
      <Suspense fallback={null}><PromoRunner /></Suspense>
      <AppBackdrop />

      <main key={path} data-enter={brand.fx.enter} data-scrollfx={brand.fx.scroll} className={cn("hov-page mx-auto px-5 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))]", path.startsWith("/hovapp/admin") ? "max-w-6xl" : "max-w-3xl", desk && (["/hovapp", "/hovapp/more"].includes(path) ? "lg:max-w-[1160px] lg:px-8" : "lg:max-w-[960px] lg:px-8"), desk && "lg:pb-20")}>
        <AreaGate>{children}<PageNote app /><Unclear app /></AreaGate>
      </main>

      <div className={desk ? "lg:hidden" : undefined}><Dock tabs={tabs} dock={look.dock} labels={look.labels} iconSet={look.icons} active={active} label={label} name={t("name")} /></div>
      <AppInstall variant="sheet" />
    </div>
  );
}

function Dock({ tabs, dock, labels, iconSet, active, label, name }: { tabs: AppTab[]; dock: string; labels: boolean; iconSet: string; active: (h: string) => boolean; label: (x: AppTab) => string; name: string }) {
  if (dock === "bar") {
    return (
      <nav aria-label={name} className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[color:var(--app-panel)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
        <ul className="mx-auto flex max-w-3xl items-stretch justify-between px-2">
          {tabs.map((x) => {
            const on = active(APP_TAB_HREF[x.key]);
            return (
              <li key={x.key} className="min-w-0 flex-1">
                <Link href={APP_TAB_HREF[x.key]} aria-current={on ? "page" : undefined} className={cn("relative flex h-16 flex-col items-center justify-center gap-1 text-center text-[8.5px] leading-tight tracking-[0.08em] uppercase transition-colors", on ? "text-[color:var(--app-glow)]" : "text-[color:var(--app-ink)]/55")}>
                  {on && <span aria-hidden className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-[color:var(--app-gold)]" />}
                  <TabGlyph tab={x} set={iconSet} className="h-5 w-5" />
                  {labels && <span className={cn("block", tabWord(label(x)))}>{label(x)}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }
  if (dock === "float") {
    return (
      <nav aria-label={name} className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[calc(.9rem+env(safe-area-inset-bottom))]">
        <ul className="flex items-center gap-1 rounded-full border border-white/12 bg-[color:var(--app-panel)]/80 p-1.5 shadow-[0_20px_60px_-18px_rgba(0,0,0,.95),0_0_40px_-12px_rgb(var(--app-halo)/.6)] backdrop-blur-2xl">
          {tabs.map((x) => {
            const on = active(APP_TAB_HREF[x.key]);
            return (
              <li key={x.key}>
                <Link href={APP_TAB_HREF[x.key]} aria-current={on ? "page" : undefined} aria-label={label(x)} className={cn("flex h-12 items-center justify-center gap-2 rounded-full transition-all duration-300", on ? "bg-[color:var(--app-gold)] px-4 text-[color:var(--app-bg)]" : "w-12 text-[color:var(--app-ink)]/65 hover:text-[color:var(--app-ink)]")}>
                  <TabGlyph tab={x} set={iconSet} className="h-5 w-5 shrink-0" />
                  {on && <span className="max-w-[7rem] truncate text-[11px] font-medium tracking-[0.10em] uppercase">{label(x)}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }
  if (dock === "orbit") {
    return (
      <nav aria-label={name} className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(.6rem+env(safe-area-inset-bottom))]">
        <ul className="mx-auto flex max-w-md items-end justify-between rounded-[1.6rem] border border-white/10 bg-[color:var(--app-panel)]/85 px-2 pt-1 pb-1.5 shadow-[0_20px_60px_-20px_rgba(0,0,0,.9)] backdrop-blur-xl">
          {tabs.map((x) => {
            const on = active(APP_TAB_HREF[x.key]);
            return (
              <li key={x.key} className="min-w-0 flex-1">
                <Link href={APP_TAB_HREF[x.key]} aria-current={on ? "page" : undefined} className={cn("flex flex-col items-center gap-1 text-center text-[10px] tracking-[0.06em] uppercase transition-all duration-300", on ? "text-[color:var(--app-glow)]" : "text-[color:var(--app-ink)]/55")}>
                  <span className={cn("flex items-center justify-center rounded-full transition-all duration-500", on ? "-mt-6 h-14 w-14 bg-[radial-gradient(circle_at_30%_25%,var(--app-orb1),var(--app-orb2)_60%,var(--app-orb3))] text-[color:var(--app-bg)] shadow-[0_0_28px_rgb(var(--app-halo)/.7)] ring-4 ring-[color:var(--app-bg)]" : "h-10 w-10")}>
                    <TabGlyph tab={x} set={iconSet} className={on ? "h-6 w-6" : "h-5 w-5"} />
                  </span>
                  {labels && <span className={cn("block pb-0.5", tabWord(label(x)))}>{label(x)}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }
  const glass = dock === "glass";
  return (
    <nav aria-label={name} className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(.6rem+env(safe-area-inset-bottom))]">
      <ul className={cn("mx-auto flex max-w-md items-stretch justify-between rounded-[1.6rem] border p-1.5 shadow-[0_20px_60px_-20px_rgba(0,0,0,.9)] backdrop-blur-xl", glass ? "border-[color:var(--app-gold)]/45 bg-[linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.02))]" : "border-white/10 bg-[color:var(--app-panel)]/85")}>
        {tabs.map((x) => {
          const on = active(APP_TAB_HREF[x.key]);
          return (
            <li key={x.key} className="min-w-0 flex-1">
              <Link href={APP_TAB_HREF[x.key]} aria-current={on ? "page" : undefined} className={cn("relative flex h-14 flex-col items-center justify-center gap-1 rounded-[1.2rem] text-center text-[10px] tracking-[0.06em] uppercase transition-colors duration-300", on ? "text-[color:var(--app-glow)]" : "text-[color:var(--app-ink)]/55 hover:text-[color:var(--app-ink)]")}>
                {on && <span aria-hidden className={cn("absolute inset-0 -z-10 animate-[hov-fade-in_.35s_both] rounded-[1.2rem]", glass ? "bg-[color:var(--app-gold)]/15 ring-1 ring-[color:var(--app-gold)]/50" : "bg-[radial-gradient(circle_at_50%_0%,rgb(var(--app-halo)/.45),rgb(var(--app-tint)/.25)_60%,transparent)] ring-1 ring-[color:var(--app-rose)]/20")} />}
                <TabGlyph tab={x} set={iconSet} className={cn("h-5 w-5 transition-transform duration-300", on && "-translate-y-0.5 scale-110")} />
                {labels && <span className={cn("block", tabWord(label(x)))}>{label(x)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
