import { Sense } from "@/components/ui/Sense";
import { pageMeta } from "@/lib/page-meta";
import { Price } from "@/components/shop/Price";
import { PageTitle } from "@/components/ui/InnerHead";
import type { Metadata } from "next";
import Image from "next/image";
import { HubTiles } from "@/components/ui/HubTiles";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { eclipticLongitude, toZodiac } from "@hov/astro";
import type { Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { available } from "@/lib/catalog";
import { signNames } from "@/lib/i18n-helpers";
import { productImage } from "@/lib/media";
import { BODY, COLOURS, GLYPH, isPlanet, pathAhead, planetLight, PLANETS, RULES } from "@/lib/planets";
import { PlanetGlobe } from "@/components/sky/PlanetGlobe";
import { VenusRose } from "@/components/sky/VenusRose";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";
import { retrograde, skyNow } from "@/lib/sky";
import { getSession } from "@/lib/supabase/server";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; planet: string }> }): Promise<Metadata> {
  const { locale, planet } = await params;
  if (!isPlanet(planet)) return {};
  const [t, ta] = await Promise.all([getTranslations({ locale, namespace: "Planets" }), getTranslations({ locale, namespace: "Astrology" })]);
  return pageMeta(`${ta(`bodies.${BODY[planet]}` as "bodies.Sun")} · ${t("kicker")} · House of Venus`, t(`${BODY[planet]}.tag` as "Sun.tag"), locale);
}

/** One planet: where it is now, its path in the coming months, retrogrades, meaning, wardrobe, colours, your own placement. */
export default async function PlanetPage({ params }: { params: Promise<{ locale: string; planet: string }> }) {
  const { locale, planet } = await params;
  setRequestLocale(locale);
  if (!(await getSettings("planet")).plus.tools.planets) notFound();
  if (!isPlanet(planet)) notFound();
  const body = BODY[planet];
  const [t, ta, { signs, signsIn }, ui, fmt, settings, { profile }] = await Promise.all([getTranslations("Planets"), getTranslations("Astrology"), signNames(), getUiMedia(), getFormatter(), getSettings("planet"), getSession()]);
  const k = (f: string) => t(`${body}.${f}` as "Sun.tag");
  const name = ta(`bodies.${body}` as "bodies.Sun");
  const now = skyNow().planets.find((x) => x.body === body)!;
  const st = planet === "sun" || planet === "moon" ? null : retrograde(body);
  const path = pathAhead(planet);
  const day = (iso: string) => fmt.dateTime(new Date(iso), { day: "numeric", month: "long", year: path.length && new Date(iso).getFullYear() !== new Date().getFullYear() ? "numeric" : undefined });
  // Your own placement: from the saved chart, else from the birth date (noon).
  const chart = (profile?.chart ?? null) as Record<string, { sign: string } | null> | null;
  const mine = (chart?.[planet]?.sign ?? (profile?.birth_date ? toZodiac(eclipticLongitude(body, new Date(`${profile.birth_date}T12:00:00Z`))).sign : null)) as Sign | null;
  const products = settings.shopEnabled ? await available(locale) : [];
  const pieces = products.filter((p) => p.venus.some((s) => RULES[planet].includes(s as Sign))).slice(0, 8);
  const img = ui[`planet.${planet}`];
  const col = COLOURS[planet];
  const light = planetLight(planet);
  const feat = settings.features as unknown as Record<string, boolean>;
  const box = "rounded-[24px] border border-hairline p-6 md:p-8";
  return (
    <div>
      <section className="relative overflow-hidden bg-[#07060A] text-[#F3ECE0]">
        <div aria-hidden className="absolute inset-0 opacity-70" style={{ background: `radial-gradient(55% 70% at 78% 40%, ${col[0]}55, transparent 70%), radial-gradient(40% 50% at 10% 90%, ${col[2]}55, transparent 70%)` }} />
        <div className="relative mx-auto grid max-w-[1440px] items-center gap-10 hov-x pt-6 pb-14 md:grid-cols-[1fr_auto] md:pt-8 md:pb-20">
          <div className="min-w-0">
            <PageTitle
              tone="dark"
              up={["astrology", "planets"]}
              kicker={<span className="font-display text-6xl leading-none tracking-normal">{GLYPH[planet]}</span>}
              title={name}
            />
            <p className="mt-4 max-w-xl font-display text-2xl text-white/85 italic">{k("tag")}</p>
            <p className="mt-4 text-[11px] tracking-[0.2em] text-white/55 uppercase">{k("words")}</p>
            <div className="mt-7 inline-flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 backdrop-blur">
              <span className="flex h-2.5 w-2.5 rounded-full bg-[#C6A15B]"><span className="h-2.5 w-2.5 animate-ping rounded-full bg-[#C6A15B]" /></span>
              <span className="text-[11px] tracking-[0.19em] text-white/60 uppercase">{t("now")}</span>
              <span className="flex items-center gap-2 font-display text-xl"><Icon name={ZODIAC_ICONS[now.sign]} className="h-5 w-5 text-[#C6A15B]" /> {signs[now.sign]} {now.degree}°{String(now.minutes).padStart(2, "0")}′</span>
              <span className={`rounded-full px-2.5 py-1 text-[11px] tracking-[0.10em] uppercase ${now.retro ? "bg-[#B4442F] text-white" : "bg-white/10 text-white/70"}`}>{now.retro ? t("retro") : t("direct")}</span>
            </div>
          </div>
          {feat.planet3d !== false ? (
            <PlanetGlobe
              planet={planet}
              colours={col}
              phase={light.phase}
              east={light.east}
              zoomable={feat.planetZoom === true}
              real={feat.planetPainted !== true}
              className="mx-auto h-72 w-72 md:h-[26rem] md:w-[26rem]"
              labels={{ zoomIn: t("globe.zoomIn"), zoomOut: t("globe.zoomOut"), hint: t("globe.hint") }}
              fallback={img ? (
            <span className="relative mx-auto block h-56 w-56 md:h-80 md:w-80">
              <span aria-hidden className="absolute inset-[-12%] rounded-full border border-dashed border-[#C6A15B]/30 animate-[spin_60s_linear_infinite]" />
              <span aria-hidden className="absolute inset-[-24%] rounded-full border border-[#C6A15B]/15 animate-[spin_120s_linear_infinite_reverse]" />
              <Image src={img} alt={name} fill sizes="320px" priority className="rounded-full object-cover shadow-[0_0_120px_-20px_var(--g)] animate-[spin_240s_linear_infinite] motion-reduce:animate-none" style={{ ["--g" as string]: col[0] }} />
            </span>
              ) : null}
            />
          ) : img && (
            <span className="relative mx-auto block h-56 w-56 md:h-80 md:w-80">
              <span aria-hidden className="absolute inset-[-12%] rounded-full border border-dashed border-[#C6A15B]/30 animate-[spin_60s_linear_infinite]" />
              <span aria-hidden className="absolute inset-[-24%] rounded-full border border-[#C6A15B]/15 animate-[spin_120s_linear_infinite_reverse]" />
              <Image src={img} alt={name} fill sizes="320px" priority className="rounded-full object-cover shadow-[0_0_120px_-20px_var(--g)] animate-[spin_240s_linear_infinite] motion-reduce:animate-none" style={{ ["--g" as string]: col[0] }} />
            </span>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] space-y-6 hov-x pt-12 md:pt-16">
        {planet === "venus" && feat.venusRose !== false && (
          <VenusRose locale={locale} labels={{ title: t("rose.title"), lead: t("rose.lead"), replay: t("rose.replay"), meet: t("rose.meet"), hint: t("rose.hint"), flat: t("rose.flat"), tower: t("rose.tower"), years: t("rose.years") }} />
        )}
        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <section className={box}>
            <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("meaning")}</p>
            <p className="mt-4 text-[16px] leading-relaxed"><Sense>{k("meaning")}</Sense></p>
            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-hairline pt-5 sm:grid-cols-3">
              <div><dt className="text-[11px] tracking-[0.18em] text-muted uppercase">{t("day")}</dt><dd className="mt-1">{k("day")}</dd></div>
              <div><dt className="text-[11px] tracking-[0.18em] text-muted uppercase">{t("metal")}</dt><dd className="mt-1">{k("metal")}</dd></div>
              <div className="col-span-2 sm:col-span-1"><dt className="text-[11px] tracking-[0.18em] text-muted uppercase">{t("rules")}</dt><dd className="mt-1 flex flex-wrap gap-1.5">{RULES[planet].map((s) => <Link key={s} href={`/horoscope/${s}`} className="inline-flex items-center gap-1.5 rounded-full border border-hairline px-2.5 py-1 text-xs hover:border-gold"><Icon name={ZODIAC_ICONS[s]} className="h-3.5 w-3.5 text-gold" /> {signs[s]}</Link>)}</dd></div>
            </dl>
          </section>
          <section className="rounded-[24px] bg-[#0F0C16] p-6 text-[#F3ECE0] md:p-8">
            <p className="text-[11px] tracking-[0.24em] text-[#C6A15B] uppercase">{t("style")}</p>
            <p className="mt-4 font-display text-2xl leading-snug">{k("style")}</p>
            <p className="mt-5 text-[11px] tracking-[0.18em] text-white/50 uppercase">{t("fabrics")}</p>
            <p className="mt-1 text-sm text-white/80">{k("fabrics")}</p>
            <p className="mt-5 text-[11px] tracking-[0.18em] text-white/50 uppercase">{t("colours")}</p>
            <div className="mt-2 flex gap-2">{col.map((c) => <span key={c} className="h-10 w-10 rounded-full ring-1 ring-white/15" style={{ background: c }} title={c} />)}</div>
          </section>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className={box}>
            <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("path")}</p>
            {path.length ? (
              <ol className="mt-5 space-y-2">
                {path.map((x) => (
                  <li key={x.date} className="flex items-center justify-between gap-3 rounded-xl border border-hairline px-4 py-3">
                    <span className="flex min-w-0 items-center gap-2"><Icon name={ZODIAC_ICONS[x.sign]} className="h-4 w-4 shrink-0 text-gold" /> <span className="truncate">{signs[x.sign]}</span></span>
                    <span className="shrink-0 font-mono text-[11px] text-muted">{day(x.date)}</span>
                  </li>
                ))}
              </ol>
            ) : <p className="mt-4 text-sm text-muted">{k("retro")}</p>}
          </section>
          <section className={box}>
            <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("retroTitle")}</p>
            <p className="mt-4 text-[15px] leading-relaxed"><Sense>{k("retro")}</Sense></p>
            {st && (
              <p className="mt-4 rounded-xl bg-gold/10 px-4 py-3 text-sm">
                {st.retro && st.end ? t("retroNow", { date: day(st.end) }) : st.nextStart && st.nextEnd ? t("retroNext", { start: day(st.nextStart), end: day(st.nextEnd) }) : null}
              </p>
            )}
            <div className="mt-6 border-t border-hairline pt-5">
              {mine ? (
                <>
                  <p className="flex items-center gap-2 font-display text-xl"><Icon name={ZODIAC_ICONS[mine]} className="h-5 w-5 text-gold" /> {t("yours", { planet: name, sign: signsIn[mine] })}</p>
                  <p className="mt-1 text-xs text-muted">{t("yoursHint")}</p>
                </>
              ) : (
                <Link href="/account/profile" className="text-sm underline underline-offset-4 hover:text-gold">{t("yoursAdd")}</Link>
              )}
            </div>
          </section>
        </div>

        {pieces.length > 0 && (
          <section className="pt-8">
            <h2 className="font-display text-[clamp(1.8rem,4vw,2.8rem)] leading-none">{t("pieces")}</h2>
            <ul className="hov-noscrollbar hov-bleed hov-x mt-6 flex snap-x gap-4 overflow-x-auto pb-2">
              {pieces.map((p) => {
                const im = productImage(p);
                return (
                  <li key={p.slug} className="w-44 shrink-0 snap-start md:w-56">
                    <Link href={`/shop/${p.slug}`} className="group block">
                      <span className="relative block aspect-[3/4] overflow-hidden rounded-xl bg-[#0C0B0D]">{im && <Image src={im} alt={p.title} fill sizes="224px" className="object-cover transition duration-700 group-hover:scale-105" />}</span>
                      <span className="mt-2 block truncate text-sm">{p.title}</span>
                      <span className="block text-xs text-muted"><Price pln={p.price} eur={p.priceEur} /></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section className="pt-8">
          <p className="text-[11px] tracking-[0.24em] text-muted uppercase">{t("others")}</p>
          <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {PLANETS.filter((x) => x !== planet).map((x) => (
              <li key={x}>
                <Link href={`/astrology/planets/${x}`} className="flex min-h-12 items-center gap-2 rounded-full border border-hairline px-3 text-[12px] hover:border-gold">
                  <span className="font-display text-lg text-gold">{GLYPH[x]}</span> <span className="min-w-0 truncate">{ta(`bodies.${BODY[x]}` as "bodies.Sun")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <HubTiles hub="sky" here={"/astrology/planets"} />
    </div>
  );
}
