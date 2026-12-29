"use client";
import { MyArchive } from "@/components/account/MyArchive";
import { SearchMine } from "@/components/account/SearchMine";
import { FacePicker } from "@/components/account/FacePicker";
import { MyFace } from "@/components/ui/Face";
import { VoiceChoice } from "@/components/mine/Voice";
import { MyLookChoice } from "@/components/account/MyLookChoice";
import type { MemberLook } from "@/lib/my-look";
import { TarotDeckChoice } from "@/components/account/TarotDeckChoice";
import { SiteBanner } from "./SiteBanner";
import { TestReturn } from "@/components/admin/TestReturn";
import { AppInstall } from "./AppInstall";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useLiveSky } from "@/lib/offline/live";
import { cn } from "@/lib/cn";
import type { Sign } from "@hov/astro/zodiac";
import { SKIN_SWATCH } from "@/lib/app-skins";
import { useCurrency } from "./useCurrency";
import { useAppConfig } from "./AppConfig";
import { AppWallet, type PayInfo, type WalletPlans } from "./AppWallet";
import { Aura } from "@/components/ui/Aura";
import { useFeature } from "@/components/ui/SiteUi";
import { PALETTES } from "@/lib/style";
import { useMyChart } from "./useMyChart";
import { DoorCards } from "@/components/team/Doors";
import { MyAccount } from "./MyAccount";
import { AppTodo } from "./AppTodo";
import { PassportsBlock } from "./PassportsBlock";
import { InviteCard } from "./Promo";
import { DeepShelf } from "./DeepReading";
import { Badges, WidgetLink } from "./Badges";
import { SiteLink } from "@/components/hovapp/SiteLink";

type Reading = { kind: string; price: string; priceEur?: string };

/** HOV app › Me: your profile and sky, Premium, credit packs, the paid readings, language and the boutique. */
export function MeView({ plans, readings, pay, moonSign: made, at, memberLook, contact }: { contact: { address: string; withdrawal: boolean }; memberLook?: MemberLook; plans: WalletPlans; readings: Reading[]; pay: PayInfo; moonSign: Sign; at?: string }) {
  const moonSign = useLiveSky<Sign>(made, at, (m, now) => m.skyNow(now).planets.find((p) => p.body === "Moon")!.sign);
  const t = useTranslations("HovApp.me");
  const tr = useTranslations("Readings"), td = useTranslations("DeckChoice"), tl = useTranslations("MyLook"), fontsOn = useFeature("personalLook"), tv = useTranslations("Voice"), voiceOn = useFeature("myVoice");
  const ts = useTranslations("Signs");
  const locale = useLocale();
  const router = useRouter();
  const path = usePathname();
  const { user, profile, signOut } = useAuth();
  const { chart } = useMyChart();
  const aura = useFeature("aura");
  const { skins, skinPicker, current, setSkin, resetSkin, skin: houseSkin } = useAppConfig();
  const [cur] = useCurrency(plans.geo !== false, !!plans.eur);
  const name = profile?.full_name || t("guest");
  const tf = useTranslations("Face");
  const face = <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,var(--app-orb1),var(--app-orb2)_60%,var(--app-orb3))] font-display text-2xl text-[color:var(--app-glow)] shadow-[0_0_30px_rgb(var(--app-halo)/.5)]"><MyFace sizes="64px">{name[0]}</MyFace></span>;
  return (
    <div className="space-y-8">
      <TestReturn variant="card" app />
      <SiteBanner place="profile" />
      <AppInstall />
      <section className="rounded-[2rem] border border-white/10 bg-[linear-gradient(160deg,rgb(var(--app-tint)/.4),rgb(var(--app-deep)/.7))] p-6">
        <div className="flex items-center gap-4">
          {aura && chart ? <Aura colours={PALETTES[chart.venus.sign]} size={1.7}>{face}</Aura> : face}
          <div className="min-w-0">
            <h1 className="font-display text-2xl leading-tight">{name}</h1>
            <p className="text-xs text-[color:var(--app-ink)]/60">{user ? profile?.email : t("guestLead")}</p>
          </div>
        </div>
        {chart && (
          <div className="mt-5 flex flex-wrap gap-2">
            {(["venus", "sun", "moon"] as const).map((k) => (
              <span key={k} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[11px] tracking-[0.13em] uppercase">
                <Icon name={ZODIAC_ICONS[chart[k].sign as Sign]} className="h-3.5 w-3.5 text-[color:var(--app-glow)]" /> {t(`pos.${k}`)} · {ts(chart[k].sign)}
              </span>
            ))}
          </div>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          {user ? (
            <>
              <Link href="/account/profile" className="inline-flex h-10 items-center rounded-full border border-white/20 px-4 text-[11px] tracking-[0.16em] uppercase">{t("editProfile")}</Link>
              <button type="button" onClick={() => void signOut()} className="inline-flex h-10 items-center rounded-full border border-white/10 px-4 text-[11px] tracking-[0.16em] text-[color:var(--app-ink)]/60 uppercase">{t("signOut")}</button>
            </>
          ) : (
            <>
              <Link href={`/hovapp/login?mode=register&next=${encodeURIComponent("/hovapp/me")}`} className="inline-flex h-10 items-center rounded-full bg-[color:var(--app-ink)] px-5 text-[11px] tracking-[0.16em] text-[#0C0B0D] uppercase">{t("join")}</Link>
              <Link href={`/hovapp/login?mode=login&next=${encodeURIComponent("/hovapp/me")}`} className="inline-flex h-10 items-center rounded-full border border-white/20 px-5 text-[11px] tracking-[0.16em] uppercase">{t("signIn")}</Link>
            </>
          )}
        </div>
      </section>

      {user && (
        <details id="face" className="group scroll-mt-24 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-display text-xl [&::-webkit-details-marker]:hidden">{tf("title")}<span aria-hidden className="transition-transform group-open:rotate-90">→</span></summary>
          <div className="mt-5"><FacePicker app /></div>
        </details>
      )}
      <SearchMine app />
      <AppTodo />
      <Badges />
      <WidgetLink />
      <PassportsBlock moonSign={moonSign} />

      {profile?.role === "admin" && (
        <Link href="/hovapp/admin" className="flex items-center justify-between gap-4 rounded-3xl border border-[color:var(--app-gold)]/40 bg-[color:var(--app-gold)]/10 p-5 transition-colors hover:border-[color:var(--app-gold)]">
          <span className="flex min-w-0 items-center gap-3">
            <Icon name="shield" className="h-5 w-5 shrink-0 text-[color:var(--app-glow)]" />
            <span className="min-w-0">
              <span className="block font-display text-xl leading-tight">{t("adminTitle")}</span>
              <span className="block text-xs text-[color:var(--app-ink)]/65">{t("adminText")}</span>
            </span>
          </span>
          <span aria-hidden>→</span>
        </Link>
      )}
      {/* The panels of whoever works with us (nothing for a client). */}
      <DoorCards app />

      <AppWallet plans={plans} pay={pay} />
      <MyAccount contact={contact} />
      <InviteCard />
      <DeepShelf />
      <MyArchive app />

      {/* Readings */}
      <section id="readings" className="scroll-mt-24">
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("readingsKicker")}</p>
        <h2 className="mt-2 font-display text-3xl">{t("readingsTitle")}</h2>
        <ul className="mt-4 space-y-2">
          {readings.map((r) => (
            <li key={r.kind}>
              <SiteLink href={`/readings/${r.kind}`} className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-colors hover:border-[color:var(--app-gold)]/60">
                <span className="flex items-center gap-3"><Icon name="reading" className="h-5 w-5 text-[color:var(--app-glow)]" /> <span className="font-display text-lg">{tr(`kinds.${r.kind}.title`)}</span></span>
                <span className="font-mono text-sm text-[color:var(--app-ink)]/70">{cur === "EUR" && r.priceEur ? r.priceEur : r.price} →</span>
              </SiteLink>
            </li>
          ))}
        </ul>
      </section>

      {/* The tarot deck of the member */}
      <section id="tarot" className="scroll-mt-24">
        <h2 className="font-display text-3xl">{td("title")}</h2>
        <div className="mt-3"><TarotDeckChoice app /></div>
      </section>

      {/* The look of the app */}
      {skinPicker && skins.length > 1 && (
        <section id="look" className="scroll-mt-24">
          <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("lookKicker")}</p>
          <h2 className="mt-2 font-display text-3xl">{t("lookTitle")}</h2>
          <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {skins.map((k) => {
              const w = SKIN_SWATCH[k];
              return (
                <button key={k} type="button" aria-pressed={current === k} onClick={() => setSkin(k)} className={cn("group rounded-2xl border p-2 text-center transition-all duration-300", current === k ? "border-[color:var(--app-gold)] bg-white/[0.06]" : "border-white/10 hover:border-white/30")}>
                  <span className="relative block aspect-[4/5] overflow-hidden rounded-xl" style={{ background: `radial-gradient(120% 80% at 50% 0%, ${w.halo}, ${w.bg} 70%)` }}>
                    <span className="absolute top-1/2 left-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_14px_currentColor]" style={{ background: w.accent, color: w.accent }} />
                    {current === k && <span className="absolute right-1.5 bottom-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[10px] text-black">✓</span>}
                  </span>
                  <span className="mt-1.5 block text-[11px] tracking-[0.08em] uppercase">{t(`skins.${k}`)}</span>
                </button>
              );
            })}
          </div>
          {current !== houseSkin && <button type="button" onClick={resetSkin} className="mt-3 min-h-10 rounded-full border border-white/15 px-4 text-center text-[11px] leading-snug tracking-[0.13em] uppercase hover:border-[color:var(--app-gold)]">{t("lookReset")}</button>}
        </section>
      )}

      {/* Her own typeface, the same on the site (idea 40) */}
      {memberLook && fontsOn && (
        <section id="font" className="scroll-mt-24">
          <h2 className="font-display text-3xl">{tl("titleApp")}</h2>
          <div className="mt-3"><MyLookChoice app allowed={memberLook} /></div>
        </section>
      )}

      {/* The voice of the horoscope and of the card of the day (idea 36) */}
      {voiceOn && (
        <section id="voice" className="scroll-mt-24">
          <h2 className="font-display text-3xl">{tv("title")}</h2>
          <div className="mt-3"><VoiceChoice app /></div>
        </section>
      )}

      {/* Language and the boutique */}
      <section className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6">
        <div className="flex gap-2">
          {(["pl", "en", "it"] as const).map((l) => (
            <button key={l} type="button" onClick={() => router.replace(path, { locale: l })} className={cn("h-10 w-12 rounded-full border text-[11px] uppercase", l === locale ? "border-[color:var(--app-gold)] text-[color:var(--app-glow)]" : "border-white/15 text-[color:var(--app-ink)]/60")}>{l}</button>
          ))}
        </div>
        <SiteBanner place="link" />
      </section>
    </div>
  );
}
