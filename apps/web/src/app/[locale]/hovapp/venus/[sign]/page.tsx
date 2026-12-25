import { VenusTraits } from "@/components/venus/VenusTraits";
import { localTraits } from "@/lib/venus-traits-server";
import { LooksDoor } from "@/components/venus/VenusLooks";
import { pageOn } from "@/lib/places";
import { SignGem } from "@/components/venus/SignGem";
import { getSettings } from "@/lib/settings";
import Image from "next/image";
import { notFound } from "next/navigation";
import { AppRelated } from "@/components/hovapp/AppExplore";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Decans } from "@/components/venus/Decans";
import { VenusVisit } from "@/components/venus/VenusVisit";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { signNames } from "@/lib/i18n-helpers";
import { getSiteImages } from "@/lib/site-media";
import { COLOURS } from "@/lib/style";
import { SiteLink } from "@/components/hovapp/SiteLink";

export const revalidate = 3600;
export function generateStaticParams() {
  return routing.locales.flatMap((locale) => SIGNS.map((sign) => ({ locale, sign })));
}

/** HOV app › Venus in a sign: the emblem, the taste, colours, fabrics, signature, her next visit and the decans. */
export default async function AppSign({ params }: { params: Promise<{ locale: string; sign: string }> }) {
  const { locale, sign } = await params;
  setRequestLocale(locale);
  if (!(SIGNS as readonly string[]).includes(sign)) notFound();
  const s = sign as Sign;
  const [t, tst, te, imgs, { signs, signsIn }] = await Promise.all([getTranslations("HovApp.venus"), getTranslations("Style"), getTranslations("Shop.element"), getSiteImages(), signNames()]);
  const i = SIGNS.indexOf(s);
  const prev = SIGNS[(i + 11) % 12]!, next = SIGNS[(i + 1) % 12]!;
  const [{ features, venusTraits }, scenes, tr] = await Promise.all([getSettings("app-sign"), getTranslations("Scenes"), getTranslations("SignRitual")]);
  return (
    <div className="space-y-8">
      <Link href="/hovapp/venus" className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-[11px] tracking-[0.16em] uppercase">← {t("back")}</Link>
      <header className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(160deg,rgb(var(--app-tint)/.45),rgb(var(--app-deep)/.75))] p-6 text-center">
        <span className="relative mx-auto block h-40 w-40 overflow-hidden rounded-full shadow-[0_0_60px_rgb(var(--app-halo)/.45)] ring-1 ring-[color:var(--app-gold)]/60">
          <Image src={imgs.emblems[s]!} alt="" fill preload sizes="160px" className="object-cover" />
        </span>
        <p className="mt-6 flex items-center justify-center gap-2 text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase"><Icon name={ZODIAC_ICONS[s]} className="h-4 w-4" /> {signs[s]} · {te(ELEMENT_OF[s])}</p>
        <h1 className="mt-2 font-display text-[clamp(2.4rem,9vw,3.8rem)] leading-[0.95]">{t("venusIn", { sign: signsIn[s] ?? s })}</h1>
        <p className="mt-2 font-display text-xl text-[color:var(--app-ink)]/75 italic">{tst(`${s}.archetype`)}</p>
        <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-[color:var(--app-ink)]/80">“{tst(`${s}.essence`)}”</p>
        <p className="mt-6 flex flex-wrap justify-center gap-2.5">{COLOURS[s].map((c) => <span key={c} className="h-11 w-11 rounded-full ring-1 ring-white/20 shadow-[0_8px_24px_-8px_rgba(0,0,0,.8)]" style={{ background: c }} />)}</p>
      </header>
      <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("signature")}</p>
        <p className="mt-2 text-[15px] leading-relaxed text-[color:var(--app-ink)]/85">{tst(`${s}.signature`)}</p>
      </div>
      <VenusTraits app from={signs[s]} traits={localTraits(venusTraits, s, locale)} className="rounded-3xl border border-white/10 bg-white/[0.03] p-5" />
      {features.signGem !== false && <SignGem sign={s} stones={Object.fromEntries(SIGNS.map((x) => [x, tr(`${x}.stone`)]))} signs={signs} signsIn={signsIn} labels={scenes.raw("gem") as never} shop className="-mx-1 !px-0" />}
      <LooksDoor app sign={s} looks={pageOn("/hovapp/venus/looks", features)} beauty={pageOn("/hovapp/venus/beauty", features)} />
      <VenusVisit sign={s} signIn={signsIn[s] ?? s} />
      <Decans sign={s} />
      <div className="grid grid-cols-2 gap-3">
        <SiteLink href={`/venus/${s}`} className="flex h-12 items-center justify-center rounded-2xl bg-[color:var(--app-ink)] text-[11px] tracking-[0.18em] text-[#0C0B0D] uppercase">{t("chapter")}</SiteLink>
        <SiteLink href={`/shop?venus=${s}`} className="flex h-12 items-center justify-center rounded-2xl border border-white/20 text-[11px] tracking-[0.18em] uppercase">{t("pieces")}</SiteLink>
      </div>
      <nav className="flex items-center justify-between text-[11px] tracking-[0.18em] uppercase">
        <Link href={`/hovapp/venus/${prev}`} className="flex h-11 items-center gap-2 rounded-full border border-white/15 px-4">← {signs[prev]}</Link>
        <Link href={`/hovapp/venus/${next}`} className="flex h-11 items-center gap-2 rounded-full border border-white/15 px-4">{signs[next]} →</Link>
      </nav>
      <AppRelated cats={["style", "sky"]} here="/hovapp/venus" />
    </div>
  );
}
