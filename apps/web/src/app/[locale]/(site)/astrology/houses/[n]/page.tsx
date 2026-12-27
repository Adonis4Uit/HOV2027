import { Sense } from "@/components/ui/Sense";
import { pageMeta } from "@/lib/page-meta";
import { PageTitle } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import { getSettings } from "@/lib/settings";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import type { Sign } from "@hov/astro/zodiac";
import { HouseWheel } from "@/components/astrology/HouseWheel";
import { SignPicker } from "@/components/astrology/SignPicker";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { HOUSES, isSign, naturalRuler, naturalSign, signOfHouse, sunVisit, visitors } from "@/lib/houses";
import { signNames } from "@/lib/i18n-helpers";
import { BODY, GLYPH } from "@/lib/planets";
import { getSession } from "@/lib/supabase/server";

const num = (s: string) => (/^\d{1,2}$/.test(s) && Number(s) >= 1 && Number(s) <= 12 ? Number(s) : null);

export async function generateMetadata({ params }: { params: Promise<{ locale: string; n: string }> }): Promise<Metadata> {
  const { locale, n } = await params;
  const k = num(n);
  if (!k) return {};
  const t = await getTranslations({ locale, namespace: "Houses" });
  return pageMeta(`${t("house", { n: k })} · ${t(`h.${k}.name` as "h.1.name")} · House of Venus`, t(`h.${k}.tag` as "h.1.tag"), locale);
}

/** One house: what it means, its natural sign and planet, its wardrobe; for a chosen sign the planets passing now and the Sun's visit. */
export default async function HousePage({ params, searchParams }: { params: Promise<{ locale: string; n: string }>; searchParams: Promise<{ sign?: string }> }) {
  const { locale, n } = await params;
  setRequestLocale(locale);
  const { plus, features } = await getSettings("house"), wheel = features.houseWheel !== false;
  if (!plus.tools.houses) notFound();
  const k = num(n);
  if (!k) notFound();
  const { sign: q } = await searchParams;
  const [t, ta, th, { signs, signsIn }, fmt, { profile }] = await Promise.all([getTranslations("Houses"), getTranslations("Astrology"), getTranslations("Horoscope"), signNames(), getFormatter(), getSession()]);
  const chart = (profile?.chart ?? null) as Record<string, { sign: string } | null> | null;
  const sign: Sign | null = isSign(q) ? q : ((chart?.ascendant?.sign ?? chart?.sun?.sign ?? null) as Sign | null);
  const qs = sign ? `?sign=${sign}` : "";
  const here = sign ? signOfHouse(sign, k) : null;
  const v = here ? visitors(here) : [];
  const sun = here ? sunVisit(here) : null;
  const day = (iso: string) => fmt.dateTime(new Date(iso), { day: "numeric", month: "long" });
  const ns = naturalSign(k), nr = naturalRuler(k);
  const h = (f: string) => t(`h.${k}.${f}` as "h.1.name");
  const prev = k === 1 ? 12 : k - 1, next = k === 12 ? 1 : k + 1;
  return (
    <div>
      <section className="relative overflow-hidden bg-[#07060A] text-[#F3ECE0]">
        <div aria-hidden className="absolute inset-0 opacity-60" style={{ background: "radial-gradient(50% 60% at 75% 40%, rgba(198,161,91,.22), transparent 70%), radial-gradient(40% 40% at 10% 90%, rgba(155,107,255,.16), transparent 70%)" }} />
        <div className="relative mx-auto grid max-w-[1440px] items-center gap-10 hov-x pt-6 pb-12 md:pt-8 md:pb-16 lg:grid-cols-[1fr_minmax(0,460px)]">
          <div className="min-w-0">
            <PageTitle
              tone="dark"
              up={["astrology", { href: `/astrology/houses${qs}`, label: t("kicker") }]}
              kicker={<span className="font-display text-[clamp(3.6rem,10vw,6rem)] leading-[0.8] tracking-normal">{k}</span>}
              title={h("name")}
            />
            <p className="mt-3 font-display text-2xl text-white/85 italic">{h("tag")}</p>
            <p className="mt-3 text-[11px] tracking-[0.2em] text-white/55 uppercase">{h("words")}</p>
            <p className="mt-7 mb-3 text-[11px] tracking-[0.19em] text-white/50 uppercase">{t("forSign")}</p>
            <SignPicker base={`/astrology/houses/${k}`} sign={sign} signs={signs} dark />
          </div>
          {wheel && <div className="flex flex-col items-center"><HouseWheel sign={sign} active={k} label={(x) => t("house", { n: x })} q={qs} /></div>}
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] space-y-6 hov-x pt-12">
        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <section className="rounded-[24px] border border-hairline p-6 md:p-8">
            <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("meaning")}</p>
            <p className="mt-4 text-[16px] leading-relaxed"><Sense>{h("meaning")}</Sense></p>
            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-hairline pt-5">
              <div><dt className="text-[11px] tracking-[0.18em] text-muted uppercase">{t("natural")}</dt><dd className="mt-1"><Link href={`/horoscope/${ns}`} className="inline-flex items-center gap-1.5 hover:text-gold"><Icon name={ZODIAC_ICONS[ns]} className="h-4 w-4 text-gold" /> {signs[ns]}</Link></dd></div>
              <div><dt className="text-[11px] tracking-[0.18em] text-muted uppercase">{t("ruler")}</dt><dd className="mt-1"><Link href={`/astrology/planets/${nr}`} className="inline-flex items-center gap-1.5 hover:text-gold"><span className="font-display text-lg text-gold">{GLYPH[nr]}</span> {ta(`bodies.${BODY[nr]}` as "bodies.Sun")}</Link></dd></div>
            </dl>
          </section>
          <section className="rounded-[24px] bg-[#0F0C16] p-6 text-[#F3ECE0] md:p-8">
            <p className="text-[11px] tracking-[0.24em] text-[#C6A15B] uppercase">{t("style")}</p>
            <p className="mt-4 font-display text-2xl leading-snug">{h("style")}</p>
          </section>
        </div>

        <section className="rounded-[24px] border border-hairline p-6 md:p-8">
          {here ? (
            <>
              <p className="flex items-center gap-2 font-display text-2xl"><Icon name={ZODIAC_ICONS[here]} className="h-5 w-5 text-gold" /> {t("yourHouse", { n: k, sign: signsIn[here] })}</p>
              <p className="mt-5 text-[11px] tracking-[0.24em] text-gold uppercase">{t("visitors")}</p>
              {v.length ? (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {v.map((x) => (
                    <li key={x.slug}><Link href={`/astrology/planets/${x.slug}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline px-4 hover:border-gold"><span className="font-display text-xl text-gold">{GLYPH[x.slug]}</span> {ta(`bodies.${BODY[x.slug]}` as "bodies.Sun")} <span className="font-mono text-[11px] text-muted">{x.degree}°{x.retro ? " ℞" : ""}</span></Link></li>
                  ))}
                </ul>
              ) : <p className="mt-3 text-sm text-muted">{t("empty")}</p>}
              {sun && <p className="mt-5 text-sm">{t("sunVisit", { start: day(sun.start), end: day(sun.end) })}</p>}
              <Link href={`/horoscope/${sign}`} className="mt-5 inline-flex min-h-11 items-center gap-2 text-[11px] tracking-[0.2em] uppercase underline-offset-4 hover:text-gold hover:underline">{th("forSign", { sign: signs[sign!] })} →</Link>
            </>
          ) : <p className="text-sm text-muted">{t("pickSign")}</p>}
        </section>

        <nav className="flex items-center justify-between gap-3 border-t border-hairline pt-8">
          <Link href={`/astrology/houses/${prev}${qs}`} className="inline-flex min-h-11 max-w-[48%] items-center gap-2 rounded-full border border-hairline px-4 text-[11px] tracking-[0.14em] uppercase hover:border-ink"><span aria-hidden>←</span> <span className="truncate">{t("house", { n: prev })} · {t(`h.${prev}.name` as "h.1.name")}</span></Link>
          <Link href={`/astrology/houses/${next}${qs}`} className="inline-flex min-h-11 max-w-[48%] items-center gap-2 rounded-full border border-hairline px-4 text-[11px] tracking-[0.14em] uppercase hover:border-ink"><span className="truncate">{t("house", { n: next })} · {t(`h.${next}.name` as "h.1.name")}</span> <span aria-hidden>→</span></Link>
        </nav>
        <ul className="grid grid-cols-6 gap-2 sm:grid-cols-12">
          {HOUSES.map((x) => <li key={x}><Link href={`/astrology/houses/${x}${qs}`} aria-current={x === k ? "page" : undefined} className={`flex h-11 items-center justify-center rounded-full border font-mono text-sm ${x === k ? "border-gold bg-gold/15" : "border-hairline hover:border-ink"}`}>{x}</Link></li>)}
        </ul>
      </div>
      <NextPages page="houses" />
    </div>
  );
}
